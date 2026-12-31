//! The call buttons' link: `do328_core::calls` with the cockpit's buttons and lights, the signs and the smoke detector.
use do328_core::calls::{Calls, Inputs, LINES};
use do328_core::clock::STEP;
use do328_core::power::Power;

use crate::vars::{Given, Own, Vars};

/// The buttons, 1 while they are pressed, as in `data/cockpit-controls.json`; their light is the word CALL.
const BUTTONS: [&str; LINES] = ["CALL_EMERGENCY", "CALL_CABIN", "CALL_GROUND"];
/// The breaker of the passenger address system, on the essential bus: AOM volume 2, PDF page 290.
const BREAKER: &str = "B25";
/// What the chimes ask for: in the cockpit, in the cabin, and outside. There are no recordings of them yet.
const CHIMES: [&str; 3] = ["SOUND_CALL_CHIME", "SOUND_CABIN_CHIME", "SOUND_GROUND_CALL"];

/// The link.
pub struct Link {
    now: Calls,
    buttons: [(Own, bool); LINES],
    lights: [Own; LINES],
    chimes: [Own; 3],
    /// The line, from 1, on which the cabin or the ground crew is to call the cockpit; we take it back.
    asked: Own,
    answer: Own,
    smoke: Own,
    signs: [Option<Given>; 2],
    ground: Option<Given>,
}

impl Link {
    /// Finds the variables.
    pub fn new(vars: &mut impl Vars) -> Self {
        Link {
            now: Calls::default(),
            buttons: BUTTONS.map(|name| (vars.own(&format!("DO328_{name}")), false)),
            lights: BUTTONS.map(|name| vars.own(&format!("DO328_{name}_CALL"))),
            chimes: CHIMES.map(|name| vars.own(&format!("DO328_{name}"))),
            asked: vars.own("DO328_CALL_REQUEST"),
            answer: vars.own("DO328_CALL_ANSWER"),
            smoke: vars.own("DO328_SMOKE_LAV"),
            signs: ["CABIN SEATBELTS ALERT SWITCH", "CABIN NO SMOKING ALERT SWITCH"]
                .map(|name| vars.given(name, "bool", None)),
            ground: vars.given("SIM ON GROUND", "bool", None),
        }
    }

    /// The steps that are due. `announces`: a microphone key PA is in.
    pub fn steps(&mut self, vars: &mut impl Vars, due: u32, power: Power, announces: bool) {
        let on = |given: Option<Given>| given.is_some_and(|given| vars.given_value(given) > 0.5);
        let asked = vars.own_value(self.asked).round() as usize;
        let mut inputs = Inputs {
            power: power.lit(BREAKER),
            on_ground: on(self.ground),
            pushed: self.buttons.each_mut().map(|(own, before)| {
                let now = vars.own_value(*own) > 0.5;
                !std::mem::replace(before, now) && now
            }),
            asked: std::array::from_fn(|i| asked == i + 1),
            smoke: vars.own_value(self.smoke) > 0.5,
            signs: self.signs.map(on),
            announces,
        };
        for _ in 0..due {
            self.now.step(&inputs, STEP);
            (inputs.pushed, inputs.asked) = Default::default();
        }
        vars.set_own(self.asked, 0.0);
        let is = |state: bool| f64::from(u8::from(state));
        self.lights.iter().zip(self.now.lights()).for_each(|(&own, lit)| vars.set_own(own, is(lit)));
        self.chimes.iter().zip(self.now.chimes()).for_each(|(&own, heard)| vars.set_own(own, is(heard)));
        vars.set_own(self.answer, self.now.answer() as f64);
    }
}

#[cfg(test)]
mod tests {
    use crate::tests::Scene;

    fn start() -> Scene {
        let signs = [("CABIN SEATBELTS ALERT SWITCH", 0.0), ("CABIN NO SMOKING ALERT SWITCH", 0.0)];
        Scene::cruise().give(&signs).start().run(1.0)
    }
    fn tap(scene: Scene, name: &str) -> Scene {
        scene.set(&[(name, 1.0)]).run(0.1).set(&[(name, 0.0)]).run(0.1)
    }

    #[test]
    fn the_cabin_is_called_and_answers() {
        let scene = tap(start(), "CALL_CABIN");
        assert_eq!((scene.own("CALL_CABIN_CALL"), scene.own("SOUND_CABIN_CHIME")), (1.0, 1.0));
        let scene = scene.run(5.0);
        assert_eq!((scene.own("CALL_ANSWER"), scene.own("SOUND_CABIN_CHIME")), (2.0, 0.0));
        let scene = scene.set(&[("BREAKER_B25", 1.0)]).run(0.1);
        assert_eq!((scene.own("CALL_CABIN_CALL"), scene.own("CALL_ANSWER")), (0.0, 0.0));
    }

    #[test]
    fn the_cabin_calls() {
        let scene = start().set(&[("CALL_REQUEST", 2.0)]).run(0.1);
        assert_eq!((scene.own("CALL_CABIN_CALL"), scene.own("SOUND_CALL_CHIME")), (1.0, 1.0));
        assert_eq!(scene.own("CALL_REQUEST"), 0.0, "it is taken back");
        let scene = start().set(&[("CALL_REQUEST", 3.0)]).run(0.1);
        assert_eq!(scene.own("CALL_GROUND_CALL"), 0.0, "no ground crew in the air");
    }

    #[test]
    fn a_sign_and_the_key_pa_chime_in_the_cabin() {
        let scene = tap(start(), "MIC_PA_R");
        assert_eq!(scene.own("SOUND_CABIN_CHIME"), 1.0);
        let scene = scene.run(2.0).give(&[("CABIN SEATBELTS ALERT SWITCH", 1.0)]).set(&[("SIGN_SEAT_BELT", 2.0)]);
        assert_eq!(scene.run(0.1).own("SOUND_CABIN_CHIME"), 1.0);
    }

    #[test]
    fn the_attendant_calls_when_there_is_smoke() {
        let mut scene = start().set(&[("FAIL_SMOKE_LAV", 1.0)]).run(40.0);
        assert_eq!(scene.own("SMOKE_LAV"), 1.0);
        let mut lit = 0;
        for _ in 0..40 {
            scene = scene.run(0.1);
            lit += u32::from(scene.own("CALL_EMERGENCY_CALL") > 0.5);
        }
        assert!((10..30).contains(&lit), "it flashes: {lit} of 40");
    }
}
