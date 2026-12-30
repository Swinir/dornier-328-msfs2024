//! To a speed with the elevator alone: the path decides how much of the power goes into climbing and how much into speed.
use crate::guidance::feel::{FOOT_MINUTE, Feel, GRAVITY, KNOT};
use crate::guidance::inputs::Inputs;

/// Seconds in which two thirds of an error go. Estimate: "in the long run", PDF page 167.
const TIME: f64 = 12.0;
/// The part by which the true airspeed grows for each metre of climb at the same indicated one: half of what the density
/// loses, in the standard atmosphere's lower part.
const THINNER: f64 = 4.8e-5;

/// Degrees of the path on which the aircraft goes to this many knots indicated, by no more than `most` knots a second.
pub fn path(inputs: &Inputs, feel: &Feel, wanted: f64, most: f64) -> f64 {
    let ratio = inputs.true_speed / inputs.airspeed.max(40.0);
    let faster = ((wanted - inputs.airspeed) / TIME).clamp(-most, most) * ratio
        + inputs.true_speed * inputs.climb * FOOT_MINUTE * THINNER;
    (feel.power - faster * KNOT / GRAVITY).clamp(-0.35, 0.35).asin().to_degrees()
}
