//! The electrics: two starter/generators, two batteries, ground power, the direct current buses and the bus power
//! control unit (BPCU) that joins them, and the alternating current side.
//!
//! The wiring and the rules are those of the operating manual volume 2, chapter 06, and of the training manual, chapter
//! 24. What is not in them is marked as an estimate where it stands.
use crate::faults::{Fault, Faults};
use crate::network::{Network, Source};

pub mod ac;
pub mod battery;
mod control;
pub mod generator;
pub mod lights;
pub mod loads;
mod parts;
use battery::Battery;
use control::Control;
pub use control::Feed;
use generator::Generator;
pub use parts::{BUSES, Bus, Inputs};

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
    /// The relays.
    pub control: Control,
    /// Alternating current.
    pub ac: ac::Alternating,
    packs: [Battery; 2],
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
            control: Control::default(),
            ac: Default::default(),
            packs: [pack.clone(), pack],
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
        self.ac.step(inputs, faults, INVERTERS.map(|bus| self.at(bus)), self.control.external);
        let orders = self.orders(inputs, faults);
        for (i, generator) in self.generators.iter_mut().enumerate() {
            generator.decide(orders[i], self.volts[MAIN[i] as usize], seconds);
        }
        self.control.decide(inputs, faults, &self.generators, self.ac.emergency, &self.volts, seconds);

        let mut net = Network::<BUSES>::default();
        self.loads(&mut net, faults, inputs);
        let fuses = self.wires(&mut net);
        let batteries = [Bus::Hot1, Bus::Hot2].map(|bus| net.source(self.batteries[bus as usize].source(bus as usize)));
        // the packs are armed by the battery buttons: estimate, or they would empty in a parked aircraft
        let armed = inputs.battery[0] || inputs.battery[1];
        let packs = [Bus::Emergency, Bus::Backup].map(|bus| bus as usize).map(|bus| (bus, armed));
        let packs = [0, 1].map(|i| packs[i].1.then(|| net.source(self.packs[i].source(packs[i].0))));
        let generators =
            [0, 1].map(|i| self.generators[i].source(MAIN[i] as usize, orders[i]).map(|source| net.source(source)));
        let now = net.solve();
        self.volts = now.volts;
        self.amps = batteries.map(|number| now.sources[number]);
        let burning =
            [Fault::BatteryHeat1, Fault::BatteryHeat2].map(|fault| if faults.has(fault) { 4000.0 } else { 0.0 });
        for (i, battery) in self.batteries.iter_mut().enumerate() {
            battery.step(self.amps[i], burning[i], inputs.outside, seconds);
        }
        for (i, pack) in self.packs.iter_mut().enumerate() {
            pack.step(packs[i].map_or(0.0, |number| now.sources[number]), 0.0, inputs.outside, seconds);
        }
        for (i, generator) in self.generators.iter_mut().enumerate() {
            generator.amps = generators[i].map_or(0.0, |number| now.sources[number]);
        }
        self.control.fuses(fuses.map(|link| link.map_or(0.0, |number| now.links[number].abs())), seconds);
    }

    fn orders(&self, inputs: &Inputs, faults: Faults) -> [generator::Orders; 2] {
        let (dead, runaway) = (
            [Fault::Generator1, Fault::Generator2],
            [Fault::Regulator1, Fault::Regulator2].map(|fault| faults.has(fault)),
        );
        [0, 1].map(|i| generator::Orders {
            wanted: inputs.generator[i],
            start: inputs.start[i],
            speed: inputs.speed[i],
            dead: faults.has(dead[i]) || inputs.fire[i],
            runaway: runaway[i],
            allowed: !self.control.external && !self.control.isolated[i],
        })
    }

    fn loads(&self, net: &mut Network<BUSES>, faults: Faults, inputs: &Inputs) {
        for (bus, amps) in loads::LOADS {
            net.load(bus as usize, amps, loads::AT);
        }
        let both = self.ac.inverters[0] && self.ac.inverters[1];
        for (i, bus) in INVERTERS.into_iter().enumerate() {
            if self.ac.inverters[i] {
                net.load(bus as usize, loads::INVERTER * if both { 0.5 } else { 1.0 }, loads::AT);
            }
        }
        let shorts = [(Bus::Main1, Some(Fault::ShortMain1)), (Bus::Main2, Some(Fault::ShortMain2))];
        for (bus, fault) in shorts.into_iter().chain(FUSED) {
            if fault.is_some_and(|fault| faults.has(fault)) {
                net.load(bus as usize, loads::SHORT, loads::AT);
            }
        }
        if self.control.external {
            let (give, ohms) = loads::GROUND;
            let source =
                Source { at: MAIN[0] as usize, give, take: f64::INFINITY, conductance: 1.0 / ohms, most: 1600.0 };
            debug_assert!(inputs.plugged);
            net.source(source);
        }
        if self.ac.rectifier {
            let (give, ohms, most) = loads::RECTIFIER;
            let at = Bus::Essential as usize;
            net.source(Source { at, give, take: f64::INFINITY, conductance: 1.0 / ohms, most });
        }
    }

    /// Joins the buses as the relays stand, and returns the links that go through the fuses.
    fn wires(&self, net: &mut Network<BUSES>) -> [Option<usize>; 5] {
        let relays = &self.control;
        for (i, main) in MAIN.into_iter().enumerate() {
            if relays.battery[i] {
                net.link(i, main as usize, loads::RELAY);
            }
        }
        if relays.tie {
            net.link(MAIN[0] as usize, MAIN[1] as usize, loads::RELAY);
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
            essential,
        ];
        let ess = Bus::Essential as usize;
        net.diode(Bus::Bus1 as usize, Bus::Emergency as usize, loads::WIRE);
        net.diode(ess, Bus::Backup as usize, loads::WIRE);
        let feeds = if self.live(Bus::Essential) { ess } else { Bus::Bus1 as usize };
        net.diode(feeds, Bus::Hydraulic as usize, loads::WIRE);
        [0, 1, 2, 3, 4].map(|i| {
            let main = from[i].filter(|_| !relays.blown[i])?;
            Some(net.link(main as usize, FUSED[i].0 as usize, loads::FUSE_OHMS))
        })
    }
}

#[cfg(test)]
#[path = "electrics/tests.rs"]
mod tests;
