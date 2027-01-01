//! The knobs for heading, altitude and speed. The cockpit's are variables of ours. The simulator has selectors of its own,
//! which the player's hardware turns: each follows the other, and nothing jumps when another autopilot is chosen.
use do328_core::guidance::limits::turn;
use do328_core::guidance::{Guidance, Inputs, vertical};

use super::servo::SELECTED;
use crate::vars::{Given, Own, Vars};

/// Seconds after an order of ours in which the simulator's selector may still show an older one.
const SETTLES: f64 = 0.5;
/// What counts as turned.
const MOVED: f64 = 0.5;

/// One selector of the simulator's.
struct Knob {
    given: Option<Given>,
    event: &'static str,
    /// The slot of the simulator's selector, for one that has several.
    slot: Option<i32>,
    /// What both stood at when they were last looked at, and the seconds since our last order.
    ours: f64,
    theirs: f64,
    since: f64,
}

impl Knob {
    fn new(vars: &mut impl Vars, name: &str, unit: &str, event: &'static str, slot: Option<i32>) -> Self {
        let given = vars.given(name, unit, slot.map(i32::unsigned_abs));
        Knob { given, event, slot, ours: 0.0, theirs: 0.0, since: SETTLES }
    }

    fn read(&self, vars: &impl Vars) -> f64 {
        self.given.map_or(self.ours, |given| vars.given_value(given))
    }

    /// Takes the simulator's value over.
    fn take(&mut self, vars: &mut impl Vars, owns: &[Own]) {
        self.ours = self.read(vars);
        self.theirs = self.ours;
        owns.iter().for_each(|&own| vars.set_own(own, self.ours));
    }

    /// The one that was turned moves the other.
    fn step(&mut self, vars: &mut impl Vars, own: Own, seconds: f64) {
        let (ours, theirs) = (vars.own_value(own), self.read(vars));
        self.since += seconds;
        if (ours - self.ours).abs() > 0.01 {
            let value = ours.round() as i32;
            match self.slot {
                Some(slot) => vars.event(self.event, &[value, slot]),
                None => vars.event(self.event, &[value]),
            }
            (self.ours, self.since) = (ours, 0.0);
        } else if self.since >= SETTLES && (theirs - self.theirs).abs() > MOVED {
            vars.set_own(own, theirs);
            self.ours = theirs;
        }
        self.theirs = theirs;
    }
}

/// The three.
pub struct Knobs {
    heading: Knob,
    altitude: Knob,
    speed: Knob,
    bugs: [Own; 2],
    selected: Own,
    asked: Own,
    /// Knots by which the IAS knob was turned since the start.
    pub turned: f64,
    last: f64,
}

impl Knobs {
    /// Finds them.
    pub fn new(vars: &mut impl Vars) -> Self {
        Knobs {
            heading: Knob::new(vars, "AUTOPILOT HEADING LOCK DIR", "degrees", "HEADING_BUG_SET", None),
            altitude: Knob::new(vars, "AUTOPILOT ALTITUDE LOCK VAR", "feet", "AP_ALT_VAR_SET_ENGLISH", Some(SELECTED)),
            speed: Knob::new(vars, "AUTOPILOT AIRSPEED HOLD VAR", "knots", "AP_SPD_VAR_SET", None),
            bugs: ["DO328_HDG_BUG_L", "DO328_HDG_BUG_R"].map(|name| vars.own(name)),
            selected: vars.own("DO328_ALT_SELECT"),
            asked: vars.own("DO328_IAS_SELECT"),
            turned: 0.0,
            last: 0.0,
        }
    }

    /// The guidance begins with what the simulator's autopilot had.
    pub fn take(&mut self, vars: &mut impl Vars) {
        self.heading.take(vars, &self.bugs);
        self.altitude.take(vars, &[self.selected]);
        self.speed.take(vars, &[self.asked]);
        (self.turned, self.last) = (0.0, vars.own_value(self.asked));
    }

    /// Looks who turned what. The simulator has one heading bug, that of the coupled side.
    pub fn step(&mut self, vars: &mut impl Vars, side: usize, seconds: f64) {
        // 0 and 360 are the same heading
        if turn(vars.own_value(self.bugs[side]), self.heading.ours).abs() < 0.01 {
            self.heading.ours = vars.own_value(self.bugs[side]);
        }
        self.heading.step(vars, self.bugs[side], seconds);
        self.altitude.step(vars, self.selected, seconds);
        self.speed.step(vars, self.asked, seconds);
        let asked = vars.own_value(self.asked);
        self.turned += asked - std::mem::replace(&mut self.last, asked);
    }

    /// FLCH begins with the speed of the moment, and TCS moves it: the speed bug goes along.
    pub fn follow(&mut self, vars: &mut impl Vars, now: &Guidance, inputs: &Inputs) {
        if now.modes.vertical.mode == vertical::Mode::LevelChange || inputs.tcs.contains(&true) {
            let speed = now.modes.vertical.airspeed.round();
            if (speed - self.last).abs() > MOVED {
                vars.set_own(self.asked, speed);
                self.last = speed;
            }
        }
    }
}
