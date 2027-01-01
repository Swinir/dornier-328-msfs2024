//! What the simulator's engines are told: key events, and variables of theirs that we may take over.
use do328_core::engines::{Orders, levers::CUT_OFF};

use crate::vars::{Given, Vars};

/// The simulator's key events, for the left engine and the right one.
const STARTER_SET: [&str; 2] = ["STARTER1_SET", "STARTER2_SET"];
const STARTER_HELD: [&str; 2] = ["SET_STARTER1_HELD", "SET_STARTER2_HELD"];
const IGNITION_SET: [&str; 2] = ["TURBINE_IGNITION_SWITCH_SET1", "TURBINE_IGNITION_SWITCH_SET2"];
const FEATHER_TOGGLE: [&str; 2] = ["TOGGLE_FEATHER_SWITCH_1", "TOGGLE_FEATHER_SWITCH_2"];
/// Turns the holding of both propellers at one speed over.
pub const SYNC_TOGGLE: &str = "TOGGLE_PROP_SYNC";
/// Percent NH above which an engine did not just light up.
pub const RUNS: f64 = 40.0;
/// Steps to wait for the simulator to do what it was told, before it is told again.
pub const PATIENCE: u32 = 20;
/// Condition levers in the simulator: cut off, low and high idle. Ours is above the middle from this percent on.
const HIGH: f64 = 58.0;

/// What one engine of the simulator does now.
#[derive(Debug, Default, Clone, Copy)]
pub struct Seen {
    /// Its starter turns it.
    pub starter: bool,
    /// Its ignition is on.
    pub ignition: bool,
    /// Its condition lever: 0 cut off, 1 low idle, 2 high idle.
    pub condition: usize,
    /// Its feather switch is on.
    pub feather: bool,
}

/// A value that we may take over from the simulator: whether we have, and its number.
pub struct Taken {
    active: Option<Given>,
    value: Option<Given>,
}

impl Taken {
    /// Finds both.
    pub fn new(vars: &mut impl Vars, names: [&str; 2], unit: &str, index: u32) -> Self {
        let value = vars.given(names[1], unit, Some(index));
        Taken { active: vars.given(names[0], "bool", Some(index)), value }
    }

    /// Takes it over with this value, or gives it back.
    pub fn send(&self, vars: &mut impl Vars, wanted: Option<f64>) {
        let (Some(active), Some(value)) = (self.active, self.value) else { return };
        let taken = vars.given_value(active) > 0.5;
        if let Some(wanted) = wanted {
            if !taken {
                vars.set_given(active, 1.0);
            }
            vars.set_given(value, wanted);
        } else if taken {
            vars.set_given(active, 0.0);
        }
    }
}

/// The orders to one engine.
#[derive(Debug, Default)]
pub struct Tell {
    i: usize,
    ordered: Option<usize>,
    sent: Option<usize>,
    waits: [u32; 3],
}

impl Tell {
    /// For the left engine, 0, or the right one, 1.
    pub fn new(i: usize) -> Self {
        Tell { i, ..Default::default() }
    }

    /// Whether this place of the condition lever is one that we wanted.
    pub fn ours(&self, condition: usize) -> bool {
        self.ordered == Some(condition) || self.sent == Some(condition)
    }

    /// Whether we want this engine to have fuel.
    pub fn feeds(&self) -> bool {
        self.ordered.is_some_and(|level| level > 0)
    }

    /// Sends what differs. `lever`: percent of our condition lever; `place`: the simulator's lever. That one is
    /// written, for in the simulator its key events, `CONDITION_LEVER_1_SET` and the like, were seen to do nothing.
    pub fn send(
        &mut self,
        vars: &mut impl Vars,
        (seen, place): (Seen, Option<Given>),
        orders: Orders,
        lever: f64,
        steps: u32,
    ) {
        let (i, waits) = (self.i, &mut self.waits);
        waits.iter_mut().for_each(|wait| *wait = wait.saturating_sub(steps));
        let level = match orders.fuel {
            false => 0,
            // a flight that begins in the air, before the cockpit has put the lever to where it belongs
            true if lever < CUT_OFF => seen.condition.max(1),
            true if lever < HIGH => 1,
            true => 2,
        };
        self.ordered = Some(level);
        // the starter is only ever stopped: the button starts it
        if seen.starter && !orders.starter && waits[0] == 0 {
            vars.event(STARTER_SET[i], &[0]);
            vars.event(STARTER_HELD[i], &[0]);
            waits[0] = PATIENCE;
        }
        if seen.ignition != orders.ignition && waits[1] == 0 {
            vars.event(IGNITION_SET[i], &[i32::from(orders.ignition)]);
            waits[1] = PATIENCE;
        }
        if let Some(place) = place
            && seen.condition != level
        {
            vars.set_given(place, level as f64);
            self.sent = Some(level);
        }
        if seen.feather != orders.feather && waits[2] == 0 {
            vars.event(FEATHER_TOGGLE[i], &[]);
            waits[2] = PATIENCE;
        }
    }
}
