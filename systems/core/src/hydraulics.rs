//! The hydraulics: one main system with an alternating current pump, a direct current standby pump with a reservoir of
//! its own, the priority valve that can keep the roll spoilers alone alive, a pressure sensing valve that gives up the
//! gear first, three accumulators and a hand pump. With them their users: gear, steering, brakes, flaps, roll spoilers.
//!
//! The parts and their pressures are those of the operating manual volume 2, chapters 09, 11 and 14. It gives neither
//! litres nor flows: every one of them is an estimate, chosen so that the parts do what the manual describes.
use crate::faults::{Fault, Faults};

pub mod brakes;
pub mod flaps;
pub mod gear;
pub mod heat;
pub mod inputs;
pub mod levels;
pub mod notes;
pub mod pumps;
pub mod store;
pub mod supply;
pub mod weight;
use brakes::Brakes;
use flaps::Flaps;
use gear::Gear;
use heat::Heat;
pub use inputs::{Inputs, Priority, Standby};
use levels::Levels;
use notes::Notes;
use pumps::Pumps;
use store::Store;
use supply::Supply;
use weight::Weight;

/// Between these pressures the sensing valve closes and opens again. Estimates: the manual gives no numbers. It must
/// open under the 2,886 psi at which the standby pump stops, and close under the 1,958 psi at which that one starts.
const SENSING: [f64; 2] = [1750.0, 2300.0];
/// The least pressure that moves the priority valve, estimate: AOM volume 2, PDF page 412 only says that it needs some.
const CONTROL: f64 = 500.0;
/// The relief valve of the roll spoilers' own circuit opens here: training manual ATA 27, page 27-127.
const ROLL_RELIEF: f64 = 2900.0;
/// That of the whole system, estimate.
const RELIEF: f64 = 3400.0;
/// Litres a second for a root of a psi: to the gear's line, to the normal brakes, out of a leak, and what runs back
/// inside the valves. Estimates.
const WIDTHS: [f64; 4] = [0.012, 0.005, 8e-4, 2e-5];
/// Litres that a stroke of the hand pump gives, and above which pressure it gives the second amount. Estimates.
const STROKE: ([f64; 2], f64) = ([0.012, 0.005], 1000.0);
/// Degrees that the oil is warmer than outside: with the main pump, with the standby pump alone, and more when all of a
/// broken regulator's oil goes through the relief valve. And the seconds it takes. Estimates: PDF page 404 shows 60.
const HEAT: ([f64; 3], f64) = ([45.0, 25.0, 110.0], 600.0);

/// The state of the hydraulics.
#[derive(Debug, Clone)]
pub struct Hydraulics {
    /// The line from the pumps to the roll spoilers, and past the priority valve to flaps and normal brakes.
    pub line: Store,
    /// The gear's line behind the pressure sensing valve, with the main accumulator.
    pub main: Store,
    /// The reservoirs.
    pub levels: Levels,
    /// The pumps.
    pub pumps: Pumps,
    /// The priority valve lets only the roll spoilers have pressure.
    pub roll_only: bool,
    /// The pressure sensing valve is open.
    pub sensing: bool,
    /// The weight on the wheels, as it is told.
    pub weight: Weight,
    /// Gear and steering.
    pub gear: Gear,
    /// Flaps.
    pub flaps: Flaps,
    /// Degrees of the roll spoilers, left and right.
    pub spoilers: [f64; 2],
    /// Brakes.
    pub brakes: Brakes,
    /// Degrees Celsius of the oil.
    pub heat: f64,
    /// What the gauges show of the system's and the normal brakes' pressure: 0 without their power.
    pub gauges: [f64; 2],
    /// What the messages tell.
    pub notes: Notes,
    hand: f64,
}

impl Default for Hydraulics {
    /// Standing cold with the gear down: only the parking brake has pressure.
    fn default() -> Self {
        Hydraulics {
            line: Store::new(0.0, 0.0, 4e-5),
            main: Store::new(1813.0, 0.75, 2e-5), // the gas: AOM volume 2, PDF page 410
            levels: Levels::default(),
            pumps: Pumps::default(),
            roll_only: false,
            sensing: false,
            weight: Weight::default(),
            gear: Gear::default(),
            flaps: Flaps::default(),
            spoilers: [0.0; 2],
            brakes: Brakes::default(),
            heat: 15.0,
            gauges: [0.0; 2],
            notes: Notes::default(),
            hand: 0.0,
        }
    }
}

impl Hydraulics {
    /// Takes over an aircraft as it stands or flies: how far the gear is out (nose, left, right), degrees of the flaps
    /// and the switches.
    pub fn found(gear: [f64; 3], flaps: [f64; 2], inputs: &Inputs) -> Self {
        let mut new = Hydraulics { heat: inputs.outside, hand: inputs.hand, ..Default::default() };
        new.gear.at = gear;
        new.flaps.at = flaps;
        new.brakes.heat = Heat::cold(inputs.outside);
        new.brakes.pulled = f64::from(inputs.brake.min(1));
        new
    }

    /// One step.
    pub fn step(&mut self, inputs: &Inputs, supply: &Supply, faults: Faults, seconds: f64) {
        self.weight.step(inputs.on_ground, inputs.altitude, supply.unit, faults);
        self.levels.step(supply, faults, seconds);
        let psi = self.line.psi();
        // what is told by the sensor: to the pumps' control, the flaps' and the gauge (QRH, PDF page 182)
        let felt = if faults.has(Fault::HydSensor) { 0.0 } else { psi };
        let wanted = supply.control
            && match inputs.valve {
                Priority::All => false,
                // the unit gives the order: PDF page 412
                Priority::Auto => self.levels.critical() && !self.weight.dead,
                Priority::Roll => true,
            };
        let closed = wanted || faults.has(Fault::PriorityCloses);
        if !faults.has(Fault::PriorityValve) && (!closed || psi > CONTROL) {
            self.roll_only = closed;
        }
        self.sensing = !self.roll_only && psi > SENSING[usize::from(!self.sensing)];
        self.pumps.step(inputs, supply, wanted, felt, faults, seconds);

        let hand = self.pump_by_hand(inputs);
        let (legs, charge) = if inputs.charge { (0.0, hand) } else { (hand, 0.0) };
        let weight = (self.weight.stands(), self.weight.dead);
        let gear = self.gear.step((inputs, supply, weight, faults), self.main.psi(), legs, seconds);
        self.levels.main += self.main.take(gear);
        let line = (&mut self.main, self.sensing);
        self.brakes.step((inputs, supply, faults, weight.0), line, &mut self.levels, charge, seconds);
        self.brakes.warm(inputs, [self.gear.at[1], self.gear.at[2]], seconds);
        let normal = [psi, felt].map(|psi| if self.roll_only { 0.0 } else { psi });
        let flaps = self.flaps.step(inputs, supply.flaps, normal, faults, seconds);
        let spoilers = flaps::spoil(&mut self.spoilers, inputs.ailerons, psi, faults, seconds);
        self.settle((flaps, spoilers), faults, seconds);

        let warmer = match (self.pumps.turning(), psi > CONTROL) {
            (true, _) if faults.has(Fault::HydRegulator) => HEAT.0[2],
            (true, _) => HEAT.0[0],
            (false, true) => HEAT.0[1],
            (false, false) => 0.0,
        };
        self.heat += (inputs.outside + warmer - self.heat) * seconds / HEAT.1;
        let told = if faults.has(Fault::HydSensor) { 0.0 } else { self.line.psi() };
        let shown = [told, self.brakes.normal.psi()];
        self.gauges = [0, 1].map(|i| if supply.gauges[i] { shown[i] } else { 0.0 });
        let able = match inputs.standby {
            Standby::Off => false,
            Standby::Auto => supply.auto,
            Standby::Manual => supply.manual,
        };
        let mut notes = std::mem::take(&mut self.notes);
        notes.step(self, inputs, able, faults, seconds);
        self.notes = notes;
    }

    /// Litres that the hand pump gives now, from the auxiliary reservoir.
    fn pump_by_hand(&mut self, inputs: &Inputs) -> f64 {
        let way = (inputs.hand - self.hand).abs();
        self.hand = inputs.hand;
        if !inputs.cover {
            return 0.0;
        }
        let hard = inputs.charge && self.brakes.park.psi() > STROKE.1;
        let oil = (way * STROKE.0[usize::from(hard)]).min(self.levels.aux);
        // a pump by hand gets no further than the system's own pressure: estimate
        let oil = if inputs.charge && self.brakes.park.psi() > 3000.0 { 0.0 } else { oil };
        self.levels.aux -= oil;
        oil
    }

    /// Finds the pressure in the line at which what the pumps give is what the users take, by halving. `used` is what
    /// flaps and roll spoilers moved; that oil and what the relief valves let go runs back to a reservoir.
    fn settle(&mut self, used: (f64, f64), faults: Faults, seconds: f64) {
        let (open, sensing) = (!self.roll_only, self.sensing);
        let root = |psi: f64, width: f64| width * psi.sqrt();
        let returned = |psi: f64| {
            let limit = if open { RELIEF } else { ROLL_RELIEF };
            root(psi, WIDTHS[3]) + (psi - limit).max(0.0) * 0.01
        };
        let lost = |psi: f64| if open && faults.has(Fault::HydLeak) { root(psi, WIDTHS[2]) } else { 0.0 };
        let gear = |psi: f64| if sensing { self.main.draws(psi, WIDTHS[0], seconds) } else { 0.0 };
        let brakes = |psi: f64| if open { self.brakes.normal.draws(psi, WIDTHS[1], seconds).max(0.0) } else { 0.0 };
        let stock = [self.levels.main, self.levels.standby];
        let give = |psi: f64| {
            let flows = self.pumps.give(psi);
            [0, 1].map(|i| flows[i].min(stock[i] / seconds))
        };
        let moved = (used.0 + used.1) / seconds;
        let (mut low, mut high) = (0.0, 5000.0);
        for _ in 0..40 {
            let psi = f64::midpoint(low, high);
            let out = returned(psi) + lost(psi) + gear(psi) + brakes(psi) + moved - give(psi).iter().sum::<f64>();
            if self.line.holds(psi) + out * seconds > self.line.oil { high = psi } else { low = psi }
        }
        let (gave, back) = (give(low), returned(low) * seconds + used.0 + used.1);
        let (gear, brakes) = (gear(low), brakes(low));
        self.line.oil = self.line.holds(low);
        self.main.oil = (self.main.oil + gear * seconds).max(0.0);
        self.brakes.normal.oil += brakes * seconds;
        self.levels.main -= gave[0] * seconds;
        self.levels.standby -= gave[1] * seconds;
        *(if open { &mut self.levels.main } else { &mut self.levels.standby }) += back;
        self.levels.main = self.levels.main.max(0.0);
        self.levels.standby = self.levels.standby.max(0.0);
    }
}

/// A step from a value toward a goal, no longer than `most`.
fn toward(at: f64, goal: f64, most: f64) -> f64 {
    at + (goal - at).clamp(-most, most)
}

#[cfg(test)]
#[path = "hydraulics/tests.rs"]
mod tests;
