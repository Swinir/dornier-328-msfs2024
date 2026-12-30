//! The synchrophaser: it brings the right propeller to the speed of the left one and their blades into step. The
//! simulator can hold two propellers at one speed; here is when, and when the blades are in step.
//!
//! Source: AOM volume 2, PDF pages 629, 630 and 996.
use super::levers;
use super::parts::{Inputs, towards};

/// Percent NP of the two ranges in which it catches: 1,030 to 1,075 and 1,085 to 1,110 rpm of 1,300.
const RANGES: [(f64, f64); 2] = [(79.2, 82.7), (83.4, 85.4)];
/// Percent NP by which it can move a propeller.
const REACH: f64 = 3.0;
/// Seconds in a range before it catches.
const DELAY: f64 = 8.0;
/// Degrees out of step at which SYNC is lit, and between one blade and the next.
const IN_STEP: f64 = 2.0;
const BLADES: f64 = 60.0;
/// Seconds in which it brings the blades into step. Estimate.
const PULLS: f64 = 4.0;

/// Its state.
#[derive(Debug, Default, Clone)]
pub struct Sync {
    /// It holds both propellers at one speed.
    pub holds: bool,
    /// SYNC is lit: the blades are in step.
    pub lit: bool,
    waited: f64,
    apart: f64,
}

impl Sync {
    /// One step. `feathered`: either propeller is.
    pub fn step(&mut self, inputs: &Inputs, powered: bool, feathered: bool, seconds: f64) {
        let [left, right] = inputs.each;
        let away = left.np - right.np;
        // at MAX a switch at the lever keeps it off, for take-off and approach
        let low = inputs.each.iter().all(|one| one.condition < levers::MAX - 1.0 && one.condition >= levers::MIN);
        let may = powered && low && !feathered && !inputs.on_ground && away.abs() <= REACH;
        let caught = RANGES.iter().any(|range| [left.np, right.np].iter().all(|np| (range.0..=range.1).contains(np)));
        self.waited = if may && (self.holds || caught) { self.waited + seconds } else { 0.0 };
        self.holds = self.waited >= DELAY;
        // 100 % are 1,300 rpm, and one rpm is 6 degrees a second
        self.apart += away * 13.0 * 6.0 * seconds;
        self.apart = (self.apart + BLADES / 2.0).rem_euclid(BLADES) - BLADES / 2.0;
        if self.holds {
            self.apart = towards(self.apart, 0.0, PULLS, seconds);
        }
        self.lit = self.holds && self.apart.abs() <= IN_STEP;
    }
}
