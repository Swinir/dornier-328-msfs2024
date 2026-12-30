//! The ice detector: a probe in the airstream that ice makes heavier. AOM volume 2, PDF page 446.
use super::Inputs;
use crate::faults::{Fault, Faults};
use crate::power::Power;

/// Seconds that the signal lasts; a heater cleans the probe meanwhile. PDF page 446.
const SIGNAL: f64 = 60.0;
/// Seconds of ice in cloud at the given knots until the probe speaks: estimate.
const NEEDS: (f64, f64) = (15.0, 200.0);
/// Degrees Celsius of the meeting air between which cloud droplets freeze on: the warm end from the MEL, item 30-9,
/// which asks for care below 5 degrees, less the warmth of the probe; the cold end is an estimate.
const FREEZES: [f64; 2] = [-30.0, 2.0];

/// Its state.
#[derive(Debug, Clone, Default)]
pub struct Detector {
    /// ICE in the button.
    pub ice: bool,
    /// FAIL in the button.
    pub failed: bool,
    grown: f64,
    left: f64,
    last: f64,
}

impl Detector {
    /// One step.
    pub fn step(&mut self, inputs: &Inputs, power: Power, faults: Faults, seconds: f64) {
        // lost with both alternators: QRH, PDF page 89. Which of the two buses heats the probe is not said
        let fed = power.fed("E19") && (power.heat(0) || power.heat(1));
        // the airframe's ice, which the simulator grows, tells of freezing rain outside of clouds
        let more = inputs.ice > self.last + 1e-6;
        self.last = inputs.ice;
        let cloud = inputs.cloud && (FREEZES[0]..FREEZES[1]).contains(&inputs.outside);
        self.left = (self.left - seconds).max(0.0);
        if self.left > 0.0 {
            self.grown = 0.0;
        } else if cloud || more {
            self.grown += seconds / NEEDS.0 * inputs.airspeed / NEEDS.1;
        }
        let works = fed && !faults.has(Fault::IceDetector);
        if works && self.grown >= 1.0 {
            self.left = SIGNAL;
        }
        if !works {
            self.left = 0.0;
        }
        // the test lights both words: PDF page 446
        let test = inputs.test && fed;
        self.ice = self.left > 0.0 || test;
        self.failed = !works || test;
    }
}
