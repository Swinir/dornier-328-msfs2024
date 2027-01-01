//! How far and how fast the guidance may tilt the aircraft. The numbers are in the data sheet, under autopilot.

use super::feel::{GRAVITY, KNOT, SLOWEST};
use crate::warnings::SLOW;

/// Degrees of bank at most. AOM volume 2, PDF page 160, as the next one.
pub const BANK: f64 = 35.0;
/// In HDG and in heading hold; and in HDG with the BANK button.
pub const BANKS_HEADING: [f64; 2] = [27.0, 17.0];
/// Degrees of pitch at most, up and down, and when a pilot has set them with TCS. Jet, page 25.
pub const PITCH: f64 = 20.0;
/// See [`PITCH`].
pub const PITCH_TCS: f64 = 30.0;
/// Degrees of pitch for the take-off, PDF pages 539 and 540, and for a go-around: PDF page 171 has 10 for that, while
/// volume 1, pages 438 and 440, and the quick reference handbook, page 27, have 8.
pub const LAUNCH: f64 = 8.0;
/// Degrees a second in pitch hold, and in the other modes. Jet, page 25.
const PITCH_RATES: [f64; 2] = [3.0, 0.644];
/// Times gravity that the pitch wheel may add or take. Jet, page 25.
const WHEEL_LOAD: f64 = 0.3;
/// Degrees a second in roll: at most, for the way back from too much bank; in HDG; in HDG with the BANK button. Jet, pages
/// 21 and 43. That the basic modes roll as fast as HDG is an estimate.
const ROLL_RATES: [f64; 3] = [7.5, 4.0, 2.0];
/// The highest speeds: knots, Mach, and knots with the gear out. Data sheet: limits.vmo, limits.mmo, limits.vle.
const FASTEST: (f64, f64, f64) = (270.0, 0.59, 200.0);

/// Degrees a second to roll with at this bank.
pub fn roll_rate(bank: f64, low: bool) -> f64 {
    if bank.abs() > BANK { ROLL_RATES[0] } else { ROLL_RATES[1 + usize::from(low)] }
}

/// Degrees a second to pitch with, in pitch hold (`held`) or in another mode: a fast aircraft feels the same rate more.
pub fn pitch_rate(held: bool, true_speed: f64) -> f64 {
    let load = (WHEEL_LOAD * GRAVITY / (true_speed.max(SLOWEST) * KNOT)).to_degrees();
    if held { load.min(PITCH_RATES[0]) } else { PITCH_RATES[1] }
}

/// Knots indicated that must not be passed now. The speed tape shows the same: `highest` in avionics/src/pfd/speed.ts.
/// `slow`: the fuel system asks for less, [`SLOW`].
pub fn fastest(airspeed: f64, mach: f64, gear: bool, slow: bool) -> f64 {
    let (knots, number) = if slow { (SLOW[0], SLOW[1]) } else { (FASTEST.0, FASTEST.1) };
    let by_mach = if mach > 0.2 { airspeed / mach * number } else { knots };
    by_mach.min(if gear { FASTEST.2.min(knots) } else { knots })
}

/// A step from a value toward a goal, no longer than `most`.
pub fn toward(at: f64, goal: f64, most: f64) -> f64 {
    at + (goal - at).clamp(-most, most)
}

/// The short way from one heading to another, -180 to 180 degrees, right positive.
pub fn turn(from: f64, to: f64) -> f64 {
    (to - from + 180.0).rem_euclid(360.0) - 180.0
}
