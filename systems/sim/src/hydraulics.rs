//! The hydraulics' link to the simulator.
//!
//! The simulator moves its own gear and flaps by the levers, as fast as `flight_model.cfg` says, and it still does
//! when this module does not run. While the module runs it only corrects them: it sets a leg, a flap, the pedals' brakes,
//! the parking brake or the nose wheel's angle when the simulator's is another than the pressure allows. So nothing is
//! set while all is well.
use do328_core::clock::STEP;
use do328_core::electrics::{Electrics, breakers::Pulled};
use do328_core::faults::Faults;
use do328_core::hydraulics::{Hydraulics, Inputs, flaps, supply::Supply, weight::Weight};

use crate::vars::{Own, Vars};

mod reads;
mod results;
use reads::Reads;
use results::results;

/// How far the simulator's gear or flap may be from ours, as a share of its way, before it is set.
const APART: f64 = 0.003;
/// When the simulator's moves so far at once, another flight was loaded or the aircraft was set down: ours follows.
const JUMP: f64 = 0.5;
/// Degrees of the flaps that are 1 for the simulator.
const WHOLE: f64 = flaps::STOPS[3];
/// Radians that the nose wheel turns if the simulator does not say: `gear.nose_steering_tiller` of the data sheet.
const TILLER: f64 = 60.0;
/// A tiller that is turned less than this is let go.
const TOUCHED: f64 = 0.02;
/// Seconds that the gear lever stays free after DN LCK REL, for one mouse cannot hold the button and pull the lever.
const RELEASED: f64 = 10.0;
/// The same by the pedals alone: `gear.nose_steering_pedals`.
const PEDALS: f64 = 10.0;

/// The hydraulics with their variables.
pub struct Link {
    reads: Reads,
    results: Vec<Own>,
    now: Option<Hydraulics>,
    /// The simulator's gear and flaps as last seen or set.
    last: [f64; 5],
    /// They have not moved since the picture before.
    still: [bool; 5],
    /// It stood on the ground at the last step.
    stands: bool,
    /// Seconds since the last step.
    since: f64,
    /// Percent up of both ailerons when `controls.rs` knows it better than the simulator.
    pub ailerons: Option<[f64; 2]>,
    /// The module holds the brakes for the lever at MAX, or has let the simulator's parking brake go.
    pressing: bool,
    let_go: bool,
    /// The gear lever was at DN, and the seconds that its lock is still open after DN LCK REL.
    down: bool,
    open: f64,
}

impl Link {
    /// Finds the variables.
    pub fn new(vars: &mut impl Vars) -> Self {
        let reads = Reads::new(vars);
        let results = results(&Hydraulics::default()).into_iter().map(|(name, _)| vars.own(&format!("DO328_{name}")));
        let results = results.collect();
        Link {
            reads,
            results,
            now: None,
            last: [0.0; 5],
            still: [false; 5],
            stands: false,
            since: 0.0,
            ailerons: None,
            pressing: false,
            let_go: false,
            down: false,
            open: 0.0,
        }
    }

    /// Makes the steps, tells the results and corrects the simulator.
    pub fn steps(&mut self, vars: &mut impl Vars, due: u32, electrics: &Electrics, pulled: &Pulled, faults: Faults) {
        let mut inputs = self.reads.inputs(vars, self.pressing, f64::from(due) * STEP);
        inputs.ailerons = self.ailerons.unwrap_or(inputs.ailerons);
        let supply = Supply::of(electrics, pulled);
        inputs.lever_down |= self.lock(vars, &inputs, f64::from(due) * STEP);
        self.stands = inputs.on_ground;
        self.follow(vars);
        let mut now = self.now.take().unwrap_or_else(|| {
            // an aircraft on the ground stands on its gear, even if the simulator does not say so yet
            let at = self.last.map(|at| if inputs.on_ground { 1.0 } else { at });
            Hydraulics::found([at[0], at[1], at[2]], [self.last[3], self.last[4]].map(|at| at * WHOLE), &inputs)
        });
        (0..due).for_each(|_| now.step(&inputs, &supply, faults, STEP));
        for (&own, (_, value)) in self.results.iter().zip(results(&now)) {
            vars.set_own(own, value);
        }
        self.brakes(vars, &now, &inputs);
        self.steer(vars, &now, &inputs);
        self.now = Some(now);
        self.since = 0.0;
        self.hold(vars, 0.0);
    }

    /// How far out both roll spoilers are, percent.
    pub fn spoilers(&self) -> [f64; 2] {
        self.now.as_ref().map_or([0.0; 2], |now| now.spoilers.map(|at| at / flaps::SPOILER * 100.0))
    }

    /// The weight on the wheels, as the aircraft is told it.
    pub fn weight(&self) -> Weight {
        self.now.as_ref().map(|now| now.weight.clone()).unwrap_or_default()
    }

    /// Amperes that the standby pump's motor takes from the electrics.
    pub fn draws(&self) -> f64 {
        self.now.as_ref().map_or(0.0, |now| now.pumps.draws(now.line.psi()))
    }

    /// Puts the gear lever back to DN while it is locked there: AOM volume 2, PDF pages 702 and 719. On the ground the
    /// simulator has a lock of its own, which knows no release. Whether the lever stays locked.
    fn lock(&mut self, vars: &mut impl Vars, inputs: &Inputs, seconds: f64) -> bool {
        let pushed = vars.own_value(self.reads.switches.release) > 0.5;
        self.open = if pushed { RELEASED } else { (self.open - seconds).max(0.0) };
        let flies = !inputs.on_ground && !self.stands; // the weight is that of the step before
        let locked = flies && self.weight().locks_lever() && self.open <= 0.0;
        let holds = locked && self.down && !inputs.lever_down;
        if let Some(lever) = self.reads.outside.lever.filter(|_| holds) {
            vars.set_given(lever, 1.0);
        }
        self.down = inputs.lever_down || holds;
        holds
    }

    /// Looks where the simulator's gear and flaps are, and lets ours jump with them. A leg that folds on the ground is no
    /// such jump.
    fn follow(&mut self, vars: &impl Vars) {
        for (i, part) in self.reads.outside.parts.into_iter().enumerate() {
            let Some(at) = part.map(|part| vars.given_value(part)) else { continue };
            let folds = i < 3 && at < 0.5 && self.stands;
            if let Some(now) = self.now.as_mut().filter(|_| (at - self.last[i]).abs() > JUMP && !folds) {
                if i < 3 { now.gear.at[i] = at } else { now.flaps.at[i - 3] = at * WHOLE }
            }
            self.still[i] = at == self.last[i];
            self.last[i] = at;
        }
    }

    /// Keeps gear and flaps where the pressure has brought them. Called for each picture, so that they move smoothly.
    pub fn hold(&mut self, vars: &mut impl Vars, seconds: f64) {
        self.follow(vars);
        let Some(now) = &self.now else { return };
        self.since = (self.since + seconds.max(0.0)).min(STEP);
        let legs = [0, 1, 2].map(|i| (now.gear.at[i], now.gear.rate[i]));
        let sides = [0, 1].map(|i| (now.flaps.at[i] / WHOLE, now.flaps.rate[i] / WHOLE));
        for (i, (at, rate)) in legs.into_iter().chain(sides).enumerate() {
            let Some(part) = self.reads.outside.parts[i] else { continue };
            let want = (at + rate * self.since).clamp(0.0, 1.0);
            // once set, the simulator's stop where they are: just short of a lock they would count as unlocked for good
            let short = rate == 0.0 && self.still[i] && (self.last[i] - want).abs() > 1e-4;
            if short || (self.last[i] - want).abs() > APART {
                vars.set_given(part, want);
                self.last[i] = want;
            }
        }
    }

    /// The simulator brakes by the pedals and by its parking brake. The lever at MAX brakes too, which it does not know.
    fn brakes(&mut self, vars: &mut impl Vars, now: &Hydraulics, inputs: &Inputs) {
        let max = inputs.brake > 0.0 && inputs.brake <= 1.0;
        let (press, limits) = (if max { axis_for(now.brakes.lever) } else { 0.0 }, now.brakes.limits());
        // a pedal's place can only be read: a write to it brakes in full and 0 does not release it. Its axis moves it.
        let sides = self.reads.outside.pedals.into_iter().zip(["AXIS_LEFT_BRAKE_SET", "AXIS_RIGHT_BRAKE_SET"]);
        for ((pedal, axis), limit) in sides.zip(limits) {
            let Some(pedal) = pedal else { continue };
            let at = vars.given_value(pedal);
            let want = if max || self.pressing { press } else { at.min(limit) };
            if (at - want).abs() > 0.01 {
                // -16383 released to 16383 full
                vars.event(axis, &[(want.clamp(0.0, 1.0) * 32766.0).round() as i32 - 16383]);
            }
        }
        self.pressing = max;
        let asked = vars.own_value(self.reads.switches.brake) > 1.5;
        if inputs.brake >= 2.0 && now.brakes.lever < 0.3 && !self.let_go {
            self.let_go = true;
            vars.park(false);
        } else if self.let_go && (!asked || now.brakes.lever > 0.5) {
            self.let_go = false;
            if asked {
                vars.park(true);
            }
        }
    }

    /// The simulator turns the wheel by tiller and pedals alike, up to one angle. With a condition lever above HIGH TAXI
    /// only the pedals steer, so that angle is theirs, and with the button on the tiller held and both condition levers at MIN they
    /// do not steer at all: AOM volume 2, PDF pages 703 and 727. Else the pedals work the tiller too, for those without a tiller axis, unless the
    /// tablet's option keeps them to their own angle until the tiller is turned.
    /// Without steering the wheel stays straight: whether the simulator can let it turn freely is not documented.
    fn steer(&mut self, vars: &mut impl Vars, now: &Hydraulics, inputs: &Inputs) {
        let (Some(steer), Some(stands)) = (self.reads.outside.steer, self.reads.outside.steer_degrees) else { return };
        let whole = match inputs.above_taxi {
            _ if inputs.pedals_off && inputs.at_min && inputs.tiller < TOUCHED => 0.0,
            true => PEDALS,
            false if inputs.pedals_real && inputs.tiller < TOUCHED => PEDALS,
            false => TILLER,
        };
        let want = if inputs.on_ground { whole * now.gear.steering } else { TILLER };
        if (vars.given_value(stands) - want).abs() > 0.1 {
            vars.set_given(steer, want);
        }
    }
}

/// Where the brake axis stands, 0 to 1, for this share of the most that the wheels can brake. The simulator's brakes grow
/// less than its axis at first, and from a third of its travel on the tyres are at their limit: measured at 84 kt.
fn axis_for(share: f64) -> f64 {
    0.33 * share.clamp(0.0, 1.0).powf(0.7)
}

#[cfg(test)]
#[path = "hydraulics/tests.rs"]
mod tests;
