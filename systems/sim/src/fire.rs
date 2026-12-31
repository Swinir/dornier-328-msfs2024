//! The fire panel between the core and the simulator. Our fires come from our failures or from the simulator's own engine
//! fire, which cannot be set from here: it is only put out when ours is.
use do328_core::clock::STEP;
use do328_core::electrics::{Electrics, breakers::Pulled};
use do328_core::engines::levers::CUT_OFF;
use do328_core::faults::Faults;
use do328_core::fire::{BOTTLES, Fire, Inputs, PLACES, Test};
use do328_core::power::Power;

use crate::vars::{Given, Own, Vars};

/// The places in the names of variables, and the bottles, in the core's order.
const NAMES: [&str; PLACES] = ["LH", "RH", "APU"];
const BOTTLE_NAMES: [&str; BOTTLES] = ["1_LH", "2_LH", "1_RH", "2_RH", "APU"];
/// Steps to wait before the simulator is told again.
const PATIENCE: u32 = 20;

/// The panel with its variables.
pub struct Link {
    now: Fire,
    button: [Own; PLACES],
    /// The cockpit sets them to 1, and we take them back.
    push: [Own; BOTTLES],
    test: [Own; PLACES],
    /// Whether a TEST switch has been at OFF, 1: before the cockpit puts it there it stands at 0, which would be a test.
    rested: [bool; PLACES],
    unit: Own,
    /// The simulator's own fire there.
    unit_given: Option<Given>,
    lever: [Own; 2],
    given: [Option<Given>; 2],
    waits: u32,
    results: Vec<Own>,
}

impl Link {
    /// Finds and makes them.
    pub fn new(vars: &mut impl Vars) -> Self {
        let given = [1, 2].map(|n| vars.given("ENG ON FIRE", "bool", Some(n)));
        let unit_given = vars.given("APU ON FIRE DETECTED", "bool", None);
        let mut own = |name: String| vars.own(&format!("DO328_{name}"));
        Link {
            now: Fire::default(),
            button: NAMES.map(|name| own(format!("FIRE_{name}"))),
            push: BOTTLE_NAMES.map(|name| own(format!("FIRE_BOTTLE_{name}"))),
            test: NAMES.map(|name| own(format!("FIRE_TEST_{name}"))),
            rested: [false; PLACES],
            unit: own("APU_BURNS".into()),
            lever: ["CONDITION_L", "CONDITION_R"].map(|name| own(name.into())),
            given,
            unit_given,
            waits: 0,
            results: results(&Fire::default()).into_iter().map(|(name, _)| own(name)).collect(),
        }
    }

    /// The fuel shut-off valves that the panel holds shut.
    pub fn cut(&self) -> [bool; 2] {
        self.now.cut
    }

    /// Whether the auxiliary power unit's bottle has just been emptied.
    pub fn agent(&self) -> bool {
        self.now.agent
    }

    /// The steps that are due. `fuel`: it still comes to the engines.
    pub fn steps(
        &mut self,
        vars: &mut impl Vars,
        due: u32,
        now: &Electrics,
        pulled: &Pulled,
        faults: Faults,
        fuel: [bool; 2],
    ) {
        let lit = |own: Own| vars.own_value(own) > 0.5;
        let place = self.test.map(|own| vars.own_value(own).round() as i64);
        self.rested.iter_mut().zip(place).for_each(|(rested, place)| *rested |= place == 1);
        let on = |given: Option<Given>| given.is_some_and(|given| vars.given_value(given) > 0.5);
        let given = self.given.map(on);
        let mut inputs = Inputs {
            button: self.button.map(lit),
            push: self.push.map(lit),
            test: [0, 1, 2].map(|i| match place[i] {
                2 => Test::Fire,
                0 if self.rested[i] => Test::Fail,
                _ => Test::Off,
            }),
            given,
            unit: lit(self.unit) || on(self.unit_given),
            fuel,
            closed: self.lever.map(|own| vars.own_value(own) <= CUT_OFF),
        };
        self.push.into_iter().for_each(|own| vars.set_own(own, 0.0));
        let mut agent = false;
        for _ in 0..due {
            self.now.step(&inputs, Power { electrics: now, pulled }, faults, STEP);
            agent |= self.now.agent;
            inputs.push = [false; BOTTLES];
        }
        self.now.agent = agent;
        for (&own, (_, value)) in self.results.iter().zip(results(&self.now)) {
            vars.set_own(own, value);
        }
        self.waits = self.waits.saturating_sub(due);
        for i in [0, 1] {
            if given[i] && !self.now.burning[i] && self.waits == 0 {
                // the bottle and the engine, as two digits
                vars.event("EXTINGUISH_ENGINE_FIRE", &[11 + i as u32]);
                self.waits = PATIENCE;
            }
        }
    }
}

/// All that it tells, `L:DO328_...` without that beginning, always in the same order. The words in the buttons have the
/// names of their lamps.
fn results(now: &Fire) -> Vec<(String, f64)> {
    let is = |state: bool| f64::from(u8::from(state));
    let mut all = Vec::new();
    for (i, name) in NAMES.into_iter().enumerate() {
        all.push((format!("FIRE_ALARM_{name}"), is(now.panel.alarm[i])));
        all.push((format!("FIRE_LOOP_{name}_LOOP"), is(now.panel.fail[i])));
    }
    for (i, name) in ["LH", "RH"].into_iter().enumerate() {
        all.push((format!("ENG_FIRE_{name}"), is(now.burning[i])));
    }
    for (i, name) in BOTTLE_NAMES.into_iter().enumerate() {
        all.push((format!("FIRE_BOTTLE_{name}_SQUIB"), is(now.panel.squib[i])));
        all.push((format!("FIRE_BOTTLE_{name}_DIS"), is(now.panel.empty[i])));
        all.push((format!("FIRE_BOTTLE_{name}_AGN"), is(now.panel.agent[i])));
    }
    all
}

#[cfg(test)]
mod tests;
