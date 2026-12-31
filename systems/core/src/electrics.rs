//! The electrics: two starter/generators, two batteries, ground power, the direct current buses and the bus power
//! control unit (BPCU) that joins them, and the alternating current side.
//!
//! The wiring and the rules are those of the operating manual volume 2, chapter 06, and of the training manual, chapter
//! 24. What is not in them is marked as an estimate where it stands.
use crate::faults::{Fault, Faults};
use crate::network::{Network, Source};

pub mod ac;
pub mod battery;
pub mod breakers;
mod control;
pub mod flows;
pub mod generator;
pub mod lights;
pub mod loads;
mod parts;
pub mod unit;
use battery::Battery;
use control::Control;
pub use control::Feed;
use flows::{Flows, Places};
use generator::Generator;
pub use parts::{BUSES, Bus, Inputs};
use unit::Unit;

/// Below this many volts a bus counts as failed: the limit of the page on the screen.
pub const DEAD: f64 = 18.0;

/// The state of the electrics.
#[derive(Debug, Clone)]
pub struct Electrics {
    /// Volts of each bus, by [`Bus`].
    pub volts: [f64; BUSES],
    /// The batteries.
    pub batteries: [Battery; 2],
    /// Amperes each battery gives; less than 0 while it is charged.
    pub amps: [f64; 2],
    /// The starter/generators.
    pub generators: [Generator; 2],
    /// That of the auxiliary power unit.
    pub unit: Unit,
    /// The relays.
    pub control: Control,
    /// Alternating current.
    pub ac: ac::Alternating,
    /// The emergency power packs of the emergency and the backup bus.
    pub packs: [Battery; 2],
    /// The amperes between the parts.
    pub flows: Flows,
}

impl Default for Electrics {
    /// Standing cold, with full batteries.
    fn default() -> Self {
        let battery = Battery::new(loads::BATTERY, loads::BATTERY_OHMS);
        let pack = Battery::new(loads::PACK.0, loads::PACK.1);
        Electrics {
            volts: [0.0; BUSES],
            batteries: [battery.clone(), battery],
            amps: [0.0; 2],
            generators: Default::default(),
            unit: Unit::default(),
            control: Control::default(),
            ac: Default::default(),
            packs: [pack.clone(), pack],
            flows: Flows::default(),
        }
    }
}

const MAIN: [Bus; 2] = [Bus::Main1, Bus::Main2];
const INVERTERS: [Bus; 2] = [Bus::Essential, Bus::Extra2];
/// Main bus, auxiliary bus and what shorts it, in the order of the control unit's fuses.
const FUSED: [(Bus, Option<Fault>); 5] = [
    (Bus::Bus1, Some(Fault::ShortBus1)),
    (Bus::Bus2, Some(Fault::ShortBus2)),
    (Bus::Extra1, None),
    (Bus::Extra2, None),
    (Bus::Essential, Some(Fault::ShortEssential)),
];

impl Electrics {
    /// Volts of a bus.
    pub fn at(&self, bus: Bus) -> f64 {
        self.volts[bus as usize]
    }

    /// Whether a bus can feed its consumers.
    pub fn live(&self, bus: Bus) -> bool {
        self.at(bus) > DEAD
    }

    /// One step. The relays follow the voltages of the step before, as real ones do after a moment.
    pub fn step(&mut self, inputs: &Inputs, faults: Faults, seconds: f64) {
        let supply = [0, 1].map(|i| if inputs.pulled.has(breakers::INVERTER[i]) { 0.0 } else { self.at(INVERTERS[i]) });
        // the ground unit's own control needs its breaker too
        let ground = self.control.external && !inputs.pulled.has(breakers::EXTERNAL_AC);
        self.ac.step(inputs, faults, supply, ground);
        let orders = self.orders(inputs, faults);
        for (i, generator) in self.generators.iter_mut().enumerate() {
            generator.decide(orders[i], self.volts[MAIN[i] as usize], seconds);
        }
        let engines = self.generators.each_ref().map(|generator| generator.online);
        let unit = self.unit.orders(inputs, faults, engines, &self.control);
        self.unit.generator.decide(unit, self.volts[MAIN[self.unit.at()] as usize], seconds);
        self.unit.warm(faults, seconds);
        // which main buses have a generator, that of the auxiliary power unit too
        let fed = [0, 1].map(|i| engines[i] || self.unit.generator.online && self.unit.side == i);
        self.control.decide(inputs, faults, engines, fed, self.ac.emergency, &self.volts, seconds);
        let mut net = Network::<BUSES>::default();
        let mut places = Places::default();
        self.loads(&mut net, faults, inputs, &mut places);
        self.wires(&mut net, inputs, faults, &mut places);
        let batteries = [Bus::Hot1, Bus::Hot2].map(|bus| net.source(self.batteries[bus as usize].source(bus as usize)));
        // the packs are armed by the battery buttons: estimate, or they would empty in a parked aircraft
        let armed = inputs.battery[0] || inputs.battery[1];
        let packs = [Bus::Emergency, Bus::Backup].map(|bus| bus as usize);
        places.packs = [0, 1].map(|i| armed.then(|| net.source(self.packs[i].source(packs[i]))));
        let generators =
            [0, 1].map(|i| self.generators[i].source(MAIN[i] as usize, orders[i]).map(|source| net.source(source)));
        let extra = self.unit.generator.source(MAIN[self.unit.at()] as usize, unit).map(|source| net.source(source));
        let now = net.solve();
        self.volts = now.volts;
        self.flows = Flows::read(&now, &places);
        self.amps = batteries.map(|number| now.sources[number]);
        // off its bus it cools down: quick reference handbook, PDF page 82
        let hot = [Fault::BatteryHeat1, Fault::BatteryHeat2].map(|fault| faults.has(fault));
        let burning = [0, 1].map(|i| if hot[i] && self.control.battery[i] { 4000.0 } else { 0.0 });
        for (i, battery) in self.batteries.iter_mut().enumerate() {
            battery.step(self.amps[i], burning[i], inputs.outside, seconds);
        }
        for (i, pack) in self.packs.iter_mut().enumerate() {
            pack.step(self.flows.packs[i], 0.0, inputs.outside, seconds);
        }
        for (i, generator) in self.generators.iter_mut().enumerate() {
            generator.amps = generators[i].map_or(0.0, |number| now.sources[number]);
            let blocked = faults.has([Fault::GeneratorHeat1, Fault::GeneratorHeat2][i]);
            generator.warm(inputs.speed[i], blocked, inputs.outside, seconds);
        }
        self.unit.generator.amps = extra.map_or(0.0, |number| now.sources[number]);
        self.control.fuses(self.flows.fuses.map(f64::abs), seconds);
    }

    fn orders(&self, inputs: &Inputs, faults: Faults) -> [generator::Orders; 2] {
        let (dead, runaway) = (
            [Fault::Generator1, Fault::Generator2],
            [Fault::Regulator1, Fault::Regulator2].map(|fault| faults.has(fault)),
        );
        [0, 1].map(|i| generator::Orders {
            kind: generator::ENGINE,
            wanted: inputs.generator[i] && !inputs.pulled.has(breakers::REGULATORS[i]),
            start: inputs.start[i],
            speed: inputs.speed[i],
            dead: faults.has(dead[i]) || inputs.fire[i],
            runaway: runaway[i],
            allowed: !self.control.external && !self.control.isolated[i],
            trips: self.control.trips[i],
        })
    }

    fn loads(&self, net: &mut Network<BUSES>, faults: Faults, inputs: &Inputs, places: &mut Places) {
        for (bus, amps) in loads::LOADS {
            net.load(bus as usize, amps, loads::AT);
        }
        let motor = MAIN[usize::from(self.volts[MAIN[1] as usize] > self.volts[MAIN[0] as usize])];
        net.load(motor as usize, inputs.motor, loads::AT);
        // while the essential bus lives it has them already: that the higher voltage feeds them is an estimate
        if inputs.com_hot && !self.live(Bus::Essential) {
            net.load(Bus::Hot2 as usize, loads::COM_HOT, loads::AT);
        }
        breakers::load(net, &inputs.pulled, inputs.unit.on);
        places.inverters = flows::inverters(&self.ac, breakers::inverted(&inputs.pulled));
        for (i, bus) in INVERTERS.into_iter().enumerate() {
            net.load(bus as usize, places.inverters[i], loads::AT);
        }
        let shorts = [(Bus::Main1, Some(Fault::ShortMain1)), (Bus::Main2, Some(Fault::ShortMain2))];
        for (bus, fault) in shorts.into_iter().chain(FUSED) {
            if fault.is_some_and(|fault| faults.has(fault)) {
                net.load(bus as usize, loads::SHORT, loads::AT);
            }
        }
        if self.control.external {
            debug_assert!(inputs.plugged);
            let (give, ohms) = loads::GROUND;
            places.external = Some(net.source(Source::giving(MAIN[0] as usize, give, ohms, 1600.0)));
        }
        if self.ac.rectifier {
            let (give, ohms, most) = loads::RECTIFIER;
            places.rectifier = Some(net.source(Source::giving(Bus::Essential as usize, give, ohms, most)));
        }
    }

    /// Joins the buses as the relays stand.
    fn wires(&self, net: &mut Network<BUSES>, inputs: &Inputs, faults: Faults, places: &mut Places) {
        let relays = &self.control;
        for (i, main) in MAIN.into_iter().enumerate() {
            if relays.battery[i] {
                net.link(i, main as usize, loads::RELAY);
            }
        }
        if relays.tie {
            places.tie = Some(net.link(MAIN[0] as usize, MAIN[1] as usize, loads::RELAY));
        }
        let essential = match relays.essential {
            Feed::Main1 => Some(MAIN[0]),
            Feed::Main2 => Some(MAIN[1]),
            Feed::Nothing => None,
        };
        let from = [
            Some(MAIN[0]),
            Some(MAIN[1]),
            relays.extra[0].then_some(MAIN[0]),
            relays.extra[1].then_some(MAIN[1]),
            essential.filter(|_| !faults.has(Fault::EssentialFeed)),
        ];
        breakers::small_buses(net, &inputs.pulled, |bus| self.live(bus));
        places.fuses = [0, 1, 2, 3, 4].map(|i| {
            let main = from[i].filter(|_| !relays.blown[i])?;
            Some(net.link(main as usize, FUSED[i].0 as usize, loads::FUSE_OHMS))
        });
    }
}

#[cfg(test)]
#[path = "electrics/tests.rs"]
mod tests;
