//! What the gauges show of each engine. Two real engines never read quite the same, so the left one reads a little less
//! than the simulator's engine does, on every flight alike. The right one is the reference and shows it as it is, so no
//! gauge shows a limit passed that the simulator's engine has kept, but for the warmer oil of the left one.
//!
//! Only what is shown differs, and whatever judges the shown value: thrust, the engine controls and autofeather have the
//! true ones. Propeller speed and blades are equal, as the governors hold them. All sizes are estimates (issue #92).
use super::{Engine, One, autofeather::Autofeather};

/// How the left engine differs: percent of torque, percent NH, degrees between the turbines, degrees and psi of oil.
const TORQUE: f64 = -1.0;
const NH: f64 = -0.3;
const ITT: f64 = -8.0;
const OIL_HEAT: f64 = 3.0;
const OIL_PRESSURE: f64 = -2.0;
/// Part of the fuel flow.
const FLOW: f64 = 0.985;
/// Percent NH from which the difference begins and at which it is whole, so that a standing engine shows what it is.
const TURNS: (f64, f64) = (20.0, 60.0);
/// Percent torque under which its difference gets smaller, so that none is still none.
const PULLS: f64 = 20.0;
/// Degrees Celsius that the turbine gets hotter for each percent NH that a surge takes away. Estimate.
const SURGE: f64 = 6.0;

/// What the gauges of one engine show.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Gauges {
    /// Percent; a held autofeather TEST button stands for it.
    pub torque: f64,
    /// Percent.
    pub nh: f64,
    /// Degrees Celsius between the turbines.
    pub itt: f64,
    /// Degrees Celsius of the oil.
    pub oil_heat: f64,
    /// Pounds per square inch of the oil.
    pub oil_pressure: f64,
}

/// The gauges of an engine; `side` is 0 for the left one.
pub fn gauges(side: usize, one: &One, engine: &Engine) -> Gauges {
    let part = if side == 0 { ((one.nh - TURNS.0) / (TURNS.1 - TURNS.0)).clamp(0.0, 1.0) } else { 0.0 };
    let torque = Autofeather::shown(one);
    let pull = if one.feather_test { 0.0 } else { (torque / PULLS).clamp(0.0, 1.0) };
    Gauges {
        torque: torque + TORQUE * part * pull,
        nh: one.nh + NH * part,
        itt: engine.start.itt + ITT * part + SURGE * engine.control.dip,
        oil_heat: engine.oil.heat + OIL_HEAT * part,
        // an engine that has lost its oil has none on either side
        oil_pressure: (engine.oil.pressure + OIL_PRESSURE * part).max(0.0),
    }
}

/// The fuel flow that is shown, in the unit in which it is given.
pub fn flow(side: usize, burnt: f64) -> f64 {
    if side == 0 { burnt * FLOW } else { burnt }
}
