//! A small aircraft for the tests alone: a point with lift, drag, weight and power, that takes pitch and bank as told,
//! after a while. It is not the simulator's aircraft: what flies well here has still to be tried there.
use crate::air::sky;
use crate::guidance::Attitude;
use crate::guidance::feel::{GRAVITY, KNOT};
use crate::guidance::inputs::Inputs;
use crate::guidance::limits::toward;

/// The data sheet's wing area in square metres; drag and lift as flight_model.cfg has them: the least drag, what it grows
/// by, the lift at the least drag, and lift without angle of attack and for each degree of it. The drag is within 2 % of
/// what tools/performance/ works out from the same file.
const WING: f64 = 40.0;
const DRAG: (f64, f64, f64) = (0.024, 0.0362, 0.1);
const LIFT: (f64, f64) = (0.25, 0.0914);
/// Watt that both propellers make of all the power, at any height. Estimate: it gives the published climbs of the data
/// sheet at sea level, 15,000 ft and 22,000 ft within 5 %.
pub const POWER: f64 = 1_950_000.0;
/// Degrees a second at most in pitch and in roll.
const FOLLOWS: [f64; 2] = [5.0, 12.0];

pub struct Aircraft {
    pub mass: f64,
    /// Part of the power.
    pub power: f64,
    /// Seconds after which two thirds of an order are done.
    pub lag: f64,
    pub pitch: f64,
    pub bank: f64,
    pub heading: f64,
    /// Feet.
    pub altitude: f64,
    /// Metres a second, true.
    pub speed: f64,
    /// Degrees.
    pub path: f64,
    /// Feet east and north.
    pub at: [f64; 2],
    /// Knots that the air moves east and north.
    pub wind: [f64; 2],
}

/// Density as a part of that at sea level, and the speed of sound, on a standard day.
fn air(altitude: f64) -> (f64, f64) {
    let kelvin = 288.15 - 0.0019812 * altitude;
    (sky::pressure(altitude) / sky::SEA * 288.15 / kelvin, (1.4 * sky::GAS * kelvin).sqrt())
}

impl Aircraft {
    /// Level at an altitude and at this many knots indicated, with the power for it.
    pub fn level(mass: f64, altitude: f64, airspeed: f64) -> Self {
        let speed = airspeed * KNOT / air(altitude).0.sqrt();
        let mut new = Aircraft {
            mass,
            power: 0.0,
            lag: 0.7,
            pitch: 0.0,
            bank: 0.0,
            heading: 0.0,
            altitude,
            speed,
            path: 0.0,
            at: [0.0; 2],
            wind: [0.0; 2],
        };
        let lift = mass * GRAVITY / new.pressure();
        new.pitch = (lift - LIFT.0) / LIFT.1;
        new.power = new.drag(lift) * speed / POWER;
        new
    }

    /// Newton that a coefficient of 1 gives.
    fn pressure(&self) -> f64 {
        0.5 * 1.225 * air(self.altitude).0 * self.speed.powi(2) * WING
    }

    fn drag(&self, lift: f64) -> f64 {
        (DRAG.0 + DRAG.1 * (lift - DRAG.2).powi(2)) * self.pressure()
    }

    pub fn airspeed(&self) -> f64 {
        self.speed * air(self.altitude).0.sqrt() / KNOT
    }

    /// Feet a minute.
    pub fn climb(&self) -> f64 {
        self.speed * self.path.to_radians().sin() / 0.3048 * 60.0
    }

    /// One step with an order for pitch and bank, or with the controls held still.
    pub fn step(&mut self, order: Option<Attitude>, seconds: f64) {
        if let Some(order) = order {
            for (at, goal, most) in
                [(&mut self.pitch, order.pitch, FOLLOWS[0]), (&mut self.bank, order.bank, FOLLOWS[1])]
            {
                *at = toward(*at, *at + (goal - *at) * seconds / self.lag, most * seconds);
            }
        }
        let lift = LIFT.0 + LIFT.1 * (self.pitch - self.path);
        let (up, weight) = (lift * self.pressure(), self.mass * GRAVITY);
        let (bank, path) = (self.bank.to_radians(), self.path.to_radians());
        let push = self.power * POWER / self.speed - self.drag(lift) - weight * path.sin();
        self.path += ((up * bank.cos() - weight * path.cos()) / (self.mass * self.speed)).to_degrees() * seconds;
        self.heading += (up * bank.sin() / (self.mass * self.speed * path.cos())).to_degrees() * seconds;
        self.heading = self.heading.rem_euclid(360.0);
        self.speed += push / self.mass * seconds;
        self.altitude += self.climb() / 60.0 * seconds;
        let (way, along) = (self.heading.to_radians(), self.speed * self.path.to_radians().cos());
        for (i, air) in [along * way.sin(), along * way.cos()].into_iter().enumerate() {
            self.at[i] += (air + self.wind[i] * KNOT) / 0.3048 * seconds;
        }
    }

    /// What its sensors tell.
    pub fn tell(&self, inputs: &mut Inputs) {
        inputs.pitch = self.pitch;
        inputs.bank = self.bank;
        inputs.heading = self.heading;
        inputs.airspeed = self.airspeed();
        inputs.true_speed = self.speed / KNOT;
        inputs.mach = self.speed / air(self.altitude).1;
        inputs.altitude = self.altitude;
        inputs.climb = self.climb();
    }
}
