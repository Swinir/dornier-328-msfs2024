//! The engine's oil: pressure from the pump on the gas generator, temperature, and what a leak does.
//!
//! Sources: `engine.oil_*` in `data/do328-110.json`; P&WC training manual, chapter 7 (the check valve opens between 25
//! and 35 % NH at 48 psi, the regulator holds 60 psi within 5 above 75 %).
use super::parts::{along, towards};

/// Percent NH : psi, with warm oil.
const PRESSURE: [(f64, f64); 4] = [(0.0, 0.0), (25.0, 20.0), (35.0, 48.0), (75.0, 60.0)];
/// Colder than this the oil is thick and presses more: psi for each degree. Estimate; 200 psi are allowed at a start.
const THICK: (f64, f64) = (40.0, 1.2);
/// Degrees Celsius that the cooler holds at idle and at full power, and what the air's temperature adds to them for
/// each degree above 15. Estimates between the limits of 0 and 115 degrees.
const WARM: [(f64, f64); 2] = [(60.0, 65.0), (100.0, 85.0)];
const AIR: f64 = 0.5;
/// Seconds for two thirds of the way while it runs, and while it stands. Estimates.
const LAG: (f64, f64) = (240.0, 5400.0);
/// Seconds in which a leak empties the tank, and the part of the oil below which the pump draws air. Estimates.
const LEAKS: f64 = 120.0;
const SUCKS: f64 = 0.3;
/// Degrees that an engine without oil gets hotter. Estimate.
const DRY: f64 = 80.0;

/// The oil of one engine.
#[derive(Debug, Clone)]
pub struct Oil {
    /// Pounds per square inch.
    pub pressure: f64,
    /// Degrees Celsius.
    pub heat: f64,
    /// Part of the full tank.
    pub level: f64,
}

impl Default for Oil {
    fn default() -> Self {
        Oil { pressure: 0.0, heat: 15.0, level: 1.0 }
    }
}

impl Oil {
    /// That of an engine that has stood long in this air, or run.
    pub fn at(runs: bool, nh: f64, outside: f64) -> Self {
        Oil { heat: if runs { along(&WARM, nh) } else { outside }, ..Default::default() }
    }

    /// One step.
    pub fn step(&mut self, nh: f64, leaks: bool, outside: f64, seconds: f64) {
        if leaks {
            self.level = (self.level - seconds / LEAKS).max(0.0);
        }
        let there = (self.level / SUCKS).min(1.0);
        let runs = nh > WARM[0].0 / 2.0;
        let goal = along(&WARM, nh) + AIR * (outside - 15.0).max(0.0) + DRY * (1.0 - there);
        let (goal, lag) = if runs { (goal, LAG.0) } else { (outside, LAG.1) };
        self.heat = towards(self.heat, goal, lag, seconds);
        let turns = (nh / 25.0).min(1.0);
        self.pressure = (along(&PRESSURE, nh) + (THICK.0 - self.heat).max(0.0) * THICK.1 * turns) * there;
    }
}
