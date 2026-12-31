//! The take-off phase, which holds back new messages and chimes: AOM volume 2, PDF pages 84 and 85.
use super::Flight;

/// Percent of torque and knots from which the take-off run counts, and at which it no longer does.
const STRONG: [f64; 2] = [51.0, 50.0];
const FAST: f64 = 70.0;
/// Feet above the field and seconds in the air that end it.
const CLIMBED: f64 = 400.0;
const LONG: f64 = 20.0;

/// The phase, and what it remembers.
#[derive(Debug, Default, Clone)]
pub struct Phase {
    /// It is on.
    pub takeoff: bool,
    field: f64,
    air: f64,
}

impl Phase {
    /// One step.
    pub fn step(&mut self, flight: &Flight, seconds: f64) {
        if flight.on_ground {
            (self.field, self.air) = (flight.altitude, 0.0);
        } else {
            self.air += seconds;
        }
        let low = flight.on_ground || (self.air < LONG && flight.altitude < self.field + CLIMBED);
        let begins = flight.on_ground && flight.airspeed >= FAST && flight.torque.iter().all(|&it| it >= STRONG[0]);
        let ends = !low || flight.airspeed <= FAST || flight.torque.iter().any(|&it| it <= STRONG[1]);
        self.takeoff = (self.takeoff || begins) && !ends;
    }
}
