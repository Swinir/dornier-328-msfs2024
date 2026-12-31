//! Oxygen: one bottle for the pilots' masks and, through valves that open when the cabin is too high, for those of the
//! passengers. AOM volume 2, PDF pages 931 to 957.
use crate::electrics::battery::on;
use crate::faults::{Fault, Faults};
use crate::power::Power;

/// Litres and psi of the full bottle, and psi behind its reducer: PDF page 943.
const BOTTLE: f64 = 2180.0;
const PRESSURE: f64 = 1850.0;
const REDUCED: f64 = 70.0;
/// Feet of cabin altitude at which the switch closes, and under which it opens again: PDF page 953.
const SWITCH: [f64; 2] = [13_800.0, 10_000.0];
/// Masks that hang in the cabin when they fall: 33 passengers, an attendant and three children, PDF page 953.
const MASKS: f64 = 37.0;
/// Litres a minute of one of them at 10,000 ft and for each 1,000 ft more: estimates that
/// meet the descents of the table in the QRH, PDF page 219.
const FLOW: (f64, f64) = (0.3, 0.12);
/// Percent an hour that two pilots breathe by the cabin altitude in feet, and the litres of the bottle that the table is
/// made for, which is larger than ours: QRH, PDF page 219. The first pair is an estimate.
const PILOTS: [(f64, f64); 6] =
    [(0.0, 2.0), (15_000.0, 5.0), (20_000.0, 6.0), (25_000.0, 7.0), (30_000.0, 8.0), (31_000.0, 9.0)];
const TABLE: f64 = 3256.0;
/// Litres a minute that a leaking bottle loses: estimate.
const LEAK: f64 = 60.0;
/// Psi under which the low pressure switches speak: estimate.
const LOW: f64 = 50.0;
/// Percent under which OXY QTY LOW comes: PDF page 933.
const LITTLE: f64 = 80.0;
/// Percent under which the red panel warns: QRH, PDF page 220.
const EMPTY: f64 = 20.0;
/// Feet under which the low pressure of the passengers' line is not told: the same page. That it is the cabin's altitude
/// is an estimate.
const SILENT: f64 = 14_000.0;

/// The switches, and what the oxygen feels of the rest.
#[derive(Debug, Default, Clone)]
pub struct Inputs {
    /// PAX SUPPLY is at OFF.
    pub shut: bool,
    /// DROP-OUT is at MAN.
    pub drop: bool,
    /// Pilots that breathe from their mask. No control in the cockpit counts them yet.
    pub pilots: f64,
    /// The cabin altitude in feet, from [`crate::air::cabin::Cabin::altitude`].
    pub cabin: f64,
}

/// Its state.
#[derive(Debug, Clone)]
pub struct Oxygen {
    /// Litres in the bottle.
    pub litres: f64,
    /// The passengers' masks have oxygen.
    pub flows: bool,
    /// They have fallen from the ceiling, and stay down.
    pub fallen: bool,
    /// Psi in the pilots' and in the passengers' line.
    pub lines: [f64; 2],
    switched: bool,
    high: bool,
}

impl Default for Oxygen {
    fn default() -> Self {
        Oxygen { litres: BOTTLE, flows: false, fallen: false, lines: [REDUCED, 0.0], switched: false, high: false }
    }
}

impl Oxygen {
    /// One step, after the air.
    pub fn step(&mut self, inputs: &Inputs, power: Power, faults: Faults, seconds: f64) {
        self.switched = inputs.cabin > SWITCH[usize::from(self.switched)] && !faults.has(Fault::MaskSwitch);
        self.flows = (self.switched || inputs.drop) && !inputs.shut && power.fed("E5");
        self.fallen |= self.flows;
        let each = FLOW.0 + FLOW.1 * ((inputs.cabin - SWITCH[1]) / 1000.0).max(0.0);
        self.high = inputs.cabin >= SILENT;
        let pilot = on(&PILOTS, inputs.cabin) / 2.0 / 100.0 * TABLE / 60.0;
        let used = if self.flows { MASKS * each } else { 0.0 }
            + inputs.pilots * pilot
            + if faults.has(Fault::OxygenLeak) { LEAK } else { 0.0 };
        self.litres = (self.litres - used * seconds / 60.0).max(0.0);
        let behind = REDUCED.min(self.litres / BOTTLE * PRESSURE);
        self.lines = [behind, if self.flows { behind } else { 0.0 }];
    }

    /// Percent in the bottle.
    pub fn percent(&self) -> f64 {
        self.litres / BOTTLE * 100.0
    }

    /// OXY QTY LOW.
    pub fn little(&self) -> bool {
        self.percent() < LITTLE
    }

    /// The warnings of the pilots' line, which also speaks for a bottle that is nearly empty, and of the passengers' one,
    /// which light OXYGEN on the red panel. The second can only speak while its valves are open and the cabin is high.
    pub fn weak(&self) -> [bool; 2] {
        [self.lines[0] < LOW || self.percent() < EMPTY, self.flows && self.high && self.lines[1] < LOW]
    }
}

#[cfg(test)]
#[path = "oxygen/tests.rs"]
mod tests;
