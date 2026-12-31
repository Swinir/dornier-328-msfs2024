//! The fuel control: the electronic one (EEC, on the panel ECU), and the hydro-mechanical one (HMU) that is left when
//! the first is off. The simulator's own schedule, a straight line from idle to full power, is the electronic one's;
//! here is where it must be left, as a speed of the gas generator (NH) to go to.
//!
//! Sources: training manual, chapter 73, pages 9 to 18; P&WC training manual, pages 170 to 196; AOM volume 2, PDF
//! pages 992 to 994 (speed of the propeller held by fuel), 1013 and 1014.
use super::levers;
use super::parts::{One, along, towards};

/// Percent NH at ground idle and at full power, as `low_idle_n1` and `high_n1` of `engines.cfg`.
pub const IDLE: f64 = 75.0;
/// See [`IDLE`].
pub const FULL: f64 = 100.0;
/// The simulator takes a lever in reverse for this much more: its documentation, "Effective Throttle".
const REVERSE: f64 = 1.5;
/// Percent NH from which the electronic control works.
const AWAKE: f64 = 25.0;
/// Percent NH at which it switches itself off, and in its test.
const OVERSPEED: f64 = 103.0;
const OVERSPEED_TEST: f64 = 60.0;
/// How much of NH each position of the trim switch gives. Estimate: what the manuals say is that there are eight.
const TRIM: f64 = 0.25;
/// Percent NH missing at full power on the hydro-mechanical schedule, which is the lower one. Estimate.
const LOWER: f64 = 4.0;
/// Percent NH a second that the engine gains at the most on that schedule. The handbook says only that it is slower than
/// with the electronic control, PDF page 33: estimate.
const SLOWLY: f64 = 3.0;
/// Percent NP above which the electronic control takes fuel away to hold 105 at the most: NH for each percent.
const FAST: (f64, f64) = (100.0, 3.0);
/// Percent NP from which the second stage of the overspeed governor takes fuel away too, whether the electronic control
/// works or not: P&WC training manual, pages 154 and 156, whose figure is that of the family's propellers of 1,200 rpm.
/// That this aircraft has the part: AOM volume 2, PDF page 987.
const SECOND: f64 = 109.0;
/// Percent NP below which it does not hold the propeller's speed. Estimate, under the 27 of a feathered propeller at idle:
/// in the simulator one that had just left feather stayed at 33.
const TURNS: f64 = 20.0;
/// Percent NH that it may add or take to hold the propeller's speed, how much of the error in a second, and how much of it
/// at once. Estimates.
const HOLDS: f64 = 8.0;
const GAIN: (f64, f64) = (0.05, 0.2);
/// The most of both together. With 8 a propeller took a minute to its speed in the simulator, and the alternators as long.
const BOTH: f64 = 14.0;
/// A surge: it comes above this percent of the power lever, for the handbook ends it with flight idle, where the latch
/// holds the lever at 10.5 in the air (quick reference handbook, PDF page 36); each lasts so many seconds and costs this much NH. Estimates.
const SURGES: (f64, f64, f64) = (15.0, 0.9, 10.0);

/// The control of one engine.
#[derive(Debug, Default, Clone)]
pub struct Control {
    /// The electronic control works.
    pub on: bool,
    /// Its lamp, and the message ENG ECU FAIL: it is off, as it also is while the engine
    /// stands. AOM volume 1, PDF pages 129 and 143: the lamp goes out at 25 % NH in the start.
    pub fail: bool,
    /// Percent NH that the simulator's engine is to go to. None leaves it to its own schedule.
    pub nh: Option<f64>,
    /// Percent NH that a surge takes away now.
    pub dip: f64,
    phase: f64,
    latched: bool,
    frozen: Option<f64>,
    held: f64,
    risen: f64,
}

/// Percent NP that the electronic control holds with fuel while the lever has the blades: up to flight idle.
fn least_np(one: &One) -> f64 {
    let reverse = (one.power / levers::REVERSE).clamp(0.0, 1.0);
    66.0 + fast(one) * (8.0 + 21.0 * reverse)
}

/// How far the condition lever is from high taxi to MAX.
fn fast(one: &One) -> f64 {
    along(&[(levers::HIGH_TAXI, 0.0), (levers::MAX, 1.0)], one.condition)
}

impl Control {
    /// One step. `cancelled`: a feather order takes the propeller's speed out of its hands. `hung`: the engine does not
    /// get faster than this.
    #[expect(clippy::too_many_arguments, reason = "each comes from another part")]
    pub fn step(
        &mut self,
        one: &One,
        burning: bool,
        powered: bool,
        broken: bool,
        cancelled: bool,
        hung: Option<f64>,
        seconds: f64,
    ) {
        // the button and the breaker clear what it has latched
        self.latched = !one.manual && powered && (self.latched || self.on && one.nh >= self.limit(one));
        self.on = powered && !one.manual && !broken && !self.latched && one.nh > AWAKE;
        self.fail = !self.on;
        // a fault at take-off freezes the fuel as it is, until the power or the condition lever is moved back: training
        // manual, chapter 73, page 14. Every fault counts as one of the minor ones that this is for: estimate
        let set = levers::take_off(one.power) && levers::highest(one.condition);
        let freezes = broken && powered && !one.manual && set;
        self.frozen = if freezes { Some(self.frozen.unwrap_or(one.nh)) } else { None };

        let idles = one.power <= levers::BETA && one.condition >= levers::MIN && one.np > TURNS && one.nh > IDLE - 10.0;
        let error = if self.on && !cancelled && idles { least_np(one) - one.np } else { 0.0 };
        self.held =
            if error == 0.0 { towards(self.held, 0.0, 3.0, seconds) } else { self.held + error * GAIN.0 * seconds };
        // after a landing the propeller is first too fast, and soon too slow: at MAX, where it needs more than ground idle
        // in any case, the control does not go under that meanwhile
        let least = if error == 0.0 { -HOLDS / 2.0 } else { (fast(one) - 1.0) * HOLDS / 2.0 };
        self.held = self.held.clamp(least, HOLDS);
        let holds = (self.held + error * GAIN.1).clamp(least, BOTH);

        let lever = if one.power < 0.0 { -one.power * REVERSE } else { one.power };
        let schedule = IDLE + (FULL - IDLE) * lever / 100.0;
        let wanted = if let Some(frozen) = self.frozen {
            frozen
        } else if self.on {
            let fast = if one.np > FAST.0 { (one.np - FAST.0) * FAST.1 } else { 0.0 };
            schedule + one.trim * TRIM + holds - fast
        } else {
            // from where the engine is, and never held back when the lever goes down
            (schedule - LOWER * lever / 100.0).min(self.risen.max(one.nh) + SLOWLY * seconds)
        };
        self.risen = wanted;
        // that stage cannot put the engine out
        let wanted = wanted.min((wanted - (one.np - SECOND).max(0.0) * FAST.1).max(IDLE - HOLDS));
        let wanted = wanted.min(hung.unwrap_or(f64::INFINITY));
        self.nh = (burning && one.nh > AWAKE && (wanted - schedule).abs() > 0.05).then_some(wanted);
    }

    /// After the step, for an engine whose air breaks away in its compressor: it bangs, and its speed drops and comes back.
    pub fn surge(&mut self, one: &One, surges: bool, seconds: f64) {
        let (from, lasts, costs) = SURGES;
        let bangs = surges && one.power > from && one.nh > IDLE - HOLDS;
        self.phase = if bangs { (self.phase + seconds / lasts).fract() } else { 0.0 };
        self.dip = if bangs { costs * (1.0 - (2.0 * self.phase - 1.0).abs()) } else { 0.0 };
        if bangs {
            let schedule = IDLE + (FULL - IDLE) * one.power / 100.0;
            self.nh = Some(self.nh.unwrap_or(schedule) - self.dip);
        }
    }

    fn limit(&self, one: &One) -> f64 {
        if one.speed_test { OVERSPEED_TEST } else { OVERSPEED }
    }
}
