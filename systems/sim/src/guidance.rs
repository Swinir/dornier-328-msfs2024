//! The flight guidance between the core and the simulator: `core/src/guidance.rs`. It reads the panel, the radios and how
//! the aircraft flies, and tells the screens and lamps what it does. What moves the surfaces is behind `servo.rs`.
//!
//! This one alone flies. It takes the simulator's autopilot over in its first step, which takes it off, and says so in
//! `L:DO328_FGC_RUNS`: until then screens, lamps and buttons go by the simulator's.
use do328_core::clock::STEP;
use do328_core::faults::Faults;
use do328_core::guidance::{Button, Guidance};
use do328_core::power::Power;

use crate::vars::{Given, Own, Vars};

mod knobs;
mod reads;
mod results;
mod servo;
use knobs::Knobs;
use reads::Reads;
use results::Results;
use servo::{Heard, Servo};

/// The guidance with its variables.
pub struct Link {
    now: Guidance,
    runs: Own,
    /// It has taken the simulator's autopilot over.
    flies: bool,
    reads: Reads,
    knobs: Knobs,
    results: Results,
    servo: Servo,
    gps: Option<Given>,
    /// The captain's PFD was to go over to the radio in the step before.
    took: bool,
}

impl Link {
    /// Finds and makes them.
    pub fn new(vars: &mut impl Vars) -> Self {
        Link {
            now: Guidance::default(),
            runs: vars.own("DO328_FGC_RUNS"),
            flies: false,
            reads: Reads::new(vars),
            knobs: Knobs::new(vars),
            results: Results::new(vars),
            servo: Servo::new(vars),
            gps: vars.given("GPS DRIVES NAV1", "bool", None),
            took: false,
        }
    }

    /// What the warnings would take away: see [`Reads::hear`].
    pub fn hear(&mut self, vars: &impl Vars) {
        self.reads.hear(vars);
    }

    /// The steps that are due, after the warnings, whose stick shaker it minds.
    pub fn steps(&mut self, vars: &mut impl Vars, due: u32, power: Power, faults: Faults) {
        self.reads.rest(vars);
        let seconds = f64::from(due) * STEP;
        if !std::mem::replace(&mut self.flies, true) {
            self.begin(vars);
        }
        self.listen(vars, seconds);
        let side = usize::from(self.now.modes.right);
        self.knobs.step(vars, side, seconds);
        let inputs = self.reads.inputs(vars, self.knobs.turned, side, power, faults);
        for _ in 0..due {
            self.now.step(&inputs, power, faults, STEP);
        }
        self.knobs.follow(vars, &self.now, &inputs);
        self.servo.fly(vars, self.now.orders(&inputs), self.now.engage.yaw_damper, seconds);
        self.results.send(vars, &self.now, &inputs, power, seconds);
        self.take_over(vars);
        self.hold(vars);
    }

    /// The captain's source is the simulator's own switch, so the module turns it; the screens turn the first officer's.
    fn take_over(&mut self, vars: &mut impl Vars) {
        let left = self.now.modes.takes_over() && !self.now.modes.right;
        if left && !self.took && self.gps.is_some_and(|gps| vars.given_value(gps) > 0.5) {
            vars.event("TOGGLE_GPS_DRIVES_NAV1", &[]);
        }
        self.took = left;
    }

    /// For each picture: the simulator writes over the bank that it was given.
    pub fn hold(&mut self, vars: &mut impl Vars) {
        if self.flies {
            self.servo.hold(vars);
        }
    }

    /// From now on it flies, beginning with everything off.
    fn begin(&mut self, vars: &mut impl Vars) {
        self.servo.take(vars);
        self.knobs.take(vars);
        vars.set_own(self.runs, 1.0);
    }

    /// The player's own keys and buttons move the simulator's autopilot: that counts as a press of the cockpit's.
    fn listen(&mut self, vars: &mut impl Vars, seconds: f64) {
        let Heard { autopilot, yaw_damper } = self.servo.listen(vars, seconds);
        let engage = &self.now.engage;
        match autopilot {
            Some(true) if !engage.on => self.reads.press(Button::Autopilot),
            Some(false) if engage.on => self.reads.press(Button::Disconnect),
            _ => {}
        }
        if yaw_damper.is_some_and(|on| on != engage.yaw_damper) {
            self.reads.press(Button::YawDamper);
        }
    }
}

#[cfg(test)]
mod tests;
