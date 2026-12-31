//! The weather radar between the core and the simulator: `core/src/radar.rs`. What the pilots choose comes from the
//! screens, `avionics/src/mfd/radar.ts`.
use do328_core::clock::STEP;
use do328_core::faults::Faults;
use do328_core::power::Power;
use do328_core::radar::{Mode, Radar};

use crate::vars::{Given, Own, Vars};

/// The radar with its variables.
pub struct Link {
    now: Radar,
    ground: Option<Given>,
    modes: [Own; 2],
    state: Own,
}

impl Link {
    /// Finds and makes them.
    pub fn new(vars: &mut impl Vars) -> Self {
        Link {
            now: Radar::default(),
            ground: vars.given("SIM ON GROUND", "bool", None),
            modes: ["DO328_WXR_MODE_1", "DO328_WXR_MODE_2"].map(|name| vars.own(name)),
            state: vars.own("DO328_WXR_STATE"),
        }
    }

    /// The steps that are due.
    pub fn steps(&mut self, vars: &mut impl Vars, due: u32, power: Power, faults: Faults) {
        let on_ground = self.ground.is_some_and(|given| vars.given_value(given) > 0.5);
        let modes = self.modes.map(|own| match vars.own_value(own) {
            ..0.5 => Mode::Standby,
            ..1.5 => Mode::Test,
            ..2.5 => Mode::Weather,
            _ => Mode::Ground,
        });
        self.now.step(power, faults, on_ground, modes, f64::from(due) * STEP);
        vars.set_own(self.state, f64::from(self.now.state as u8));
    }
}

#[cfg(test)]
mod tests {
    use crate::tests::Scene;

    #[test]
    fn it_is_ready_in_flight_and_waits_for_both_pilots_on_the_ground() {
        let mut scene = Scene::cruise().give(&[("SIM ON GROUND", 0.0)]).start().run(40.0);
        assert_eq!(scene.own("WXR_STATE"), 1.0);
        scene = scene.run(10.0);
        assert_eq!(scene.own("WXR_STATE"), 3.0);
        scene = scene.give(&[("SIM ON GROUND", 1.0)]).set(&[("WXR_MODE_1", 2.0)]).run(1.0);
        assert_eq!(scene.own("WXR_STATE"), 2.0);
        scene = scene.set(&[("WXR_MODE_2", 3.0)]).run(1.0);
        assert_eq!(scene.own("WXR_STATE"), 3.0);
        scene = scene.set(&[("FAIL_WXR", 1.0)]).run(1.0);
        assert_eq!(scene.own("WXR_STATE"), 4.0);
        scene = scene.set(&[("BREAKER_WALL_L_F5", 1.0)]).run(1.0);
        assert_eq!(scene.own("WXR_STATE"), 0.0);
    }
}
