//! To a radio beam: when to turn onto it, and the bank that takes the aircraft there and holds it there. The law knows
//! the feet beside the beam and how fast they close, so a wind from the side needs no term of its own. No manual gives a
//! gain: they are estimates.
use crate::guidance::feel::GRAVITY;

/// Millivolts: beyond the first the beam sensor never trips, within the second it always does. Jet, page 33.
const SENSOR: (f64, f64) = (180.0, 35.0);
/// Seconds of flight that it takes to roll into the turn onto the beam. Estimate.
const ROLL_IN: f64 = 3.0;
/// Degrees at which the beam is cut at most during the capture. Jet, page 49.
const CUT: f64 = 45.0;
/// Degrees between heading and course beyond which nothing is captured: up to 90 is possible (PDF page 161).
const MOST: f64 = 105.0;
/// Metres in a foot.
const METRE: f64 = 0.3048;

/// How closely a beam is followed: seconds in which the feet beside it would close, and those in which the speed of
/// closing comes to that.
#[derive(Debug, Clone, Copy)]
pub struct Gain {
    /// Seconds in which the feet would close.
    pub near: f64,
    /// Seconds in which the closing speed comes to that.
    pub damp: f64,
}

/// What the aircraft does beside a beam.
#[derive(Debug, Clone, Copy)]
pub struct Beside {
    /// Millivolts, and feet; positive: the beam is to the right.
    pub millivolts: f64,
    /// See [`Beside::millivolts`].
    pub feet: f64,
    /// Feet a second by which the beam comes from the right.
    pub closing: f64,
    /// Degrees of the heading right of the course.
    pub across: f64,
    /// Feet a second, true.
    pub speed: f64,
}

impl Beside {
    /// Whether it is time to turn onto the beam with no more than this bank.
    pub fn trips(&self, bank: f64) -> bool {
        let off = self.millivolts.abs();
        if off > SENSOR.0 || self.across.abs() > MOST {
            return false;
        }
        // the distance across that the turn onto the course needs, if the heading goes toward the beam
        let toward = (self.across * self.millivolts.signum()).clamp(0.0, 90.0).to_radians();
        let radius = self.speed.powi(2) / (GRAVITY / METRE * bank.to_radians().tan());
        off <= SENSOR.1 || self.feet.abs() <= radius * (1.0 - toward.cos()) + self.speed * toward.sin() * ROLL_IN
    }

    /// Degrees of bank that close on the beam, no more than `most`.
    pub fn bank(&self, gain: Gain, most: f64) -> f64 {
        let fastest = self.speed * CUT.to_radians().sin();
        let wanted = (self.feet / gain.near).clamp(-fastest, fastest);
        let sideways = (wanted - self.closing) / gain.damp * METRE;
        // across the course only the part of the turn that points at the beam counts
        let pointing = self.across.to_radians().cos().max(0.5);
        (sideways / (GRAVITY * pointing)).atan().to_degrees().clamp(-most, most)
    }
}
