//! Where the glideslope is, and down it. The sim tells neither the slope's angle nor how far the transmitter is: both are
//! worked out with a path of 3 degrees. Estimates, but for the heights that stand for the radio altimeter's (jet, page 33).
use crate::guidance::inputs::Inputs;

/// Degrees of the slope that is taken.
const SLOPE: f64 = 3.0;
/// Degrees of the needle's full travel of 150 mV (general knowledge).
const PER_MILLIVOLT: f64 = 0.7 / 150.0;
/// Seconds in which two thirds of the feet beside the slope go.
const TIME: f64 = 8.0;
/// Feet from where the slope reaches the ground to the localizer's transmitter, past the far end of the runway.
const RUNWAY: f64 = 8000.0;
/// Feet taken for the radio altimeter when it tells nothing: while the slope is captured, and afterwards.
pub const ASSUMED: [f64; 2] = [1500.0, 250.0];
/// Feet a minute of a knot.
const FEET_MINUTE: f64 = 6076.12 / 60.0;

/// Feet along the ground to where the slope comes from, at this height.
pub fn distance(height: f64) -> f64 {
    height / SLOPE.to_radians().tan()
}

/// Feet to the localizer's transmitter where no DME tells it. PDF page 163.
pub fn to_localizer(inputs: &Inputs) -> f64 {
    distance(inputs.radio_altitude.unwrap_or(ASSUMED[0])) + RUNWAY
}

/// Feet by which the slope is above, for so many millivolts.
pub fn above(millivolts: f64, height: f64) -> f64 {
    distance(height) * (millivolts * PER_MILLIVOLT).to_radians().tan()
}

/// Feet a minute that stay on the slope or take the aircraft back to it.
pub fn climb(above: f64, true_speed: f64) -> f64 {
    -true_speed * FEET_MINUTE * SLOPE.to_radians().sin() + above / TIME * 60.0
}
