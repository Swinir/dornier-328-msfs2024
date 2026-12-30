//! How far and how fast the guidance may tilt the aircraft. The numbers are in the data sheet, under autopilot.

/// Degrees of bank at most. AOM volume 2, PDF page 160, as the next one.
pub const BANK: f64 = 35.0;
/// In heading hold, as in HDG.
pub const BANK_HEADING: f64 = 27.0;
/// Degrees of pitch at most, up and down, and when a pilot has set them with TCS. Jet, page 25.
pub const PITCH: f64 = 20.0;
/// See [`PITCH`].
pub const PITCH_TCS: f64 = 30.0;
/// Degrees a second in pitch hold. Jet, page 25.
pub const PITCH_RATE: f64 = 3.0;
/// Degrees a second in roll: jet, page 21, on the way back from too much bank, and page 43, in HDG. That the basic modes
/// roll as fast as HDG is an estimate.
const ROLL_RATES: [f64; 2] = [7.5, 4.0];

/// Degrees a second to roll with at this bank.
pub fn roll_rate(bank: f64) -> f64 {
    ROLL_RATES[usize::from(bank.abs() <= BANK)]
}

/// A step from a value toward a goal, no longer than `most`.
pub fn toward(at: f64, goal: f64, most: f64) -> f64 {
    at + (goal - at).clamp(-most, most)
}

/// The short way from one heading to another, -180 to 180 degrees, right positive.
pub fn turn(from: f64, to: f64) -> f64 {
    (to - from + 180.0).rem_euclid(360.0) - 180.0
}
