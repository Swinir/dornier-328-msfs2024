//! To a heading.
use crate::guidance::feel::{GRAVITY, KNOT, SLOWEST};
use crate::guidance::limits;

/// Seconds in which two thirds of a small error go. With it the bank comes off as fast as the roll rates allow, not
/// faster, whatever the speed. Estimate.
const TIME: f64 = 10.0;

/// Degrees of bank toward a heading, the short way round and no more than `most`.
pub fn bank(heading: f64, wanted: f64, true_speed: f64, most: f64) -> f64 {
    // a turn's degrees a second are g tan(bank) / speed: the same bank turns a fast aircraft slowly
    let gain = true_speed.max(SLOWEST) * KNOT / GRAVITY / TIME;
    (limits::turn(heading, wanted) * gain).clamp(-most, most)
}
