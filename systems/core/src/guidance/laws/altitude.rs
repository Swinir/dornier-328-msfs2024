//! To an altitude, and when to begin to level off for it.

/// Feet a second squared with which it levels off: a twentieth of gravity. Estimate, see the gaps in issue #16.
const PULL: f64 = 0.05 * 32.174;
/// Seconds in which two thirds of a small error go. Estimate.
const TIME: f64 = 7.0;

/// Feet a minute for an altitude so many feet above: the climb from which a steady pull ends there. For the last feet it
/// falls with the error itself.
pub fn climb(above: f64) -> f64 {
    let (error, near) = (above.abs(), PULL * TIME * TIME);
    let speed = if error < near { error / TIME } else { (2.0 * PULL * (error - near / 2.0)).sqrt() };
    speed * 60.0 * above.signum()
}
