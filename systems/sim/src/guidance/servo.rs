//! The muscles of the guidance. Until it has servos of its own (issue 16, task 13) the simulator's autopilot flies the
//! pitch and the bank that it is given, in plain pitch hold and bank hold. Nothing outside this file knows that.
//!
//! How to give it the pitch is not settled before somebody has flown it, so the tablet can change it: as a variable, the
//! way of Microsoft's own avionics, though the SDK's page does not call `AUTOPILOT PITCH HOLD REF` settable; or by the
//! event that this page names. The bank is a variable that the simulator writes over, so it goes out in every picture.
use do328_core::guidance::{Attitude, limits};

use crate::vars::{Given, Own, Vars};

/// Seconds that the simulator gets to do what it was told.
const PATIENCE: f64 = 2.0;
/// Seconds after the autopilot was switched in which the simulator may switch the yaw damper with it. Estimate.
const TOGETHER: f64 = 1.0;
/// Seconds between two tries to change a mode of the simulator's.
const AGAIN: f64 = 0.5;
/// The value of `AP_PITCH_REF_SET` for all of `max_pitch` in `systems.cfg`, which is [`limits::PITCH`].
const WHOLE: f64 = 16384.0;
/// What `AP_MAX_BANK_SET` takes for the entries of `max_bank` in `systems.cfg`, as seen in the simulator on 2027-01-01,
/// whatever the SDK's page says: 0 gives 35 degrees, 1 gives 27, 2 gives 17. The simulator's own autopilot gets the 27
/// of HDG, ours all that it may ask for.
const BANKS: [i32; 2] = [1, 0];
/// The altitude slot that the simulator's autopilot tracks while it is our servo, and the one that it tracks by itself,
/// which the cockpit's knob keeps. It catches the altitude of the slot that it tracks and holds it against every order
/// (seen there too), so that of ours stands far from the aircraft.
const PARKED: i32 = 2;
pub const SELECTED: i32 = 1;
/// Feet: where it stands, above an aircraft that is low and below one that is high. The first is `max_altitude_ref`.
const FAR: [f64; 2] = [31_000.0, 0.0];
/// Feet above which it stands below.
const HIGH: f64 = 15_000.0;
/// The simulator's modes that would fly something else, with the events that end them.
const OTHERS: [(&str, &str); 8] = [
    ("AUTOPILOT WING LEVELER", "AP_WING_LEVELER_OFF"),
    ("AUTOPILOT HEADING LOCK", "AP_HDG_HOLD_OFF"),
    ("AUTOPILOT NAV1 LOCK", "AP_NAV1_HOLD_OFF"),
    ("AUTOPILOT APPROACH HOLD", "AP_APR_HOLD_OFF"),
    ("AUTOPILOT BACKCOURSE HOLD", "AP_BC_HOLD_OFF"),
    ("AUTOPILOT ALTITUDE LOCK", "AP_ALT_HOLD_OFF"),
    ("AUTOPILOT VERTICAL HOLD", "AP_VS_OFF"),
    ("AUTOPILOT FLIGHT LEVEL CHANGE", "FLIGHT_LEVEL_CHANGE_OFF"),
];

/// A switch of the simulator's that the player can move too.
struct Switch {
    given: Option<Given>,
    /// The event and its value for off and for on.
    orders: [(&'static str, i32); 2],
    was: bool,
    asked: Option<bool>,
    waited: f64,
}

impl Switch {
    fn new(vars: &mut impl Vars, name: &str, orders: [(&'static str, i32); 2]) -> Self {
        Switch { given: vars.given(name, "bool", None), orders, was: false, asked: None, waited: 0.0 }
    }

    fn on(&self, vars: &impl Vars) -> bool {
        self.given.is_some_and(|given| vars.given_value(given) > 0.5)
    }

    /// Where somebody else has just put it. One that does not come on was put off by somebody else.
    fn listen(&mut self, vars: &impl Vars, seconds: f64) -> Option<bool> {
        self.waited += seconds;
        let on = self.on(vars);
        if let Some(goal) = self.asked {
            if on != goal && self.waited < PATIENCE {
                return None;
            }
            (self.asked, self.was) = (None, on);
            return (goal && !on).then_some(false);
        }
        let changed = on != std::mem::replace(&mut self.was, on);
        changed.then_some(on)
    }

    /// Puts it there. True: it had to be told.
    fn put(&mut self, vars: &mut impl Vars, wanted: bool) -> bool {
        if self.asked.is_some() || wanted == self.was {
            return false;
        }
        let (event, value) = self.orders[usize::from(wanted)];
        vars.event(event, &[value]);
        (self.asked, self.waited) = (Some(wanted), 0.0);
        true
    }
}

/// What somebody else has switched, if anything, and where to.
pub struct Heard {
    pub autopilot: Option<bool>,
    pub yaw_damper: Option<bool>,
}

/// The servo.
pub struct Servo {
    autopilot: Switch,
    yaw_damper: Switch,
    /// The slot that is tracked, the altitude of the parked one, and that of the aircraft.
    altitudes: [Option<Given>; 3],
    /// 0: the pitch goes out as a variable; 1: as an event.
    way: Own,
    references: [Option<Given>; 2],
    holds: [Option<Given>; 2],
    others: [Option<Given>; OTHERS.len()],
    order: Option<Attitude>,
    sent: Option<i32>,
    tried: f64,
    /// Seconds since the autopilot was told to change.
    changed: f64,
}

impl Servo {
    /// Finds the variables.
    pub fn new(vars: &mut impl Vars) -> Self {
        Servo {
            autopilot: Switch::new(vars, "AUTOPILOT MASTER", [("AUTOPILOT_OFF", 1), ("AUTOPILOT_ON", 1)]),
            yaw_damper: Switch::new(vars, "AUTOPILOT YAW DAMPER", [("YAW_DAMPER_SET", 0), ("YAW_DAMPER_SET", 1)]),
            altitudes: [
                vars.given("AUTOPILOT ALTITUDE SLOT INDEX", "number", None),
                vars.given("AUTOPILOT ALTITUDE LOCK VAR", "feet", Some(PARKED.unsigned_abs())),
                vars.given("INDICATED ALTITUDE", "feet", Some(1)),
            ],
            way: vars.own("DO328_AP_BY_EVENT"),
            references: ["AUTOPILOT PITCH HOLD REF", "AUTOPILOT BANK HOLD REF"]
                .map(|name| vars.given(name, "degrees", None)),
            holds: ["AUTOPILOT PITCH HOLD", "AUTOPILOT BANK HOLD"].map(|name| vars.given(name, "bool", None)),
            others: OTHERS.map(|(name, _)| vars.given(name, "bool", None)),
            order: None,
            sent: None,
            tried: 0.0,
            changed: TOGETHER,
        }
    }

    /// The simulator's autopilot becomes our servo (`ours`), or flies by itself again. It goes off either way.
    pub fn change(&mut self, vars: &mut impl Vars, ours: bool) {
        for switch in [&mut self.autopilot, &mut self.yaw_damper] {
            (switch.was, switch.asked) = (switch.on(vars), None);
            switch.put(vars, false);
        }
        self.leave(vars);
        vars.event("AP_MAX_BANK_SET", &[BANKS[usize::from(ours)]]);
        if ours {
            self.park(vars);
        } else {
            vars.event("ALTITUDE_SLOT_INDEX_SET", &[SELECTED]);
        }
        (self.order, self.sent, self.tried, self.changed) = (None, None, 0.0, 0.0);
    }

    /// What the player's keys did to the simulator's autopilot. To be asked once before each [`Servo::fly`].
    pub fn listen(&mut self, vars: &mut impl Vars, seconds: f64) -> Heard {
        self.changed += seconds;
        let autopilot = self.autopilot.listen(vars, seconds);
        if autopilot.is_some() {
            self.changed = 0.0;
        }
        let yaw_damper = self.yaw_damper.listen(vars, seconds).filter(|_| self.changed > TOGETHER);
        Heard { autopilot, yaw_damper }
    }

    /// Fly this pitch and bank; None: let go. The references go out before the autopilot comes on, or it would first fly
    /// to those of the last time.
    pub fn fly(&mut self, vars: &mut impl Vars, order: Option<Attitude>, yaw_damper: bool, seconds: f64) {
        self.order = order;
        self.sent = self.sent.filter(|_| order.is_some());
        self.hold(vars);
        if self.autopilot.put(vars, order.is_some()) {
            (self.changed, self.tried) = (0.0, AGAIN);
        }
        self.yaw_damper.put(vars, yaw_damper);
        self.tried += seconds;
        if self.tried >= AGAIN {
            // a key of the player's writes every slot
            self.park(vars);
        }
        if order.is_some() && self.autopilot.was && self.tried >= AGAIN {
            self.tried = 0.0;
            self.leave(vars);
            for (hold, event) in self.holds.into_iter().zip([None, Some("AP_BANK_HOLD_ON")]) {
                let Some(hold) = hold.filter(|&hold| vars.given_value(hold) < 0.5) else { continue };
                vars.set_given(hold, 1.0);
                if let Some(event) = event {
                    vars.event(event, &[]);
                }
            }
        }
    }

    /// Has the simulator track a slot whose altitude it will not meet.
    fn park(&self, vars: &mut impl Vars) {
        let [slot, parked, altitude] = self.altitudes.map(|given| given.map(|given| vars.given_value(given)));
        if slot.is_some_and(|slot| (slot - f64::from(PARKED)).abs() > 0.5) {
            vars.event("ALTITUDE_SLOT_INDEX_SET", &[PARKED]);
        }
        let far = FAR[usize::from(altitude.is_some_and(|altitude| altitude > HIGH))];
        if parked.is_some_and(|parked| (parked - far).abs() > 1.0) {
            vars.event("AP_ALT_VAR_SET_ENGLISH", &[far as i32, PARKED]);
        }
    }

    /// Ends the simulator's own modes.
    fn leave(&self, vars: &mut impl Vars) {
        for (given, (_, event)) in self.others.into_iter().zip(OTHERS) {
            if given.is_some_and(|given| vars.given_value(given) > 0.5) {
                vars.event(event, &[]);
            }
        }
    }

    /// For each picture. The simulator has nose down and left bank positive.
    pub fn hold(&mut self, vars: &mut impl Vars) {
        let Some(Attitude { pitch, bank }) = self.order else { return };
        let [pitch_reference, bank_reference] = self.references;
        if vars.own_value(self.way) > 0.5 {
            let share = (-pitch / limits::PITCH * WHOLE).round() as i32;
            if self.sent != Some(share) {
                vars.event("AP_PITCH_REF_SET", &[share]);
                self.sent = Some(share);
            }
        } else if let Some(reference) = pitch_reference {
            vars.set_given(reference, -pitch);
        }
        if let Some(reference) = bank_reference {
            vars.set_given(reference, -bank);
        }
    }
}
