//! Scenes through the whole module: variables go in and come out.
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

/// A flight that goes on, for the links that come last and read the others' results.
pub struct Scene {
    pub sim: vars::Fake,
    running: Option<Running>,
}

impl Scene {
    /// High up, clean, both engines running and nothing wrong. Variables that are not here must be given before
    /// [`Scene::start`].
    pub fn cruise() -> Scene {
        let mut sim = cruise();
        for (name, value) in [
            ("GENERAL ENG COMBUSTION", 1.0),
            ("GENERAL ENG THROTTLE LEVER POSITION", 78.0),
            ("TURB ENG MAX TORQUE PERCENT", 80.0),
            ("TURB ENG CONDITION LEVER POSITION", 2.0),
            ("BLEED AIR ENGINE", 1.0),
            ("ENG ON FIRE", 0.0),
        ] {
            sim.given.extend((1..=2).map(|n| (format!("{name}:{n}"), value)));
        }
        sim.given.extend((1..=2).map(|n| (format!("ENG ANTI ICE:{n}"), 0.0)));
        sim.given.extend((1..=3).map(|n| (format!("PITOT HEAT SWITCH:{n}"), 1.0)));
        sim.given.extend((1..=6).map(|n| (format!("FUELSYSTEM TANK QUANTITY:{n}"), 28.0)));
        sim.given.extend((0..=2).map(|n| (format!("INTERACTIVE POINT OPEN:{n}"), 0.0)));
        sim.own.insert("DO328_FUEL_XFEED".into(), 1.0);
        sim.own.extend(["LH", "RH", "APU"].map(|side| (format!("DO328_FIRE_TEST_{side}"), 1.0)));
        Scene { sim, running: None }.give(&[
            ("AIRSPEED INDICATED", 210.0),
            ("AIRSPEED MACH", 0.5),
            ("PRESSURE ALTITUDE", 25_000.0),
            ("AMBIENT PRESSURE", 376.0),
            ("TOTAL AIR TEMPERATURE", -20.0),
            ("RADIO HEIGHT", 20_000.0),
            ("TOTAL WEIGHT", 13_000.0),
            ("G FORCE", 1.0),
            ("ELEVATOR TRIM PCT EX2", 50.0),
            ("BRAKE PARKING POSITION", 0.0),
            ("BRAKE LEFT POSITION", 0.0),
            ("BRAKE RIGHT POSITION", 0.0),
            ("GROUND VELOCITY", 300.0),
            ("AUTOPILOT MASTER", 0.0),
            ("AILERON POSITION", 0.0),
            ("ELEVATOR POSITION", 0.0),
            ("RUDDER POSITION", 0.0),
            ("ELEVATOR TRIM POSITION", 5.0),
            ("AILERON TRIM PCT", 0.0),
            ("RUDDER TRIM PCT", 0.0),
            ("YOKE Y POSITION", 0.0),
            ("APU ON FIRE DETECTED", 0.0),
            ("TRAILING EDGE FLAPS LEFT ANGLE", 0.0),
            ("TRAILING EDGE FLAPS RIGHT ANGLE", 0.0),
            ("FLAPS HANDLE INDEX", 0.0),
            ("GEAR HANDLE POSITION", 0.0),
            ("PRESSURIZATION DUMP SWITCH", 0.0),
            ("GEAR CENTER POSITION", 0.0),
            ("GEAR LEFT POSITION", 0.0),
            ("GEAR RIGHT POSITION", 0.0),
        ])
    }

    /// The simulator's variables.
    pub fn give(mut self, changes: &[(&str, f64)]) -> Self {
        self.sim.given.extend(changes.iter().map(|&(name, value)| (name.into(), value)));
        self
    }

    /// Ours, without `DO328_`.
    pub fn set(mut self, changes: &[(&str, f64)]) -> Self {
        self.sim.own.extend(changes.iter().map(|&(name, value)| (format!("DO328_{name}"), value)));
        self
    }

    /// The module begins; its first step puts the switches.
    pub fn start(mut self) -> Self {
        self.running = Some(Running::new(&mut self.sim));
        self
    }

    pub fn run(mut self, seconds: f64) -> Self {
        let running = self.running.as_mut().expect("it was started");
        (0..(seconds * 20.0).round() as u32).for_each(|_| running.update(&mut self.sim, 0.05));
        self
    }

    /// One picture, which may be too short for a step.
    pub fn picture(mut self, seconds: f64) -> Self {
        self.running.as_mut().expect("it was started").update(&mut self.sim, seconds);
        self
    }

    pub fn own(&self, name: &str) -> f64 {
        self.sim.own[&format!("DO328_{name}")]
    }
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
fn each_taxi_lamp_has_a_breaker_of_its_own() {
    let mut sim = cruise();
    let mut running = Running::new(&mut sim);
    let mut after = |sim: &mut vars::Fake, pulled: &[(&str, f64)]| {
        sim.own.extend(pulled.iter().map(|&(name, value)| (format!("DO328_BREAKER_WALL_{name}"), value)));
        (0..100).for_each(|_| running.update(sim, 0.05));
        ["LH", "RH"].map(|side| sim.own[&format!("DO328_POWER_TAXI_{side}")])
    };
    assert_eq!(after(&mut sim, &[]), [1.0, 1.0]);
    assert_eq!(after(&mut sim, &[("L_K2", 1.0)]), [0.0, 1.0]);
    assert_eq!(after(&mut sim, &[("L_K2", 0.0), ("R_Q3", 1.0)]), [1.0, 0.0]);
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
