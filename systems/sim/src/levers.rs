//! Hardware power levers that the player has calibrated on the tablet (issue #101): while that is on, the module puts
//! each lever of the aircraft where its axis says, over the simulator's own setting of the axis. Off, which is how it
//! begins, nothing is touched. Whether the simulator's events arrive here and its own setting gives way shows only
//! there.
use do328_core::engines::calibration::{Points, percent};

use crate::vars::{Given, Own, Vars};

/// Percent that a lever may be from its place before it is set again.
const APART: f64 = 0.1;
/// The bits of `DO328_LEVER_<n>_HAS`: which places the player has set.
const REVERSE: u8 = 1;
const NEEDED: u8 = 2 | 4 | 8;

struct Lever {
    throttle: Option<Given>,
    /// What its axis said last, and whether it said anything: for the tablet.
    raw: Own,
    heard: Own,
    places: [Own; 4],
    has: Own,
}

/// The link.
pub struct Levers {
    on: Own,
    each: [Lever; 2],
}

impl Levers {
    /// Finds the variables.
    pub fn new(vars: &mut impl Vars) -> Self {
        Levers {
            on: vars.own("DO328_LEVER_CAL"),
            each: [1, 2].map(|n| {
                let mut own = |what: &str| vars.own(&format!("DO328_LEVER_{n}_{what}"));
                let (raw, heard, has) = (own("RAW"), own("HEARD"), own("HAS"));
                let places = ["REV", "GI", "FI", "MAX"].map(own);
                Lever {
                    throttle: vars.given("GENERAL ENG THROTTLE LEVER POSITION", "percent", Some(n)),
                    raw,
                    heard,
                    places,
                    has,
                }
            }),
        }
    }

    /// Called for each picture with what the axes said last, before the gust lock.
    pub fn hold(&mut self, vars: &mut impl Vars, axes: [Option<f64>; 2]) {
        let on = vars.own_value(self.on) > 0.5;
        for (lever, axis) in self.each.iter().zip(axes) {
            let Some(raw) = axis else { continue };
            vars.set_own(lever.raw, raw);
            vars.set_own(lever.heard, 1.0);
            let has = vars.own_value(lever.has) as u8;
            let (true, Some(throttle)) = (on && has & NEEDED == NEEDED, lever.throttle) else { continue };
            let [reverse, ground_idle, flight_idle, full] = lever.places.map(|own| vars.own_value(own));
            let reverse = (has & REVERSE != 0).then_some(reverse);
            let Some(want) = percent(Points { reverse, ground_idle, flight_idle, full }, raw) else { continue };
            if (vars.given_value(throttle) - want).abs() > APART {
                vars.set_given(throttle, want);
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::vars::Fake;

    const LEFT: &str = "GENERAL ENG THROTTLE LEVER POSITION:1";
    const RIGHT: &str = "GENERAL ENG THROTTLE LEVER POSITION:2";

    fn sim(on: f64, has: f64) -> (Fake, Levers) {
        let mut sim = Fake::default();
        for (name, value) in [("GI", 0.0), ("FI", 4000.0), ("MAX", 16000.0), ("REV", -16000.0)] {
            sim.own.insert(format!("DO328_LEVER_1_{name}"), value);
        }
        sim.own.insert("DO328_LEVER_1_HAS".into(), has);
        sim.own.insert("DO328_LEVER_CAL".into(), on);
        sim.given.extend([(LEFT.into(), 40.0), (RIGHT.into(), 40.0)]);
        let levers = Levers::new(&mut sim);
        (sim, levers)
    }

    #[test]
    fn a_calibrated_lever_goes_where_its_axis_says() {
        let (mut sim, mut levers) = sim(1.0, 15.0);
        levers.hold(&mut sim, [Some(4000.0), Some(4000.0)]);
        assert_eq!(sim.given[LEFT], 10.5);
        assert_eq!(sim.given[RIGHT], 40.0, "the other one has no places");
        assert_eq!((sim.own["DO328_LEVER_2_RAW"], sim.own["DO328_LEVER_2_HEARD"]), (4000.0, 1.0));
        levers.hold(&mut sim, [Some(-16000.0), None]);
        assert_eq!(sim.given[LEFT], -25.0);
    }

    #[test]
    fn off_or_half_set_or_unheard_nothing_is_touched() {
        for (on, has) in [(0.0, 15.0), (1.0, 6.0)] {
            let (mut sim, mut levers) = sim(on, has);
            levers.hold(&mut sim, [Some(16000.0), None]);
            assert_eq!(sim.given[LEFT], 40.0, "{on} {has}");
        }
        let (mut sim, mut levers) = sim(1.0, 15.0);
        levers.hold(&mut sim, [None, None]);
        assert_eq!(sim.given[LEFT], 40.0);
    }

    #[test]
    fn without_reverse_the_lever_ends_at_ground_idle() {
        let (mut sim, mut levers) = sim(1.0, 14.0);
        levers.hold(&mut sim, [Some(-16000.0), None]);
        assert_eq!(sim.given[LEFT], 0.0);
    }
}
