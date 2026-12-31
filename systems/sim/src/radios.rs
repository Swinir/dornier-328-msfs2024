//! The simulator's radios follow ours: each hangs with a line of `systems.cfg` on the one bus that the simulator knows,
//! and we open the line while the radio is dead (`core/src/radios.rs`).
use do328_core::faults::Faults;
use do328_core::power::Power;
use do328_core::radios::Radios;

use crate::lines::Switched;
use crate::vars::{Given, Own, Vars};

/// The number of each line, what it joins, and when it is closed.
type Row = (u32, &'static str, fn(&Radios) -> bool);
const LINES: [Row; 10] = [
    // COM 1 hangs on a small bus of its own, with a second source for the button COM 1 HOT: one of both at a time
    (32, "MainBus,Com1Bus", |now| now.com[0] && !now.com_by_hot),
    (41, "HotSource,Com1Bus", |now| now.com_by_hot),
    (33, "MainBus,Com2", |now| now.com[1]),
    (34, "MainBus,Nav1", |now| now.nav[0]),
    (35, "MainBus,Nav2", |now| now.nav[1]),
    // the simulator has one transponder, which stands for whichever lives
    (36, "MainBus,Transponder", |now| now.atc[0] || now.atc[1]),
    // the SDK calls this type of circuit unused, so audio.rs and the screens silence an ADF and a DME by themselves
    (37, "MainBus,AdfDme", |now| now.adf[0] || now.adf[1] || now.dme[0] || now.dme[1]),
    // the marker beacons are heard by the NAV receivers: AOM volume 2, PDF page 903
    (38, "MainBus,Marker", |now| now.nav[0] || now.nav[1]),
    // the receivers of a held DME: avionics/src/kit/dme.ts
    (43, "MainBus,Nav3", |now| now.dme[0]),
    (44, "MainBus,Nav4", |now| now.dme[1]),
];
/// The source for the button COM 1 HOT, always ready: a generator of the simulator's, as in apu.rs.
const HOT_SOURCE: u32 = 4;

/// The radios with their lines.
pub struct Link {
    /// Which of them work.
    pub now: Radios,
    lines: [Switched; LINES.len()],
    switch: Option<Given>,
    button: Own,
}

impl Link {
    /// Finds them.
    pub fn new(vars: &mut impl Vars) -> Self {
        Link {
            now: Radios::default(),
            lines: LINES.map(|(line, ..)| Switched::new(vars, line)),
            switch: vars.given("ELECTRICAL GENERATOR SWITCH", "bool", Some(HOT_SOURCE)),
            button: vars.own("DO328_COM1_HOT"),
        }
    }

    /// Looks which live, and tells the simulator where it differs.
    pub fn steps(&mut self, vars: &mut impl Vars, steps: u32, power: Power, faults: Faults) {
        self.now = Radios::now(power, faults, vars.own_value(self.button) > 0.5);
        for ((_, _, closed), line) in LINES.into_iter().zip(&mut self.lines) {
            line.send(vars, closed(&self.now), steps);
        }
        if let Some(switch) = self.switch
            && vars.given_value(switch) < 0.5
        {
            vars.set_given(switch, 1.0);
        }
    }
}

#[cfg(test)]
mod tests {
    use crate::tests::Scene;

    fn start() -> Scene {
        let mut scene = Scene::cruise().give(&[("ELECTRICAL GENERATOR SWITCH:4", 0.0)]);
        scene.sim.given.extend((32..=44).map(|line| (format!("LINE CONNECTION ON:{line}"), 1.0)));
        scene.start().run(2.0)
    }
    fn closed(scene: &Scene) -> Vec<u32> {
        let on = |line: &u32| scene.sim.given[&format!("LINE CONNECTION ON:{line}")] > 0.5;
        [32, 33, 34, 35, 36, 38, 41, 43, 44].into_iter().filter(on).collect()
    }

    #[test]
    fn the_simulator_s_radios_go_with_ours() {
        let scene = start();
        assert_eq!(closed(&scene), [32, 33, 34, 35, 36, 38, 43, 44]);
        assert_eq!(scene.sim.given["ELECTRICAL GENERATOR SWITCH:4"], 1.0, "its source is ready");
        let scene =
            scene.set(&[("BREAKER_B23", 1.0), ("FAIL_COM_2", 1.0), ("FAIL_ATC_1", 1.0), ("FAIL_DME_1", 1.0)]).run(2.0);
        assert_eq!(closed(&scene), [34, 35, 36, 38, 44], "the other transponder still answers");
        let scene =
            scene.set(&[("FAIL_NAV_1", 1.0), ("FAIL_NAV_2", 1.0), ("FAIL_ATC_2", 1.0), ("FAIL_DME_2", 1.0)]).run(2.0);
        assert_eq!(closed(&scene), []);
        let scene = scene.set(&[("COM1_HOT", 1.0)]).run(2.0);
        assert_eq!(closed(&scene), [41], "past the breaker, from battery 2");
        let scene = scene.set(&[("BREAKER_B23", 0.0)]).run(2.0);
        assert_eq!(closed(&scene), [32], "never both");
    }

    #[test]
    fn com_1_hot_drains_battery_2_in_a_dark_aircraft() {
        let still = |hot: f64| {
            let mut scene = start().give(&[("SIM ON GROUND", 1.0)]);
            for n in ["1", "2"] {
                scene.sim.given.insert(format!("TURB ENG N1:{n}"), 0.0);
                scene.sim.given.insert(format!("PROP MAX RPM PERCENT:{n}"), 0.0);
                scene.sim.given.insert(format!("ELECTRICAL MASTER BATTERY:{n}"), 0.0);
            }
            scene.set(&[("COM1_HOT", hot)]).run(60.0)
        };
        let (off, on) = (still(0.0), still(1.0));
        assert!(off.own("DC_ESS_VOLTS") < 1.0 && on.own("DC_ESS_VOLTS") < 1.0);
        assert!(on.own("DC_HOT_2_VOLTS") < off.own("DC_HOT_2_VOLTS") - 0.01);
        assert_eq!((off.own("POWER_COM1_HOT"), on.own("POWER_COM1_HOT"), on.own("POWER_DIMMER")), (0.0, 1.0, 0.0));
        assert_eq!((closed(&off), closed(&on)), (vec![], vec![41]));
    }
}
