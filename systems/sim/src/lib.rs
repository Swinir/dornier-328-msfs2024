//! The module that the simulator loads. `systems.cfg` names it under `[WASM_SYSTEM.0]` with the name `Do328`, and
//! the simulator calls the three functions `Do328_system_...` at the bottom.
use std::cell::RefCell;
use std::collections::BTreeMap;

use do328_core::clock::{Clock, STEP};
use do328_core::electrics::Electrics;

mod engines;
mod fuel;
mod hydraulics;
mod lines;
mod reads;
mod supplies;
mod tablet;
pub mod vars;
mod writes;
use vars::Vars;

/// One aircraft in the simulator.
struct Running {
    clock: Clock,
    alive: vars::Own,
    steps: f64,
    reads: reads::Reads,
    writes: writes::Writes,
    tablet: tablet::Tablet,
    supplies: supplies::Supplies,
    lines: lines::Lines,
    electrics: Electrics,
    hydraulics: hydraulics::Link,
    engines: engines::Link,
    fuel: fuel::Link,
}

impl Running {
    fn new(vars: &mut impl Vars) -> Self {
        Running {
            clock: Clock::default(),
            alive: vars.own("DO328_SYSTEMS_STEPS"),
            steps: 0.0,
            reads: reads::Reads::new(vars),
            writes: writes::Writes::new(vars),
            tablet: tablet::Tablet::new(vars),
            supplies: supplies::Supplies::new(vars),
            lines: lines::Lines::new(vars),
            electrics: Electrics::default(),
            hydraulics: hydraulics::Link::new(vars),
            engines: engines::Link::new(vars),
            fuel: fuel::Link::new(vars),
        }
    }

    /// `DO328_SYSTEMS_STEPS` counts the steps since the start: the sign that the module runs.
    fn update(&mut self, vars: &mut impl Vars, seconds: f64) {
        let due = self.clock.due(seconds);
        if due == 0 {
            self.hydraulics.hold(vars, seconds);
            return;
        }
        let (mut inputs, faults) = (self.reads.inputs(vars), self.reads.faults(vars));
        self.fuel.steps(vars, due, &self.electrics, &inputs.pulled, faults);
        self.engines.read(vars, &inputs, self.fuel.feeds());
        for _ in 0..due {
            self.engines.step(&mut inputs, &self.electrics, faults, STEP);
            self.electrics.step(&inputs, faults, STEP);
        }
        self.hydraulics.steps(vars, due, &self.electrics, &inputs.pulled, faults);
        self.engines.send(vars, due);
        self.writes.send(vars, &self.electrics, &inputs);
        self.tablet.send(vars, &self.electrics, &inputs);
        self.supplies.send(vars, &self.electrics, &inputs.pulled);
        self.lines.send(vars, &self.electrics, &inputs.pulled, due);
        self.steps += f64::from(due);
        vars.set_own(self.alive, self.steps);
    }
}

thread_local! {
    /// By the context the simulator gives each aircraft.
    // It is const. Clippy does not see that where Rust uses Windows' GNU tools, which write the macro out differently.
    #[allow(clippy::missing_const_for_thread_local)]
    static AIRCRAFT: RefCell<BTreeMap<u64, Running>> = const { RefCell::new(BTreeMap::new()) };
}

/// The simulator's start of the system. False means failure.
#[unsafe(no_mangle)]
#[allow(non_snake_case)]
pub extern "C" fn Do328_system_init(context: u64, _install: *const u8) -> bool {
    AIRCRAFT.with_borrow_mut(|all| all.insert(context, Running::new(&mut vars::Sim)));
    true
}

/// Called for each picture, with the seconds since the last.
#[unsafe(no_mangle)]
#[allow(non_snake_case)]
pub extern "C" fn Do328_system_update(context: u64, seconds: f32) -> bool {
    AIRCRAFT.with_borrow_mut(|all| match all.get_mut(&context) {
        Some(running) => {
            running.update(&mut vars::Sim, f64::from(seconds));
            true
        }
        None => false,
    })
}

/// The end of the system.
#[unsafe(no_mangle)]
#[allow(non_snake_case)]
pub extern "C" fn Do328_system_kill(context: u64) -> bool {
    AIRCRAFT.with_borrow_mut(|all| all.remove(&context)).is_some()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn it_counts_its_steps() {
        let mut sim = vars::Fake::default();
        let mut running = Running::new(&mut sim);
        for _ in 0..60 {
            running.update(&mut sim, 1.0 / 60.0);
        }
        assert_eq!(sim.own["DO328_SYSTEMS_STEPS"], 20.0);
    }

    /// An aircraft in cruise with everything on, as the simulator shows it.
    fn cruise() -> vars::Fake {
        let mut sim = vars::Fake::default();
        for (name, value) in [
            ("ELECTRICAL MASTER BATTERY", 1.0),
            ("ELECTRICAL GENERATOR SWITCH", 1.0),
            ("EXTERNAL POWER ON", 0.0),
            ("EXTERNAL POWER AVAILABLE", 0.0),
            ("GENERAL ENG STARTER", 0.0),
            ("TURB ENG N1", 95.0),
            ("PROP MAX RPM PERCENT", 83.0),
        ] {
            sim.given.extend((1..=2).map(|n| (format!("{name}:{n}"), value)));
        }
        sim.given.insert("SIM ON GROUND".into(), 0.0);
        sim.given.insert("AMBIENT TEMPERATURE".into(), -20.0);
        sim.own.insert("DO328_ELEC_TRU".into(), 1.0);
        sim
    }

    #[test]
    fn switches_go_in_and_volts_and_lights_come_out() {
        let mut sim = cruise();
        let mut running = Running::new(&mut sim);
        let mut run = |sim: &mut vars::Fake| (0..100).for_each(|_| running.update(sim, 0.05));
        run(&mut sim);
        assert!(sim.own["DO328_DC_MAIN_1_VOLTS"] > 28.0 && sim.own["DO328_DC_ESS_VOLTS"] > 28.0);
        assert_eq!((sim.own["DO328_ELEC_NON_ESS_1_BAR"], sim.own["DO328_ELEC_GEN_LH_FAIL"]), (1.0, 0.0));
        sim.own.insert("DO328_FAIL_GEN_LH".into(), 1.0);
        run(&mut sim);
        assert_eq!((sim.own["DO328_ELEC_NON_ESS_1_BAR"], sim.own["DO328_ELEC_GEN_LH_FAIL"]), (0.0, 1.0));
        sim.own.insert("DO328_ELEC_DC_TIE".into(), 1.0);
        run(&mut sim);
        assert_eq!((sim.own["DO328_ELEC_NON_ESS_1_BAR"], sim.own["DO328_ELEC_DC_TIE_LEVEL"]), (1.0, 1.0));
        sim.own.insert("DO328_ELEC_INV_2".into(), 1.0);
        run(&mut sim);
        assert_eq!((sim.own["DO328_ELEC_INV_2_OFF"], sim.own["DO328_INV_2_ONLINE"]), (1.0, 0.0));
        assert_eq!(sim.own["DO328_INV_BUS_2_VOLTS"], 115.0);
    }

    #[test]
    fn the_displays_live_on_battery_2_while_ground_power_starts_an_engine() {
        let mut sim = cruise();
        let mut running = Running::new(&mut sim);
        let mut after = |sim: &mut vars::Fake, changes: &[(&str, f64)]| {
            sim.given.extend(changes.iter().map(|&(name, value)| (name.into(), value)));
            (0..20).for_each(|_| running.update(sim, 0.05));
            sim.own["DO328_DC_DISPLAY_VOLTS"]
        };
        let ground = [("SIM ON GROUND", 1.0), ("TURB ENG N1:1", 0.0), ("TURB ENG N1:2", 0.0)];
        assert_eq!(after(&mut sim, &ground), 0.0);
        assert_eq!(after(&mut sim, &[("EXTERNAL POWER AVAILABLE:1", 1.0), ("EXTERNAL POWER ON:1", 1.0)]), 0.0);
        assert!(after(&mut sim, &[("GENERAL ENG STARTER:1", 1.0)]) > 22.0);
    }

    #[test]
    fn lit_words_and_lettering_live_on_their_buses_and_breakers() {
        let mut sim = cruise();
        let mut running = Running::new(&mut sim);
        let mut after = |sim: &mut vars::Fake, changes: &[(&str, f64)]| {
            sim.own.extend(changes.iter().map(|&(name, value)| (format!("DO328_{name}"), value)));
            (0..100).for_each(|_| running.update(sim, 0.05));
            ["WARN_PANEL", "DIMMER", "STBY_LETTERS"].map(|name| sim.own[&format!("DO328_POWER_{name}")])
        };
        assert_eq!(after(&mut sim, &[]), [1.0, 1.0, 1.0]);
        assert_eq!(after(&mut sim, &[("BREAKER_C08", 1.0), ("BREAKER_A03", 1.0)]), [1.0, 1.0, 0.0]);
        assert_eq!(after(&mut sim, &[("BREAKER_C09", 1.0), ("BREAKER_D03", 1.0)]), [0.0, 1.0, 0.0]);
        assert_eq!(after(&mut sim, &[("FAIL_SHORT_BUS_2", 1.0)]), [0.0, 0.0, 0.0]);
    }

    #[test]
    fn the_breakers_of_the_cockpit_are_those_of_the_table() {
        let cockpit = include_str!("../../../data/cockpit-controls.json");
        for breaker in do328_core::electrics::breakers::ALL.iter() {
            let clip = format!("\"CTL_{}\"", reads::breaker(breaker.place));
            assert!(cockpit.contains(&clip), "{clip} is no breaker of the cockpit");
        }
        assert_eq!(cockpit.matches("\"CTL_BREAKER_").count(), do328_core::electrics::breakers::ALL.len());
    }

    #[test]
    fn a_breaker_pulled_in_the_cockpit_stops_its_part() {
        let mut sim = cruise();
        let mut running = Running::new(&mut sim);
        for name in ["BREAKER_A22", "BREAKER_WALL_R_M7"] {
            sim.own.insert(format!("DO328_{name}"), 1.0);
        }
        (0..100).for_each(|_| running.update(&mut sim, 0.05));
        assert_eq!((sim.own["DO328_INV_1_ONLINE"], sim.own["DO328_INV_2_ONLINE"]), (0.0, 1.0));
        assert_eq!((sim.own["DO328_ELEC_NON_ESS_1_BAR"], sim.own["DO328_ELEC_NON_ESS_2_BAR"]), (1.0, 0.0));
    }
}
