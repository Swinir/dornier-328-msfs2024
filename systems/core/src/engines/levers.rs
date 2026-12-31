//! Where the levers stand. The condition lever's places are those of `data/cockpit-controls.json`, in percent of its
//! way: FUEL OFF 0, FEA 19.9, MIN 39.5, HIGH TAXI 76.7, MAX 100.

/// Below this the fuel is cut off.
pub const CUT_OFF: f64 = 10.0;
/// Below this the lever feathers the propeller, by its rods and by its switch, which close nearly together.
pub const FEATHER: f64 = 30.0;
/// The lowest speed of the propeller.
pub const MIN: f64 = 39.0;
/// Where the propeller's least speed on the ground begins to change from the low to the high one.
pub const HIGH_TAXI: f64 = 76.7;
/// The highest speed.
pub const MAX: f64 = 100.0;
/// Percent of the power lever in full reverse, as `min_throttle_limit` of `engines.cfg`.
pub const REVERSE: f64 = -25.0;
/// Percent of the power lever up to which it sets the angle of the blades itself, as `min_flight_beta_throttle_pos` of
/// `engines.cfg`: from ground idle, 0, to here. Estimate: the simulator leaves the place open.
pub const BETA: f64 = 10.0;
/// Its stop at flight idle, where the governor has the blades already.
pub const FLIGHT_IDLE: f64 = 10.5;
/// Percent of the power lever above which it is in the take-off range. Estimate: the mark NORM T/O is at 93.
const TAKE_OFF: f64 = 88.0;

/// Percent of the condition lever's way from which it stands at take-off. Estimate: just under its stop at MAX.
const HIGHEST: f64 = 95.0;

/// Whether the condition lever stands as for a take-off.
pub fn highest(condition: f64) -> bool {
    condition >= HIGHEST
}

/// Whether a power lever is in the take-off range.
pub fn take_off(power: f64) -> bool {
    power >= TAKE_OFF
}
