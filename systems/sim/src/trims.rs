//! The button TRIM TEST, which runs a trim back that was just operated. Each trim is one of the simulator's, with the
//! breaker of its motor: AOM volume 2, PDF pages 292 and 323. Also the trim of the elevator for the autopilot, and the
//! trims that fail: quick reference handbook, PDF pages 115 to 129.
//!
//! The cockpit's switches move the simulator's trim themselves. So a trim that has failed is put back here to where it
//! was, unless the standby switches have taken it over, which their code tells by the lit reset button.
use do328_core::clock::STEP;
use do328_core::controls::Pitch;
use do328_core::electrics::{Electrics, breakers::Pulled};
use do328_core::faults::{Fault, Faults};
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

/// What makes the normal motor of each stand still.
const DEAD: [Fault; 3] = [Fault::TrimElevator, Fault::TrimAileron, Fault::TrimRudder];
/// A trim that jumps this part of its way at once was set by the simulator, as a flight begins. Estimate.
const JUMP: f64 = 0.15;

/// Which of them the autopilot moves.
const PITCH: usize = 0;
/// Of the trim's whole way in a second for a full elevator, at most, and the elevator that needs no trim: estimates.
const FOLLOWS: f64 = 0.15;
const MOTOR: f64 = 1.0 / 30.0;
const ENOUGH: f64 = 0.01;

/// The link.
pub struct Trims {
    autopilot: Option<Given>,
    elevator: Option<Given>,
    each: [(Option<Given>, Option<Own>, Trim); 3],
    /// Where each stood after the last step, 0 to 1.
    last: [Option<f64>; 3],
    pitch: Pitch,
    airspeed: Option<Given>,
    /// The degrees of both tabs, and the messages: PITCH TRIM ASYM, TRIM SPEED FAST and SLOW.
    told: [Own; 5],
    button: Own,
    ground: Option<Given>,
}

impl Trims {
    /// Finds the variables.
    pub fn new(vars: &mut impl Vars) -> Self {
        Trims {
            autopilot: vars.given("AUTOPILOT MASTER", "bool", None),
            elevator: vars.given("ELEVATOR POSITION", "position", None),
            each: TRIMS.map(|(name, unit, _, _, standby)| {
                let standby = standby.map(|name| vars.own(&format!("DO328_{name}")));
                (vars.given(name, unit, None), standby, Trim::default())
            }),
            last: [None; 3],
            pitch: Pitch::default(),
            airspeed: vars.given("AIRSPEED INDICATED", "knots", None),
            told: ["TRIM_TAB_LH", "TRIM_TAB_RH", "TRIM_ASYM", "TRIM_FAST", "TRIM_SLOW"]
                .map(|name| vars.own(&format!("DO328_{name}"))),
            button: vars.own("DO328_TEST_TRIM"),
            ground: vars.given("SIM ON GROUND", "bool", None),
        }
    }

    /// Follows the trims, and moves them while the button is held. Only on the ground, so that it cannot run away with
    /// what the autopilot has trimmed: estimate. In the air the elevator's trim takes over what the autopilot holds with
    /// the elevator, slowly: the simulator's autopilot does not do both, see `[AUTOPILOT]` in `systems.cfg`.
    pub fn step(&mut self, vars: &mut impl Vars, due: u32, now: &Electrics, pulled: &Pulled, faults: Faults) {
        let power = Power { electrics: now, pulled };
        let stands = self.ground.is_some_and(|ground| vars.given_value(ground) > 0.5);
        let on = |given: Option<Given>| given.map_or(0.0, |given| vars.given_value(given));
        // the force sensor in the elevator's control cuts it off in a jam: PDF page 343
        let trims = on(self.autopilot) > 0.5 && !stands && !faults.has(Fault::JamElevator);
        let pull = if trims { on(self.elevator) } else { 0.0 };
        let held = stands && vars.own_value(self.button) > 0.5;
        for (n, ((given, standby, trim), row)) in self.each.iter_mut().zip(TRIMS).enumerate() {
            let (_, _, [low, high], breaker, _) = row;
            let Some(given) = *given else { continue };
            let taken = standby.is_some_and(|own| vars.own_value(own) > 0.5);
            let found = (vars.given_value(given) - low) / (high - low);
            let (works, seconds) = (!taken && !faults.has(DEAD[n]) && power.fed(breaker), f64::from(due) * STEP);
            let last = self.last[n].unwrap_or(found);
            let mut place = found;
            if faults.has(DEAD[n]) && !taken {
                place = last;
            } else if n == PITCH && !stands && (found - last).abs() < JUMP {
                place = (last + (found - last) * self.pitch.share()).clamp(0.0, 1.0);
            }
            if (place - found).abs() > 1e-6 {
                vars.set_given(given, low + place * (high - low));
            }
            let follows = n == PITCH && works && pull.abs() > ENOUGH;
            let follows = follows.then(|| (place + (pull * FOLLOWS).clamp(-MOTOR, MOTOR) * seconds).clamp(0.0, 1.0));
            if let Some(to) = trim.step(place, held && works, seconds).or(follows) {
                vars.set_given(given, low + to * (high - low));
                place = to;
            }
            self.last[n] = Some(place);
        }
        self.tell(vars, faults);
    }

    /// The elevator's two tabs and its speed.
    fn tell(&mut self, vars: &mut impl Vars, faults: Faults) {
        let (_, _, [low, high], _, _) = TRIMS[PITCH];
        let Some(middle) = self.last[PITCH].map(|place| low + place * (high - low)) else { return };
        let airspeed = self.airspeed.map_or(0.0, |given| vars.given_value(given));
        self.pitch.step(middle, airspeed, faults.has(Fault::TrimSpeed), faults.has(Fault::TrimAsymmetry));
        let is = |state: bool| f64::from(u8::from(state));
        let [left, right] = self.pitch.tabs(middle);
        let [fast, slow] = self.pitch.wrong.map(is);
        for (own, value) in self.told.into_iter().zip([left, right, is(self.pitch.asymmetric(middle)), fast, slow]) {
            vars.set_own(own, value);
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

    /// Where the elevator's trim stands a second after 6 degrees.
    fn flown(given: &[(&str, f64)], own: &[(&str, f64)]) -> f64 {
        let name = "ELEVATOR TRIM POSITION";
        let air = [("AUTOPILOT MASTER", 1.0), ("SIM ON GROUND", 0.0), ("ELEVATOR POSITION", 0.1), (name, 6.0)];
        let scene = Scene::cruise().give(&air).start().run(0.1).give(&[(name, 6.0)]).give(given).set(own).run(1.0);
        scene.sim.given[name]
    }

    #[test]
    fn it_takes_over_what_the_autopilot_holds_with_the_elevator() {
        assert!((flown(&[], &[]) - 6.3).abs() < 0.05, "0.1 x 0.15 of 20 degrees: {}", flown(&[], &[]));
        assert!(flown(&[("ELEVATOR POSITION", -0.1)], &[]) < 5.75);
        assert!(flown(&[("ELEVATOR POSITION", 1.0)], &[]) < 6.7, "no faster than its motor");
    }

    #[test]
    fn it_leaves_the_trim_alone_without_the_autopilot_its_breaker_or_an_elevator_to_relieve() {
        for given in [("AUTOPILOT MASTER", 0.0), ("SIM ON GROUND", 1.0), ("ELEVATOR POSITION", 0.005)] {
            assert_eq!(flown(&[given], &[]), 6.0, "{given:?}");
        }
        for own in ["BREAKER_B09", "ELEVATOR_TRIM_RESET"] {
            assert_eq!(flown(&[], &[(own, 1.0)]), 6.0, "{own}");
        }
    }
}
