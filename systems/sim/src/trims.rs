//! The button TRIM TEST, which runs a trim back that was just operated. Each trim is one of the simulator's, with the
//! breaker of its motor: AOM volume 2, PDF pages 292 and 323.
use do328_core::clock::STEP;
use do328_core::electrics::{Electrics, breakers::Pulled};
use do328_core::power::Power;
use do328_core::trim_test::Trim;

use crate::vars::{Given, Own, Vars};

/// The simulator's variable with its unit and its two ends, the breaker, and our button that is lit while the standby
/// trim has taken over.
type Row = (&'static str, &'static str, [f64; 2], &'static str, Option<&'static str>);
const TRIMS: [Row; 3] = [
    ("ELEVATOR TRIM POSITION", "degrees", [-5.0, 15.0], "B9", Some("ELEVATOR_TRIM_RESET")),
    ("AILERON TRIM PCT", "percent", [-100.0, 100.0], "B10", Some("AILERON_TRIM_RESET")),
    ("RUDDER TRIM PCT", "percent", [-100.0, 100.0], "B11", None),
];

/// The link.
pub struct Trims {
    each: [(Option<Given>, Option<Own>, Trim); 3],
    button: Own,
    ground: Option<Given>,
}

impl Trims {
    /// Finds the variables.
    pub fn new(vars: &mut impl Vars) -> Self {
        Trims {
            each: TRIMS.map(|(name, unit, _, _, standby)| {
                let standby = standby.map(|name| vars.own(&format!("DO328_{name}")));
                (vars.given(name, unit, None), standby, Trim::default())
            }),
            button: vars.own("DO328_TEST_TRIM"),
            ground: vars.given("SIM ON GROUND", "bool", None),
        }
    }

    /// Follows the trims, and moves them while the button is held. Only on the ground, so that it cannot run away with
    /// what the autopilot has trimmed: estimate.
    pub fn step(&mut self, vars: &mut impl Vars, due: u32, now: &Electrics, pulled: &Pulled) {
        let power = Power { electrics: now, pulled };
        let stands = self.ground.is_some_and(|ground| vars.given_value(ground) > 0.5);
        let held = stands && vars.own_value(self.button) > 0.5;
        for ((given, standby, trim), (_, _, [low, high], breaker, _)) in self.each.iter_mut().zip(TRIMS) {
            let Some(given) = *given else { continue };
            let taken = standby.is_some_and(|own| vars.own_value(own) > 0.5);
            let place = (vars.given_value(given) - low) / (high - low);
            let tests = held && !taken && power.fed(breaker);
            if let Some(to) = trim.step(place, tests, f64::from(due) * STEP) {
                vars.set_given(given, low + to * (high - low));
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use crate::tests::Scene;

    /// Where a trim stands after a second of the button, a moment after it was operated.
    fn tested(name: &str, changes: &[(&str, f64)]) -> f64 {
        let mut scene = Scene::cruise().give(&[(name, 4.0), ("SIM ON GROUND", 1.0)]).start().run(5.0);
        scene = scene.give(&[(name, 6.0)]).run(0.1).set(&[("TEST_TRIM", 1.0)]).set(changes).run(1.0);
        scene.sim.given[name]
    }

    #[test]
    fn the_button_runs_a_trim_back_that_was_operated() {
        for (name, back) in [("ELEVATOR TRIM POSITION", 20.0), ("AILERON TRIM PCT", 200.0), ("RUDDER TRIM PCT", 200.0)]
        {
            let end = tested(name, &[]);
            assert!((end - (6.0 - back / 30.0)).abs() < 1e-6, "{name}: {end}");
            assert_eq!(tested(name, &[("TEST_TRIM", 0.0)]), 6.0, "{name}");
        }
    }

    #[test]
    fn it_needs_the_normal_trim_and_its_breaker() {
        let elevator = |change| tested("ELEVATOR TRIM POSITION", &[(change, 1.0)]);
        assert_eq!([elevator("BREAKER_B09"), elevator("ELEVATOR_TRIM_RESET")], [6.0; 2]);
        assert!(elevator("BREAKER_B10") < 6.0);
        assert_eq!(tested("RUDDER TRIM PCT", &[("BREAKER_B11", 1.0)]), 6.0);
    }

    #[test]
    fn it_does_nothing_in_the_air() {
        let name = "RUDDER TRIM PCT";
        let mut scene = Scene::cruise().give(&[(name, 4.0)]).start().run(5.0).give(&[(name, 6.0)]).run(0.1);
        scene = scene.set(&[("TEST_TRIM", 1.0)]).run(1.0);
        assert_eq!(scene.sim.given[name], 6.0);
    }
}
