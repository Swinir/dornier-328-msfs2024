//! What the simulator itself does against ice hangs on lines of `systems.cfg`, one for each kind of heater. We open the
//! line while the real part does not work, so that the simulator lets the ice grow there: a dead pitot heater then
//! blocks the simulator's own airspeed, and the airframe sheds its ice only while our boots fill.
use do328_core::ice::Ice;

use crate::vars::{Given, Vars};

/// The number of each line and the circuit at its end.
pub const LINES: [(u32, &str); 5] =
    [(26, "PitotHeat1"), (27, "PitotHeat2"), (28, "PitotHeat3"), (29, "Boots"), (30, "PropellerHeat")];

/// Steps to wait for the simulator to do what it was told, before it is told again.
const PATIENCE: u32 = 20;

/// Whether the simulator has each line closed, and how long to wait yet.
pub struct Lines([(Option<Given>, u32); LINES.len()]);

impl Lines {
    /// Finds them.
    pub fn new(vars: &mut impl Vars) -> Self {
        Lines(LINES.map(|(line, _)| (vars.given("LINE CONNECTION ON", "bool", Some(line)), 0)))
    }

    /// Opens and closes those that are not as they should be.
    pub fn send(&mut self, vars: &mut impl Vars, ice: &Ice, steps: u32) {
        let heaters = &ice.heaters;
        let [left, right, standby] = heaters.pitot_failed.map(|failed| !failed);
        // the simulator has one switch for both propellers, so one that works keeps both free
        let propellers = heaters.propeller_failed != [true; 2];
        let closed = [left, right, standby, ice.boots.at_work(), propellers];
        for (((line, _), wanted), (now, wait)) in LINES.into_iter().zip(closed).zip(&mut self.0) {
            let Some(now) = *now else { continue };
            *wait = wait.saturating_sub(steps);
            if *wait == 0 && wanted != (vars.given_value(now) > 0.5) {
                vars.connect(line, wanted);
                *wait = PATIENCE;
            }
        }
    }
}
