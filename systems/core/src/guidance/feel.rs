//! What the computer works out of the sensors: the flight path, the angle of attack that carries the aircraft, and how
//! steeply its power would take it up at a steady speed.
use super::inputs::Inputs;

/// Metres a second of a knot, and of a foot a minute; metres a second squared of gravity.
pub const KNOT: f64 = 1852.0 / 3600.0;
/// See [`KNOT`].
pub const FOOT_MINUTE: f64 = 0.3048 / 60.0;
/// See [`KNOT`].
pub const GRAVITY: f64 = 9.80665;
/// Degrees of the angle of attack without lift: the lift table of flight_model.cfg.
const NO_LIFT: f64 = -2.7;
/// Knots under which the true airspeed is not believed. Estimate.
pub const SLOWEST: f64 = 60.0;
/// Seconds over which the angle of attack and the power are evened out. Estimates: shorter ones let the pitch swing.
const EVEN: [f64; 2] = [4.0, 3.0];

/// The state of these.
#[derive(Debug, Default, Clone)]
pub struct Feel {
    /// What the angle of attack above [`NO_LIFT`] would be with level wings at 100 kt indicated. It does not change with
    /// the speed or the bank, only with weight, flaps and load.
    need: f64,
    /// Sine of the path that the power gives at a steady speed: that of the path now and what speeds the aircraft up.
    pub power: f64,
    last: Option<f64>,
}

impl Feel {
    /// One step.
    pub fn step(&mut self, inputs: &Inputs, seconds: f64) {
        let speed = inputs.true_speed.max(SLOWEST);
        let path = path(inputs.climb, speed);
        let need = (inputs.pitch - path - NO_LIFT) * lift(inputs);
        let faster = (speed - self.last.unwrap_or(speed)) * KNOT / seconds / GRAVITY;
        let power = path.to_radians().sin() + faster;
        if self.last.replace(speed).is_none() {
            (self.need, self.power) = (need, power);
        }
        self.need += (need - self.need) * seconds / EVEN[0];
        self.power += (power - self.power) * seconds / EVEN[1];
    }

    /// Degrees of attack that carry the aircraft at this speed and bank.
    pub fn attack(&self, inputs: &Inputs) -> f64 {
        self.need / lift(inputs) + NO_LIFT
    }
}

/// What a degree of attack carries at this speed and bank, 1 for level wings at 100 kt: lift grows with the square of the
/// speed, and in a turn only a part of it carries.
fn lift(inputs: &Inputs) -> f64 {
    (inputs.airspeed.max(SLOWEST) / 100.0).powi(2) * inputs.bank.to_radians().cos().max(0.8)
}

/// Degrees of the flight path for so many feet a minute at a true airspeed.
pub fn path(climb: f64, true_speed: f64) -> f64 {
    (climb * FOOT_MINUTE / (true_speed.max(SLOWEST) * KNOT)).clamp(-0.5, 0.5).asin().to_degrees()
}
