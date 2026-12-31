//! The two packs: valve, heat exchanger with its fan, cold air unit; and the fans that move the air inside.
//! AOM volume 2, PDF pages 121 to 123, 133 to 136.
use super::bleed::Bleed;
use super::sky::PSI;
use super::valve::Valve;
use super::{Inputs, SIDES};
use crate::faults::{Fault, Faults};
use crate::power::Power;

/// Kilograms a second of one pack in the economy and in the high mode: estimates, 0.6 kg a minute and head for 35
/// people in the economy mode.
const FLOW: [f64; 2] = [0.17, 0.25];
/// Psi between duct and cabin that the full flow needs: estimate.
const NEEDS: f64 = 5.0;
/// Psi in the right duct that the economy mode needs, for it moves both valves with that duct's air: estimate.
const SERVO: f64 = 5.0;
/// Below this speed in knots a fan cools the heat exchanger instead of the ram air: PDF page 135.
const RAM: f64 = 120.0;
/// Share of the heat that the exchanger takes away in ram air, with its fan and without either: estimates.
const COOLS: [f64; 3] = [0.80, 0.72, 0.05];
/// Degrees that the cold air unit's compressor adds, more when it is stuck, and seconds until its sensor feels it:
/// estimates.
const COMPRESSES: [f64; 2] = [70.0, 240.0];
const FEELS: f64 = 30.0;
/// Degrees Celsius of the compressor at which the pack shuts, PDF page 133, and under which it may run again, the
/// jet's training manual 21, page 48.
const OVERHEAT: f64 = 220.0;
const AGAIN: f64 = 205.0;
/// The coldest air that a pack gives: the jet's training manual 21, page 46. Below it the water would freeze.
const COLDEST: f64 = 1.5;
/// Degrees that the turbine takes away: estimate.
const EXPANDS: f64 = 30.0;

/// The breakers of the fans of the heat exchangers: PDF page 295.
const COOLERS: [&str; SIDES] = ["L2", "R2"];
/// Those of the recirculation fans: rear one, in the cabin, and front one, in the cockpit.
const MIXERS: [&str; SIDES] = ["L3", "R1"];

/// One pack.
#[derive(Debug, Clone, Default)]
pub struct Pack {
    /// Its flow control and shutoff valve.
    pub valve: Valve,
    /// Kilograms a second.
    pub flow: f64,
    /// Degrees Celsius behind the compressor.
    pub compressor: f64,
    /// Shut because of the compressor's heat, until it has cooled and the button was out.
    pub overheat: bool,
    /// The auxiliary power unit's air, on which it ran, has gone by itself. Until the button goes out: QRH, PDF page 225.
    pub starved: bool,
    /// The fan of its heat exchanger should run and does not.
    pub fan_failed: bool,
    /// The coldest that it can give now, degrees Celsius.
    pub coldest: f64,
}

/// Both packs and the fans.
#[derive(Debug, Clone, Default)]
pub struct Packs {
    /// Left one first.
    pub packs: [Pack; SIDES],
    /// The recirculation fans that should run and do not: rear one, front one.
    pub mixing_failed: [bool; SIDES],
    /// Those that run.
    pub mixing: [bool; SIDES],
    /// The fan of the big screens has failed, and that of the avionics.
    pub cooling_failed: [bool; 2],
    on_unit: [bool; SIDES],
}

impl Packs {
    /// One step. `cabin` is the pressure inside in pascal.
    pub fn step(&mut self, inputs: &Inputs, power: Power, faults: Faults, bleed: &Bleed, cabin: f64, seconds: f64) {
        // without power, or without air in the right duct, both valves go to the high flow
        let economy = !inputs.high && (power.fed("E3") || power.fed("X2")) && bleed.ducts[1].pressure > SERVO;
        let rated = FLOW[usize::from(!economy)];
        for (i, pack) in self.packs.iter_mut().enumerate() {
            let fed = power.fed(["E2", "X1"][i]);
            let duct = bleed.ducts[i];
            if !inputs.pack[i] && pack.compressor < AGAIN {
                pack.overheat = false;
            }
            let on = inputs.pack[i] && fed && !pack.overheat;
            let some = duct.pressure > 3.0;
            // who switches the unit's bleed air off himself has lost nothing: estimate
            pack.starved = inputs.pack[i] && !some && (pack.starved || self.on_unit[i] && inputs.apu_bleed);
            self.on_unit[i] = some && bleed.apu && (i == 1 || bleed.cross.open());
            pack.valve.step(inputs.pack[i] && some, on && some, false, seconds);
            let push = (duct.pressure - (cabin - inputs.pressure) / PSI) / NEEDS;
            pack.flow = rated * pack.valve.place * push.clamp(0.0, 1.0);

            let still = inputs.airspeed < RAM;
            pack.fan_failed = on && some && still && !power.fed(COOLERS[i]);
            let cools = if !still {
                COOLS[0]
            } else if pack.fan_failed {
                COOLS[2]
            } else {
                COOLS[1]
            };
            let stuck = faults.has([Fault::Pack1, Fault::Pack2][i]);
            let (outside, runs) = (inputs.outside, pack.flow > 0.01);
            let cooled = duct.heat + (outside - duct.heat) * cools;
            let goal = if runs { cooled + COMPRESSES[usize::from(stuck)] } else { outside };
            pack.compressor += (goal - pack.compressor) * (seconds / FEELS).min(1.0);
            pack.overheat |= pack.compressor > OVERHEAT;
            let second = goal + (outside - goal) * cools;
            pack.coldest = if stuck { second } else { (second - EXPANDS).max(COLDEST) };
        }
        self.mixing = MIXERS.map(|place| inputs.recirculation && power.fed(place));
        self.mixing_failed = self.mixing.map(|runs| inputs.recirculation && !runs);
        let turns = |on: bool, place: &str, fault: Fault| on && !(power.fed(place) && !faults.has(fault));
        self.cooling_failed =
            [turns(inputs.efis_fan, "L1", Fault::FanScreens), turns(inputs.avionic_fan, "R3", Fault::FanAvionics)];
    }

    /// What each pack takes from its duct, kilograms a second.
    pub fn used(&self) -> [f64; SIDES] {
        [self.packs[0].flow, self.packs[1].flow]
    }
}
