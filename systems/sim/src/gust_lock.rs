//! The gust lock: AOM volume 2, PDF page 361. Its lever between the power levers pins the ailerons and the elevators,
//! each once the crew has brought it to its place: the wheel level, the column forward. The simulator has no such lock,
//! so the module holds its controls there in each picture. With the lock on the power levers do not go over flight
//! idle; the cockpit's code keeps the lever from ON while one of them is over it.
//!
//! What is set are the simulator's inputs. Whether a stick that moves meanwhile wins for a moment shows only there.
use do328_core::engines::levers::FLIGHT_IDLE;

use crate::vars::{Given, Own, Vars};

/// How near the middle the wheel and how far forward the column must be before the pins fall in: estimates.
const LEVEL: f64 = 0.05;
const FORWARD: f64 = -0.85;
/// How far a control may be from its place before it is set again.
const APART: f64 = 0.001;

/// The link.
pub struct GustLock {
    lever: Own,
    /// The ailerons, right is positive, and the elevators, down is negative: -1 to 1.
    controls: [Option<Given>; 2],
    throttles: [Option<Given>; 2],
    pinned: [bool; 2],
    begun: bool,
}

impl GustLock {
    /// Finds the variables.
    pub fn new(vars: &mut impl Vars) -> Self {
        GustLock {
            lever: vars.own("DO328_GUST_LOCK"),
            controls: ["AILERON POSITION", "ELEVATOR POSITION"].map(|name| vars.given(name, "percent over 100", None)),
            throttles: [1, 2].map(|n| vars.given("GENERAL ENG THROTTLE LEVER POSITION", "percent", Some(n))),
            pinned: [false; 2],
            begun: false,
        }
    }

    /// Called for each picture, once the switches stand where the flight begins.
    pub fn hold(&mut self, vars: &mut impl Vars) {
        let first = !std::mem::replace(&mut self.begun, true);
        if vars.own_value(self.lever) < 0.5 {
            self.pinned = [false; 2];
            return;
        }
        for (i, control) in self.controls.into_iter().enumerate() {
            let Some(control) = control else { continue };
            let (at, place) = (vars.given_value(control), [0.0, -1.0][i]);
            // an aircraft that is found locked was left so by its last crew
            self.pinned[i] |= first || if i == 0 { at.abs() < LEVEL } else { at < FORWARD };
            if self.pinned[i] && (at - place).abs() > APART {
                vars.set_given(control, place);
            }
        }
        for throttle in self.throttles.into_iter().flatten() {
            if vars.given_value(throttle) > FLIGHT_IDLE + 0.1 {
                vars.set_given(throttle, FLIGHT_IDLE);
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::vars::Fake;

    const THROTTLE: &str = "GENERAL ENG THROTTLE LEVER POSITION:1";

    fn sim(lever: f64) -> (Fake, GustLock) {
        let mut sim = Fake::default();
        for name in ["AILERON POSITION", "ELEVATOR POSITION", THROTTLE] {
            sim.given.insert(name.into(), 0.4);
        }
        sim.own.insert("DO328_GUST_LOCK".into(), lever);
        let lock = GustLock::new(&mut sim);
        (sim, lock)
    }

    fn now(sim: &Fake) -> [f64; 2] {
        ["AILERON POSITION", "ELEVATOR POSITION"].map(|name| sim.given[name])
    }

    #[test]
    fn a_parked_aircraft_is_locked_until_the_lever_goes_off() {
        let (mut sim, mut lock) = sim(1.0);
        lock.hold(&mut sim);
        assert_eq!(now(&sim), [0.0, -1.0]);
        sim.own.insert("DO328_GUST_LOCK".into(), 0.0);
        sim.given.insert("AILERON POSITION".into(), 0.7);
        lock.hold(&mut sim);
        assert_eq!(now(&sim), [0.7, -1.0]);
    }

    #[test]
    fn the_pins_fall_in_where_the_crew_brings_the_controls() {
        let (mut sim, mut lock) = sim(0.0);
        lock.hold(&mut sim);
        sim.own.insert("DO328_GUST_LOCK".into(), 1.0);
        lock.hold(&mut sim);
        assert_eq!(now(&sim), [0.4, 0.4]);
        sim.given.insert("AILERON POSITION".into(), 0.02);
        sim.given.insert("ELEVATOR POSITION".into(), -0.9);
        lock.hold(&mut sim);
        sim.given.insert("AILERON POSITION".into(), 0.8);
        sim.given.insert("ELEVATOR POSITION".into(), 0.8);
        lock.hold(&mut sim);
        assert_eq!(now(&sim), [0.0, -1.0]);
    }

    #[test]
    fn the_power_levers_stay_at_flight_idle_while_it_is_on() {
        let (mut sim, mut lock) = sim(1.0);
        sim.given.insert(THROTTLE.into(), 80.0);
        lock.hold(&mut sim);
        assert_eq!(sim.given[THROTTLE], 10.5);
        sim.given.insert(THROTTLE.into(), -20.0);
        lock.hold(&mut sim);
        assert_eq!(sim.given[THROTTLE], -20.0);
        sim.own.insert("DO328_GUST_LOCK".into(), 0.0);
        sim.given.insert(THROTTLE.into(), 80.0);
        lock.hold(&mut sim);
        assert_eq!(sim.given[THROTTLE], 80.0);
    }
}
