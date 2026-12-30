//! A probe for issue 16, task 1. It is not to be merged. It asks the simulator's own autopilot for a pitch and a bank
//! and measures how well it follows. The tablet's page "Probe" gives the orders and shows the results.
//!
//! In here nose up and right bank are positive. The simulator has both the other way round.
use crate::vars::{Given, Own, Vars};
use do328_core::guidance::limits;

mod names;
mod steer;
mod watch;
use names::*;
use watch::Watch;

/// The ways to steer. The first is how Microsoft's avionics library does it: both references and holds as variables.
const VARIABLES: u8 = 1;
/// The pitch by its event, as a share of `max_pitch` in `systems.cfg`; the holds are left to `systems.cfg`.
const EVENT: u8 = 2;
/// The references as variables, the holds by their events.
const HOLDS: u8 = 3;
/// As the first, with the simulator's "managed avionics".
const MANAGED: u8 = 4;

/// Why it ended.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum End {
    Not = 0,
    /// The simulator's autopilot did not come on.
    Refused = 1,
    /// Somebody else took it off.
    Others = 2,
    /// Beyond [`PITCH_MOST`] or [`BANK_MOST`].
    TooFar = 3,
    Ground = 4,
}

/// Seconds that the simulator gets to do what it was told.
const PATIENCE: f64 = 2.0;
/// Degrees at which the probe lets go. Estimates: a little more than an autopilot may ask for.
const PITCH_MOST: f64 = 25.0;
const BANK_MOST: f64 = 45.0;
/// The event's value for all of `max_pitch`, from the SDK's page.
const WHOLE: f64 = 16384.0;

/// The probe.
pub struct Probe {
    orders: [Own; 6],
    results: [Own; 15],
    given: [Option<Given>; 9],
    way: u8,
    end: End,
    /// Pitch and bank that the simulator is asked for now, on the way to the targets.
    asks: [f64; 2],
    watches: [Watch; 2],
    /// The autopilot as last seen, what we told it, and the seconds since.
    was_on: Option<bool>,
    told: Option<bool>,
    waited: f64,
    others: u32,
    trim: [f64; 2],
    sent: Option<i32>,
    pictures: (f64, u32, f64, f64),
}

impl Probe {
    /// Finds the variables.
    pub fn new(vars: &mut impl Vars) -> Self {
        Probe {
            orders: ORDERS.map(|name| vars.own(&format!("DO328_PROBE_{name}"))),
            results: RESULTS.map(|name| vars.own(&format!("DO328_PROBE_{name}"))),
            given: GIVEN.map(|(name, unit)| vars.given(name, unit, None)),
            way: 0,
            end: End::Not,
            asks: [0.0; 2],
            watches: Default::default(),
            was_on: None,
            told: None,
            waited: 0.0,
            others: 0,
            trim: [0.0; 2],
            sent: None,
            pictures: (0.0, 0, 0.0, 0.0),
        }
    }

    fn see(&self, vars: &impl Vars, one: usize) -> f64 {
        self.given[one].map_or(0.0, |given| vars.given_value(given))
    }

    fn set(&self, vars: &mut impl Vars, one: usize, value: f64) {
        if let Some(given) = self.given[one] {
            vars.set_given(given, value);
        }
    }

    /// To be called for each picture: the simulator writes over the references in the next one.
    pub fn picture(&mut self, vars: &mut impl Vars, seconds: f64) {
        let now = [-self.see(vars, PITCH_IS), -self.see(vars, BANK_IS)];
        let on = self.see(vars, MASTER) > 0.5;
        let switched = self.follow(on, seconds);
        let asked = vars.own_value(self.orders[WAY]) as u8;
        if self.way == 0 && asked != 0 {
            self.start(vars, asked, now, on);
        } else if self.way != 0 {
            let too_far = now[0].abs() > PITCH_MOST || now[1].abs() > BANK_MOST;
            if asked == 0 {
                self.stop(vars, End::Not, on);
            } else if switched && !on {
                self.stop(vars, End::Others, on);
            } else if self.told == Some(true) && self.waited > PATIENCE {
                self.stop(vars, End::Refused, on);
            } else if too_far {
                self.stop(vars, End::TooFar, on);
            } else {
                self.steer(vars, now, seconds);
            }
        }
        self.count(seconds);
        self.tell(vars);
    }

    /// Whether somebody else has just switched the autopilot: the cockpit, a key or a button of the player's.
    fn follow(&mut self, on: bool, seconds: f64) -> bool {
        self.waited += seconds;
        let changed = self.was_on.replace(on).is_some_and(|before| before != on);
        if self.told == Some(on) || (self.told == Some(false) && self.waited > PATIENCE) {
            self.told = None;
            return false;
        }
        self.others += u32::from(changed);
        changed
    }

    fn start(&mut self, vars: &mut impl Vars, way: u8, now: [f64; 2], on: bool) {
        if self.see(vars, GROUND) > 0.5 {
            return self.stop(vars, End::Ground, on);
        }
        (self.way, self.end, self.sent) = (way, End::Not, None);
        self.asks = now;
        for (i, limit) in [limits::PITCH, limits::BANK].into_iter().enumerate() {
            let target = now[i].clamp(-limit, limit);
            self.watches[i].ask(now[i], target);
            vars.set_own(self.orders[PITCH + i], target);
        }
        self.trim = [self.see(vars, TRIM_IS), 0.0];
        vars.set_own(self.orders[TRIM], 0.0);
        // before it comes on, or it would fly to its last references first
        self.steer(vars, now, 0.0);
        if !on {
            vars.event("AUTOPILOT_ON", &[]);
            (self.told, self.waited) = (Some(true), 0.0);
        }
        match way {
            HOLDS => {
                vars.event("AP_ATT_HOLD_ON", &[]);
                vars.event("AP_BANK_HOLD_ON", &[]);
            }
            MANAGED => vars.event("AP_AVIONICS_MANAGED_ON", &[]),
            _ => {}
        }
    }

    fn stop(&mut self, vars: &mut impl Vars, end: End, on: bool) {
        if self.way == MANAGED {
            vars.event("AP_AVIONICS_MANAGED_OFF", &[]);
        }
        if self.way != 0 && (on || self.told == Some(true)) {
            vars.event("AUTOPILOT_OFF", &[]);
            (self.told, self.waited) = (Some(false), 0.0);
        }
        (self.way, self.end) = (0, end);
        vars.set_own(self.orders[WAY], 0.0);
    }
}

#[cfg(test)]
mod tests;
