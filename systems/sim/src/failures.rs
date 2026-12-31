//! Failures that come by themselves (issue #40): those that the crew has planned for a moment of the flight, and those
//! that come by chance. The tablet's page only writes the variables; the rest is done here, because the module lives as
//! long as the flight.
//!
//! `L:DO328_FAIL_<NAME>` is 0 for a part that works, 1 for one that has failed for good and 2 for one that a reset may
//! bring back (`resets.rs`). 3 to 6 are plans, which turn into 2 when their moment comes. `L:DO328_FAIL_RATE` is how many
//! failures come in an hour in the air by chance: 0 without a choice. No manual gives rates.
use do328_core::clock::STEP;
use do328_core::faults::Fault;

use crate::vars::{Given, Own, Vars};

/// What a reset may bring back.
const UNTIL_RESET: f64 = 2.0;
/// The plan "in five minutes", and its seconds.
const LATER: f64 = 3.0;
const LATER_AFTER: f64 = 300.0;
/// The plans that wait for a moment: on the take-off run at 90 kt, in the climb at 1,000 ft above the ground, and at a
/// pressure altitude of 10,000 ft. Each comes when it is passed, not when the flight is already beyond it.
const PASSED: [f64; 3] = [4.0, 5.0, 6.0];
const RUN: f64 = 90.0;
const LOW: f64 = 1_000.0;
const HIGH: f64 = 10_000.0;
/// What chance leaves alone, as it ends the flight: a hole in the cabin, and an engine that goes out or burns. And a jam,
/// whose cure only a hard push of the stick is. Estimate.
const SPARED: [&str; 13] = [
    "HULL",
    "ENG_FLAMEOUT_LH",
    "ENG_FLAMEOUT_RH",
    "FIRE_ENG_LH",
    "FIRE_ENG_RH",
    "FIRE_CARGO",
    "PROP_OVERSPEED_LH",
    "PROP_OVERSPEED_RH",
    "PROP_LOW_PITCH_LH",
    "PROP_LOW_PITCH_RH",
    "JAM_AILERON",
    "JAM_ELEVATOR",
    "JAM_RUDDER",
];

/// Whether the value of a `L:DO328_FAIL_...` says that the part has failed now.
pub fn there(value: f64) -> bool {
    (0.5..2.5).contains(&value)
}

/// The other one of a pair: chance never takes both.
fn twin(name: &str) -> Option<String> {
    // the channels of a data acquisition unit are a pair too
    [("_LH", "_RH"), ("_1", "_2"), ("1A", "1B"), ("2A", "2B")]
        .iter()
        .flat_map(|&(one, other)| [(one, other), (other, one)])
        .find_map(|(end, other)| name.strip_suffix(end).map(|start| format!("{start}{other}")))
}

struct Part {
    own: Own,
    /// Where its twin stands in the list.
    twin: Option<usize>,
    spared: bool,
    waited: f64,
}

/// The link.
pub struct Failures {
    parts: Vec<Part>,
    rate: Own,
    ground: Option<Given>,
    speed: Option<Given>,
    height: Option<Given>,
    altitude: Option<Given>,
    /// Which of [`PASSED`] the flight is beyond. Not known before the first step.
    beyond: Option<[bool; 3]>,
    /// The state of the dice.
    dice: u64,
}

impl Failures {
    /// Finds the variables.
    pub fn new(vars: &mut impl Vars) -> Self {
        let names: Vec<_> = Fault::ALL.iter().map(|fault| fault.name()).collect();
        let part = |name: &&str| Part {
            own: vars.own(&format!("DO328_FAIL_{name}")),
            twin: twin(name).and_then(|twin| names.iter().position(|other| *other == twin)),
            spared: SPARED.contains(name),
            waited: 0.0,
        };
        Failures {
            parts: names.iter().map(part).collect(),
            rate: vars.own("DO328_FAIL_RATE"),
            ground: vars.given("SIM ON GROUND", "bool", None),
            speed: vars.given("AIRSPEED INDICATED", "knots", None),
            height: vars.given("RADIO HEIGHT", "feet", None),
            altitude: vars.given("PRESSURE ALTITUDE", "feet", None),
            beyond: None,
            dice: 0x9E37_79B9_7F4A_7C15,
        }
    }

    /// Lets come what is due. `due` counts the steps since the last call.
    pub fn step(&mut self, vars: &mut impl Vars, due: u32) {
        let seconds = f64::from(due) * STEP;
        let value = |given: Option<Given>| given.map_or(0.0, |given| vars.given_value(given));
        let (stands, speed) = (value(self.ground) > 0.5, value(self.speed));
        let (height, altitude) = (value(self.height), value(self.altitude));
        let beyond = [stands && speed > RUN, !stands && height > LOW, !stands && altitude > HIGH];
        let was = self.beyond.replace(beyond).unwrap_or([true; 3]);
        for part in &mut self.parts {
            let plan = vars.own_value(part.own).round();
            part.waited = if plan == LATER { part.waited + seconds } else { 0.0 };
            let passed = (0..3).any(|i| plan == PASSED[i] && beyond[i] && !was[i]);
            if passed || part.waited >= LATER_AFTER {
                vars.set_own(part.own, UNTIL_RESET);
            }
        }
        let rate = vars.own_value(self.rate);
        if stands || rate <= 0.0 {
            return;
        }
        // the flight itself shakes the dice, so that no two flights are alike
        for shaken in [speed, height, altitude] {
            self.dice = self.dice.rotate_left(17) ^ shaken.to_bits();
        }
        if self.throw() < rate * seconds / 3600.0 {
            self.one(vars);
        }
    }

    /// A number from 0 up to 1 (the generator xorshift64*).
    fn throw(&mut self) -> f64 {
        self.dice |= u64::from(self.dice == 0);
        self.dice ^= self.dice >> 12;
        self.dice ^= self.dice << 25;
        self.dice ^= self.dice >> 27;
        (self.dice.wrapping_mul(0x2545_F491_4F6C_DD1D) >> 11) as f64 / (1u64 << 53) as f64
    }

    /// One part that works, whose twin works too, fails.
    fn one(&mut self, vars: &mut impl Vars) {
        let works = |part: &&Part| vars.own_value(part.own) < 0.5;
        let free: Vec<_> = self
            .parts
            .iter()
            .filter(|part| !part.spared && works(part))
            .filter(|part| part.twin.is_none_or(|twin| works(&&self.parts[twin])))
            .map(|part| part.own)
            .collect();
        let at = (self.throw() * free.len() as f64) as usize;
        if let Some(&own) = free.get(at) {
            vars.set_own(own, UNTIL_RESET);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::vars::Fake;

    /// A flight at a gate, with these failures asked for.
    fn parked(asked: &[(&str, f64)]) -> (Fake, Failures) {
        let mut sim = Fake::default();
        for (name, value) in
            [("SIM ON GROUND", 1.0), ("AIRSPEED INDICATED", 0.0), ("RADIO HEIGHT", 0.0), ("PRESSURE ALTITUDE", 500.0)]
        {
            sim.given.insert(name.into(), value);
        }
        let mut failures = Failures::new(&mut sim);
        sim.own.extend(asked.iter().map(|&(name, value)| (format!("DO328_FAIL_{name}"), value)));
        failures.step(&mut sim, 1);
        (sim, failures)
    }

    #[test]
    fn the_other_one_of_a_pair() {
        for (one, other) in [("DAU_1A", "DAU_1B"), ("DAU_2B", "DAU_2A"), ("ADC_1", "ADC_2"), ("GEN_RH", "GEN_LH")] {
            assert_eq!(twin(one).as_deref(), Some(other));
        }
        assert_eq!(twin("PROXI_A"), None, "its channels are no pair");
    }

    fn flies(sim: &mut Fake, stands: bool, speed: f64, height: f64, altitude: f64) {
        for (name, value) in [
            ("SIM ON GROUND", f64::from(u8::from(stands))),
            ("AIRSPEED INDICATED", speed),
            ("RADIO HEIGHT", height),
            ("PRESSURE ALTITUDE", altitude),
        ] {
            sim.given.insert(name.into(), value);
        }
    }

    /// The names of what has failed until a reset.
    fn failed(sim: &Fake) -> Vec<&str> {
        let there = sim.own.iter().filter(|&(_, &value)| value == UNTIL_RESET);
        there.filter_map(|(name, _)| name.strip_prefix("DO328_FAIL_")).collect()
    }

    #[test]
    fn a_plan_is_no_failure_yet() {
        assert_eq!([0.0, 1.0, 2.0, 3.0, 6.0].map(there), [false, true, true, false, false]);
    }

    #[test]
    fn each_plan_comes_at_its_moment_and_not_before() {
        let (mut sim, mut failures) = parked(&[("GEN_LH", 4.0), ("TRU", 5.0), ("PACK_LH", 6.0)]);
        for (stands, speed, height, altitude, now) in [
            (true, 89.0, 0.0, 500.0, vec![]),
            (true, 91.0, 0.0, 500.0, vec!["GEN_LH"]),
            (false, 130.0, 900.0, 1_400.0, vec!["GEN_LH"]),
            (false, 150.0, 1_010.0, 1_510.0, vec!["GEN_LH", "TRU"]),
            (false, 210.0, 9_600.0, 10_010.0, vec!["GEN_LH", "PACK_LH", "TRU"]),
        ] {
            flies(&mut sim, stands, speed, height, altitude);
            failures.step(&mut sim, 1);
            assert_eq!(failed(&sim), now, "{speed} kt, {height} ft");
        }
    }

    #[test]
    fn a_plan_made_beyond_its_moment_waits_for_the_next_time() {
        let (mut sim, mut failures) = parked(&[]);
        flies(&mut sim, false, 250.0, 20_000.0, 25_000.0);
        failures.step(&mut sim, 1);
        sim.own.insert("DO328_FAIL_PACK_LH".into(), 6.0);
        failures.step(&mut sim, 1);
        assert!(failed(&sim).is_empty());
        for altitude in [9_000.0, 11_000.0] {
            flies(&mut sim, false, 250.0, 8_000.0, altitude);
            failures.step(&mut sim, 1);
        }
        assert_eq!(failed(&sim), ["PACK_LH"]);
    }

    #[test]
    fn five_minutes_are_five_minutes_also_for_a_plan_made_anew() {
        let (mut sim, mut failures) = parked(&[("INV_1", 3.0)]);
        let steps = |seconds: f64| (seconds / STEP) as u32;
        failures.step(&mut sim, steps(200.0));
        sim.own.insert("DO328_FAIL_INV_1".into(), 0.0);
        failures.step(&mut sim, 1);
        sim.own.insert("DO328_FAIL_INV_1".into(), 3.0);
        failures.step(&mut sim, steps(290.0));
        assert!(failed(&sim).is_empty());
        failures.step(&mut sim, steps(11.0));
        assert_eq!(failed(&sim), ["INV_1"]);
    }

    /// The failures after hours in the air at this rate.
    fn after(hours: f64, rate: f64) -> Vec<String> {
        let (mut sim, mut failures) = parked(&[("RATE", rate)]);
        flies(&mut sim, false, 210.0, 20_000.0, 25_000.0);
        let steps = (hours * 3600.0 / STEP / 1_000.0) as u32;
        (0..steps).for_each(|_| failures.step(&mut sim, 1_000));
        failed(&sim).iter().map(|name| name.to_string()).collect()
    }

    #[test]
    fn chance_brings_about_as_many_as_were_asked_for_and_none_without_a_rate() {
        assert!(after(50.0, 0.0).is_empty());
        let count = after(20.0, 1.0).len();
        assert!((8..=35).contains(&count), "{count} in 20 hours at one an hour");
    }

    #[test]
    fn chance_never_takes_both_of_a_pair_nor_what_nobody_could_fly_on_with() {
        let names = after(400.0, 5.0);
        assert!(names.len() > 40, "{}", names.len());
        for name in &names {
            assert!(!SPARED.contains(&name.as_str()), "{name}");
            assert!(twin(name).is_none_or(|twin| !names.contains(&twin)), "{name}");
        }
    }

    #[test]
    fn nothing_comes_by_chance_on_the_ground() {
        let (mut sim, mut failures) = parked(&[("RATE", 5.0)]);
        (0..1_000).for_each(|_| failures.step(&mut sim, 1_000));
        assert!(failed(&sim).is_empty());
    }
}
