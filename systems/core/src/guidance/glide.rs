//! The glideslope: armed until the localizer is flown and the slope is reached, then flown. AOM volume 2, PDF pages 164
//! and 165; "jet" is the training manual ATA 22 of the 328-300.
use super::inputs::{Inputs, Radio};
use super::laws::glideslope;
use super::rate::Rate;

/// Seconds that it waits at least before it captures. Jet, page 34.
const ARMED: f64 = 3.0;
/// Seconds before the needle would be in the middle that the glideslope is captured. Estimate.
const AHEAD: f64 = 8.0;

/// The glideslope: armed, then flown.
#[derive(Debug, Default, Clone)]
pub struct Glide {
    /// It is flown.
    pub flown: bool,
    since: f64,
    needle: Rate,
}

impl Glide {
    /// Feet by which the slope is above.
    fn above(&self, inputs: &Inputs, millivolts: f64) -> f64 {
        let assumed = glideslope::ASSUMED[usize::from(self.flown && self.since >= 15.0)];
        glideslope::above(millivolts, inputs.radio_altitude.unwrap_or(assumed))
    }

    /// One step. True: the slope is captured now. Only after the localizer, PDF page 164.
    pub fn step(&mut self, radio: &Radio, localizer: bool, seconds: f64) -> bool {
        self.since += seconds;
        let Some(millivolts) = radio.glide else {
            return false;
        };
        self.needle.step(millivolts, seconds);
        if self.flown || !localizer {
            return false;
        }
        // jet, page 34: under 20 mV, or under 150 mV and about to be reached
        let reached = -self.needle.each_second * millivolts.signum() * AHEAD >= millivolts.abs();
        let close = millivolts.abs() < 20.0 || millivolts.abs() < 150.0 && reached;
        if self.since >= ARMED && close {
            (self.flown, self.since) = (true, 0.0);
            return true;
        }
        false
    }

    /// Feet a minute to fly for it.
    pub fn climb(&self, inputs: &Inputs) -> f64 {
        let above = self.needle.last.map_or(0.0, |millivolts| self.above(inputs, millivolts));
        glideslope::climb(above, inputs.true_speed)
    }
}
