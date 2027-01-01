//! The engines' link: what `do328_core::engines` reads, what it tells the simulator's own engines, and the variables
//! for the screens and lit words.
//!
//! The simulator keeps the engines; we tell them only what differs from what they do, and wait a second for each order.
//! While we run, the condition levers, the feather buttons and the start selectors in `data/cockpit-controls.json` leave
//! the simulator's events to us; while we do not, they send them themselves, so the engines start without us too.
use do328_core::electrics::{self, Electrics};
use do328_core::engines::{Engines, Inputs, levers::CUT_OFF, start::Selector};
use do328_core::faults::Faults;

use crate::reads::SIDES;
use crate::vars::{Given, Own, Vars};

mod latch;
mod results;
mod tell;
use latch::Latch;
use results::results;
use tell::{PATIENCE, RUNS, SYNC_TOGGLE, Seen, Taken, Tell};

type Pair<T> = [T; 2];

/// Where our lever goes when somebody moves the simulator's: FUEL OFF, MIN, MAX.
const PLACES: [f64; 3] = [0.0, 39.5, 100.0];

/// Where a propeller turns with the levers at idle and MAX, percent NP, and the 100 percent of it: AOM volume 2, PDF page
/// 992, and the type certificate.
const TURNS: f64 = 74.0;
/// Percent NP from which a propeller's own speed drives its alternator: where `electrics` connects it.
const SPOOLED: f64 = 65.0;
/// Percent NP under which a propeller of a running engine is too slow for that. Estimate.
const SLOW: f64 = 60.0;

/// Variables of the simulator's that are read, in the order of [`Link::read`].
const GIVEN: [(&str, &str); 13] = [
    ("GENERAL ENG STARTER", "bool"),
    ("TURB ENG IGNITION SWITCH", "bool"),
    ("TURB ENG CONDITION LEVER POSITION", "enum"),
    ("PROP FEATHER SWITCH", "bool"),
    ("GENERAL ENG COMBUSTION", "bool"),
    ("GENERAL ENG THROTTLE LEVER POSITION", "percent"),
    ("TURB ENG N1", "percent"),
    ("PROP MAX RPM PERCENT", "percent"),
    ("TURB ENG MAX TORQUE PERCENT", "percent"),
    ("TURB ENG ITT", "celsius"),
    ("PROP BETA", "degrees"),
    ("PROP SYNC ACTIVE", "bool"),
    ("SIM ON GROUND", "bool"),
];
/// Ours, `L:DO328_<NAME>_LH`: levers and switches.
const OURS: [&str; 6] = ["FIRE", "ECU", "FEATHER", "FEATHER_TEST", "ENGINE_TRIM", "START_SELECTOR"];
/// The switches that are held to a side: 0 left, 1 off, 2 right.
const HELD: [&str; 4] = ["ENRICH_SOLENOID", "PROP_OVERSPEED_TEST", "TEST_NH_OVERSPEED", "TEST_AUX_PUMP"];

/// The link and the engines.
pub struct Link {
    now: Engines,
    inputs: Inputs,
    given: Pair<[Option<Given>; GIVEN.len()]>,
    ours: Pair<[Own; OURS.len()]>,
    held: [Own; HELD.len()],
    latch: Pair<Latch>,
    condition: Pair<Own>,
    idle_test: Pair<Own>,
    cold_cross: Own,
    autofeather: Own,
    speed: Pair<Taken>,
    blade: Pair<Taken>,
    seen: Pair<Seen>,
    tell: Pair<Tell>,
    rested: [bool; HELD.len()],
    begun: bool,
    burned: [bool; 2],
    spooling: Pair<bool>,
    synced: bool,
    sync_waits: u32,
    writes: Vec<Own>,
}

impl Link {
    /// Finds the variables.
    pub fn new(vars: &mut impl Vars) -> Self {
        let speed = ["TURB ENG COMMANDED N1 OVERRIDE ACTIVE", "TURB ENG COMMANDED N1"];
        let blade = ["PROP BETA FORCED ACTIVE", "PROP BETA FORCED POSITION"];
        let names = results(&Engines::default(), &Inputs::default());
        let mut side = |name: &str| SIDES.map(|side| vars.own(&format!("DO328_{name}_{side}")));
        let idle_test = side("TEST_FI");
        Link {
            now: Engines::default(),
            inputs: Inputs::default(),
            given: [1, 2]
                .map(|n| GIVEN.map(|(name, unit)| vars.given(name, unit, (name != "SIM ON GROUND").then_some(n)))),
            ours: SIDES.map(|side| OURS.map(|name| vars.own(&format!("DO328_{name}_{side}")))),
            latch: [1, 2].map(|n| Latch::new(vars.given(GIVEN[5].0, GIVEN[5].1, Some(n)))),
            held: HELD.map(|name| vars.own(&format!("DO328_{name}"))),
            condition: ["L", "R"].map(|side| vars.own(&format!("DO328_CONDITION_{side}"))),
            idle_test,
            cold_cross: vars.own("DO328_COLD_CROSS"),
            autofeather: vars.own("DO328_FEATHER_AUTO"),
            speed: [1, 2].map(|n| Taken::new(vars, speed, "percent", n)),
            blade: [1, 2].map(|n| Taken::new(vars, blade, "degrees", n)),
            seen: Default::default(),
            tell: [Tell::new(0), Tell::new(1)],
            rested: Default::default(),
            begun: false,
            burned: [false; 2],
            spooling: [false; 2],
            synced: false,
            sync_waits: 0,
            writes: names.iter().map(|(name, _)| vars.own(&format!("DO328_{name}"))).collect(),
        }
    }

    /// Finds the engines that the simulator has set running without us, and puts our levers to where they belong then.
    /// It loads an aircraft cold and starts a flight on the runway or in the air a moment later, with its own condition
    /// levers at cut off.
    pub fn take_over(&mut self, vars: &mut impl Vars) -> bool {
        let mut found = false;
        for i in 0..2 {
            let value = |n: usize| self.given[i][n].map_or(0.0, |given| vars.given_value(given));
            let (starter, burns, nh) = (value(0) > 0.5, value(4) > 0.5, value(6));
            let slow = value(3) < 0.5 && value(7) < SLOW;
            if burns && !self.burned[i] && !starter && nh > RUNS && !self.tell[i].feeds() {
                self.now.take_over(i);
                if vars.own_value(self.condition[i]) <= CUT_OFF {
                    vars.set_own(self.condition[i], PLACES[2]);
                }
                (found, self.spooling[i]) = (true, slow);
            }
            self.burned[i] = burns;
        }
        found
    }

    /// The propellers' speeds as the alternators are to see them. The simulator starts a flight's engines with the
    /// propellers near a standstill and takes no speed from us, and they need most of a minute to get theirs: until
    /// then an alternator sees ground idle, or all that hangs on it would be told as failed.
    pub fn spool(&mut self, vars: &impl Vars, propeller: &mut [f64; 2]) {
        for (i, speed) in propeller.iter_mut().enumerate() {
            let value = |n: usize| self.given[i][n].map_or(0.0, |given| vars.given_value(given));
            self.spooling[i] &= value(4) > 0.5 && value(3) < 0.5 && *speed < SPOOLED;
            if self.spooling[i] {
                *speed = TURNS;
            }
        }
    }

    /// Reads the levers and the simulator's engines. What the electrics have read already is taken from them;
    /// `gets` says whether each engine has fuel, and what part of its bleed is taken.
    pub fn read(&mut self, vars: &mut impl Vars, electric: &electrics::Inputs, gets: Pair<(bool, f64)>) {
        (self.inputs.on_ground, self.inputs.outside) = (electric.on_ground, electric.outside);
        self.inputs.cold_cross = vars.own_value(self.cold_cross) > 0.5;
        self.inputs.autofeather = vars.own_value(self.autofeather) > 0.5;
        let held = self.held.map(|own| vars.own_value(own).round());
        // before the cockpit has put them to OFF, 1, they stand at 0, which would be a test of the left engine
        self.rested.iter_mut().zip(held).for_each(|(rested, place)| *rested |= place == 1.0);
        for (i, gets) in gets.into_iter().enumerate() {
            let power = self.latch[i].hold(vars, electric.on_ground);
            let value = |n: usize| self.given[i][n].map_or(0.0, |given| vars.given_value(given));
            let on = |n: usize| value(n) > 0.5;
            let own = |n: usize| vars.own_value(self.ours[i][n]);
            let is_held = |n: usize| self.rested[n] && held[n] == if i == 0 { 0.0 } else { 2.0 };
            let condition = value(2).round().clamp(0.0, 2.0) as usize;
            let seen = Seen { starter: on(0), ignition: on(1), condition, feather: on(3) };
            let one = &mut self.inputs.each[i];
            one.start = seen.starter;
            // the left selector has START first, the right one last
            one.selector = match (own(5).round() as i64, i) {
                (0, 0) | (2, 1) => Selector::Start,
                (1, _) => Selector::Off,
                _ => Selector::Vent,
            };
            (one.fire, one.manual) = (own(0) > 0.5, own(1) > 0.5);
            (one.feather, one.feather_test, one.trim) = (own(2) > 0.5, own(3) > 0.5, own(4));
            (one.enrich, one.governor_test, one.speed_test, one.pump_test) =
                (is_held(0), is_held(1), is_held(2), is_held(3));
            one.idle_test = vars.own_value(self.idle_test[i]) > 1.5;
            (one.burns, one.power, one.nh, one.np) = (on(4), power, value(6), value(7));
            (one.torque, one.itt, one.blade, one.feathered) = (value(8), value(9), value(10), on(3));
            (one.feed, one.bleed) = gets;
            let moved = self.begun && condition != self.seen[i].condition && !self.tell[i].ours(condition);
            let lever = self.condition[i];
            if moved {
                // a key, a joystick or the simulator's own start: our lever follows
                vars.set_own(lever, PLACES[condition]);
            }
            one.condition = vars.own_value(lever);
            self.seen[i] = seen;
        }
        self.synced = self.given[1][11].is_some_and(|given| vars.given_value(given) > 0.5);
        self.begun = true;
    }

    /// One step. The electrics get to know what the starters do.
    pub fn step(&mut self, electric: &mut electrics::Inputs, power: &Electrics, faults: Faults, seconds: f64) {
        self.now.step(&self.inputs, power, &electric.pulled, faults, seconds);
        electric.start = self.now.orders().map(|orders| orders.starter);
        if self.now.crossing() {
            (electric.tie, electric.extra) = (true, [false; 2]);
        }
    }

    /// Tells the simulator what its engines must do otherwise, and ourselves the rest.
    pub fn send(&mut self, vars: &mut impl Vars, steps: u32) {
        for (i, orders) in self.now.orders().into_iter().enumerate() {
            self.tell[i].send(vars, (self.seen[i], self.given[i][2]), orders, self.inputs.each[i].condition, steps);
            self.speed[i].send(vars, orders.nh);
            self.blade[i].send(vars, orders.blade);
        }
        self.sync_waits = self.sync_waits.saturating_sub(steps);
        if self.synced != self.now.sync.holds && self.sync_waits == 0 {
            vars.event(SYNC_TOGGLE, &[]);
            self.sync_waits = PATIENCE;
        }
        for (&own, (_, value)) in self.writes.iter().zip(results(&self.now, &self.inputs)) {
            vars.set_own(own, value);
        }
    }
}

#[cfg(test)]
#[path = "engines/tests.rs"]
mod tests;
