//! One propeller: the oil that moves its blades, the feather solenoid, the feathering pump, the overspeed governor and
//! the guard against low pitch in flight. The simulator's own governor holds the speed; here is where the blades must
//! do something else.
//!
//! Sources: AOM volume 2, PDF pages 985 to 998; P&WC training manual, pages 150 to 158.
use super::levers;
use super::parts::{One, towards};

/// Pounds per square inch of the pump on the gearbox, reached at this many percent NP (the second is an estimate).
const PUMP: (f64, f64) = (1000.0, 45.0);
/// Those of the feathering pump, which has oil of its own, and the seconds it runs.
const AUXILIARY: f64 = 800.0;
const RUNS: f64 = 20.0;
/// Below this pressure the message PROP OIL PRSS comes, above this speed of the propeller: AOM volume 2, PDF pages 657
/// and 87, which holds it back under 64 % NP.
const LOW: (f64, f64) = (720.0, 64.0);
/// Below this one the blades stay where they are: the pitch lock. Estimate.
const MOVES: f64 = 200.0;
/// Psi of engine oil that the pump on the gearbox needs. Estimate.
const DRAWS: f64 = 15.0;
/// Percent NP that the overspeed governor holds, and in its test.
const GOVERNOR: f64 = 104.0;
const GOVERNOR_TEST: f64 = 75.0;
/// Percent NP to which it brings a propeller that was too fast, and where the simulator's own governor gets the blades
/// back: that one has no say while the blades are held, and would leave them at the 104 % for good. Estimates.
const CALM: (f64, f64) = (100.0, 101.0);
/// Degrees of flight idle, and of feather.
const FLIGHT_IDLE: f64 = 15.5;
const FEATHERED: f64 = 77.0;
/// Degrees a second that the overspeed governor turns the blades for each percent too fast, and at the most. Estimates.
const TURNS: (f64, f64) = (2.0, 10.0);

/// Degrees a second to feather. Estimate, as `feathering_prop_pitch_rate` of `engines.cfg`.
const FEATHERS: f64 = 20.0;
/// Without a governor the blades run this many degrees finer, so many a second, until the pitch lock stops them. Estimates:
/// in cruise it makes the propeller about half as fast again, more than the 110 % NP of the handbook's drill.
const RUNS_FINE: (f64, f64) = (10.0, 4.0);
/// Without the flight idle stop the blades slip to this many degrees, once they are finer than the second figure, as they
/// are at low power and low speed only. Estimates.
const SLIPS: (f64, f64) = (11.0, 22.0);

/// One propeller.
#[derive(Debug, Clone)]
pub struct Propeller {
    /// Its blades stand, or go, in the wind.
    pub feathered: bool,
    /// Pounds per square inch at the control unit.
    pub pressure: f64,
    /// The message PROP OIL PRSS.
    pub low: bool,
    /// The feathering pump runs.
    pub pumping: bool,
    /// The solenoid feathers it.
    pub solenoid: bool,
    /// Degrees at which the blades are to be, when not where the simulator's governor wants them.
    pub blade: Option<f64>,
    pumps: f64,
    asked: bool,
    guarding: bool,
    floor: Option<f64>,
    /// Where the pitch lock will stop blades that nothing governs.
    lock: Option<f64>,
}

impl Default for Propeller {
    /// Standing: feathered, as it was left.
    fn default() -> Self {
        Propeller {
            feathered: true,
            pressure: 0.0,
            low: false,
            pumping: false,
            solenoid: false,
            blade: None,
            pumps: 0.0,
            asked: false,
            guarding: false,
            floor: None,
            lock: None,
        }
    }
}

/// What the rest of the aircraft tells a propeller.
#[derive(Debug, Default, Clone, Copy)]
pub struct Around {
    /// The autofeather has chosen it.
    pub automatic: bool,
    /// The other one's solenoid is on, which bars this one's.
    pub barred: bool,
    /// The solenoid and the feathering pump have power.
    pub powered: bool,
    /// The test of the overspeed governor has power.
    pub tests: bool,
    /// The blades do not go into the wind.
    pub stuck: bool,
    /// The condition lever does not feather it.
    pub lever_dead: bool,
    /// It feathers though nobody asks for it.
    pub by_itself: bool,
    /// The pump on the gearbox gives no oil.
    pub dry: bool,
    /// Neither governor has a say.
    pub loose: bool,
    /// The flight idle stop does not hold.
    pub unstopped: bool,
    /// Psi of the engine's oil.
    pub oil: f64,
    /// The aircraft stands on its wheels.
    pub on_ground: bool,
}

impl Propeller {
    /// One that has long been running, or was feathered by its crew.
    pub fn running(feathered: bool) -> Self {
        Propeller { feathered, pressure: PUMP.0, ..Default::default() }
    }

    /// Whether a feather order has taken the propeller's speed out of the fuel control's hands.
    pub fn cancels(&self, one: &One) -> bool {
        self.feathered || self.solenoid || one.condition < levers::FEATHER
    }

    /// One step.
    pub fn step(&mut self, one: &One, around: Around, seconds: f64) {
        let lever = one.condition < levers::FEATHER && !around.lever_dead;
        let pressed = one.feather || around.automatic || one.fire;
        let ask = pressed || one.pump_test;
        if ask && !self.asked {
            self.pumps = RUNS;
        }
        self.asked = ask;
        self.pumping = around.powered && self.pumps > 0.0;
        self.pumps = (self.pumps - seconds).max(0.0);
        self.solenoid = around.powered && !around.barred && (pressed || lever);

        let own = if around.oil > DRAWS && !around.dry { PUMP.0 * (one.np / PUMP.1).clamp(0.0, 1.0) } else { 0.0 };
        let goal = if self.pumping { own.max(AUXILIARY) } else { own };
        self.pressure = towards(self.pressure, goal, 0.5, seconds);
        self.low = self.pressure < LOW.0 && one.np >= LOW.1;

        let moves = self.pressure > MOVES;
        let wants = self.solenoid || lever || around.by_itself;
        if moves && (!wants || !around.stuck) {
            self.feathered = wants;
        }
        self.blade = self.held(one, around, moves, seconds);
    }

    /// The angle that something else than the governor holds.
    fn held(&mut self, one: &One, around: Around, moves: bool, seconds: f64) -> Option<f64> {
        if self.feathered || !moves {
            self.floor = None;
        }
        if self.feathered || !around.loose {
            self.lock = None;
        }
        if self.feathered {
            // the simulator's feather switch alone left them near 8 degrees on the ground, where its lever has a say
            return Some((self.blade.unwrap_or(one.blade) + FEATHERS * seconds).min(FEATHERED));
        }
        if !moves {
            return (one.np > 20.0).then(|| self.blade.unwrap_or(one.blade));
        }
        if around.loose && one.np > 20.0 {
            let lock = *self.lock.get_or_insert((one.blade - RUNS_FINE.0).max(FLIGHT_IDLE).min(one.blade));
            return Some((self.blade.unwrap_or(one.blade) - RUNS_FINE.1 * seconds).max(lock));
        }
        let testing = one.governor_test && around.tests;
        if !testing && one.np < CALM.1 {
            self.floor = None;
        }
        let limit = match self.floor {
            _ if testing => GOVERNOR_TEST,
            Some(_) => CALM.0,
            None => GOVERNOR,
        };
        if one.np > limit || self.floor.is_some() {
            // it only ever makes the blades coarser than they were
            let floor = *self.floor.get_or_insert(one.blade);
            let turn = ((one.np - limit) * TURNS.0).clamp(-TURNS.1, TURNS.1);
            let angle = (self.blade.unwrap_or(one.blade) + turn * seconds).clamp(floor, FEATHERED.max(floor));
            if angle > floor || one.np > limit {
                self.guarding = false;
                return Some(angle);
            }
            self.floor = None;
        }
        let slips = around.unstopped && !around.on_ground && one.np > 20.0 && one.blade < SLIPS.1;
        if slips {
            // the overspeed governor above brings them back each time, so speed and torque swing
            self.guarding = false;
            return Some((self.blade.unwrap_or(one.blade) - RUNS_FINE.1 * seconds).max(SLIPS.0.min(one.blade)));
        }
        // the solenoid drives the blades out of the ground range while the lever is above flight idle
        let flies = !around.on_ground && one.power > levers::BETA && one.np > 20.0;
        let edge = if self.guarding { FLIGHT_IDLE } else { FLIGHT_IDLE - 2.0 };
        self.guarding = around.powered && (flies || one.idle_test) && one.blade < edge;
        self.guarding.then_some(FLIGHT_IDLE + 0.5)
    }
}
