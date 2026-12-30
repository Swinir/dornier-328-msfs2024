//! Scenes through the variables: the switches go in, and the results, the lamps and the lines come out.
use super::heat::LINES;
use crate::Running;
use crate::vars::Fake;

/// High up with both engines running and everything as it stays from flight to flight.
fn cruise() -> Fake {
    let mut sim = Fake::default();
    for (name, value) in [
        ("ELECTRICAL MASTER BATTERY", 1.0),
        ("ELECTRICAL GENERATOR SWITCH", 1.0),
        ("GENERAL ENG STARTER", 0.0),
        ("TURB ENG N1", 95.0),
        ("PROP MAX RPM PERCENT", 83.0),
        ("BLEED AIR ENGINE", 1.0),
        ("ENG ANTI ICE", 0.0),
    ] {
        sim.given.extend((1..=2).map(|n| (format!("{name}:{n}"), value)));
    }
    sim.given.extend((1..=3).map(|n| (format!("PITOT HEAT SWITCH:{n}"), 1.0)));
    // half full tanks, crossfeed off
    sim.given.extend((1..=6).map(|n| (format!("FUELSYSTEM TANK QUANTITY:{n}"), 28.0)));
    sim.own.insert("DO328_FUEL_XFEED".into(), 1.0);
    sim.given.extend((0..=2).map(|n| (format!("INTERACTIVE POINT OPEN:{n}"), 0.0)));
    sim.given.extend(LINES.map(|(line, _)| (format!("LINE CONNECTION ON:{line}"), 1.0)));
    for (name, value) in [
        ("SIM ON GROUND", 0.0),
        ("AMBIENT TEMPERATURE", -34.0),
        ("TOTAL AIR TEMPERATURE", -20.0),
        ("AMBIENT PRESSURE", 376.0),
        ("AIRSPEED INDICATED", 200.0),
        ("AMBIENT IN CLOUD", 0.0),
        ("STRUCTURAL ICE PCT", 0.0),
        ("PRESSURIZATION DUMP SWITCH", 0.0),
        ("BLEED AIR APU", 0.0),
        ("APU PCT RPM", 0.0),
    ] {
        sim.given.insert(name.into(), value);
    }
    for (name, value) in
        [("ELEC_TRU", 1.0), ("ICE_CYCLE", 1.0), ("ICE_PROP_LH", 1.0), ("ICE_PROP_RH", 1.0), ("AIR_TEMP_CABIN", 50.0)]
    {
        sim.own.insert(format!("DO328_{name}"), value);
    }
    sim
}

struct Scene {
    sim: Fake,
    running: Running,
}

impl Scene {
    fn new() -> Self {
        let mut sim = cruise();
        let running = Running::new(&mut sim);
        Scene { sim, running }.run(20.0)
    }

    fn run(mut self, seconds: f64) -> Self {
        (0..(seconds * 10.0) as u32).for_each(|_| self.running.update(&mut self.sim, 0.1));
        self
    }

    fn set(mut self, changes: &[(&str, f64)]) -> Self {
        self.sim.own.extend(changes.iter().map(|&(name, value)| (format!("DO328_{name}"), value)));
        self
    }

    fn give(mut self, name: &str, value: f64) -> Self {
        self.sim.given.insert(name.into(), value);
        self
    }

    fn own(&self, name: &str) -> f64 {
        self.sim.own[&format!("DO328_{name}")]
    }

    fn closed(&self) -> Vec<&str> {
        LINES
            .iter()
            .filter(|(line, _)| self.sim.given[&format!("LINE CONNECTION ON:{line}")] > 0.5)
            .map(|line| line.1)
            .collect()
    }
}

/// AOM volume 2, PDF page 143: 5,325 ft and 6.62 psi at 25,000 ft, where 376 hPa are.
#[test]
fn a_quiet_cruise_has_a_cabin_and_no_lamp() {
    let scene = Scene::new();
    assert!((scene.own("CABIN_ALT") - 5325.0).abs() < 60.0, "{}", scene.own("CABIN_ALT"));
    assert!((scene.own("CABIN_PSI") - 6.62).abs() < 0.05);
    assert!((scene.own("BLEED_LH_FLOW") - 0.17).abs() < 0.01);
    for (name, value) in &scene.sim.own {
        let known = name.contains("GEN") || name.contains("ELEC") || name.starts_with("DO328_FAIL_");
        let bad = ["_FAIL", "_LOW", "_OVHT", "_OVPRSS", "_LEAK", "_MISCOMPARE"].iter().any(|end| name.ends_with(end));
        assert!(known || !(bad || name.starts_with("DO328_WARN")) || *value == 0.0, "{name}: {value}");
    }
    assert_eq!((scene.own("OXY_PERCENT"), scene.own("PACK_RH_OPEN")), (100.0, 1.0));
}

#[test]
fn without_bleed_air_the_cabin_climbs_until_the_masks_fall() {
    let scene = Scene::new().set(&[("AIR_PACK_LH", 1.0), ("AIR_PACK_RH", 1.0)]).run(900.0);
    assert_eq!((scene.own("WARN_CAB_ALT_CAB_ALT"), scene.own("OXY_PAX_FLOW")), (1.0, 1.0));
    assert!(scene.own("OXY_PERCENT") < 100.0);
}

/// The landing elevation counts once it is set, and an open door lets the pressure go.
#[test]
fn the_panel_and_the_doors_reach_the_cabin() {
    let set = [("LAND_ELEV", 7000.0), ("LAND_ELEV_SET", 1.0)];
    let scene = Scene::new().set(&set).run(400.0);
    assert!(scene.own("CABIN_ALT") > 6900.0, "{}", scene.own("CABIN_ALT"));
    let open = scene.give("INTERACTIVE POINT OPEN:1", 100.0).run(30.0);
    assert!(open.own("CABIN_PSI").abs() < 0.05);
}

#[test]
fn a_dead_heater_opens_its_line() {
    let scene = Scene::new();
    assert_eq!(scene.closed(), ["PitotHeat1", "PitotHeat2", "PitotHeat3", "PropellerHeat"]);
    let scene = scene.set(&[("BREAKER_E13", 1.0)]).run(1.0);
    assert_eq!(scene.closed(), ["PitotHeat2", "PitotHeat3", "PropellerHeat"]);
    assert_eq!((scene.own("ICE_PITOT_LH_FAIL"), scene.own("ICE_PROBES_LH_FAIL")), (1.0, 1.0));
    let off = scene.give("PITOT HEAT SWITCH:1", 0.0).run(1.0);
    assert_eq!(off.own("ICE_PROBES_LH_FAIL"), 0.0, "what is off has not failed");
}

#[test]
fn the_single_button_springs_out_after_its_turn() {
    let scene = Scene::new().set(&[("ICE_SINGLE", 1.0)]).run(25.0);
    assert!(scene.closed().contains(&"Boots"));
    // a second push changes nothing
    let scene = scene.set(&[("ICE_SINGLE", 0.0)]).run(1.0);
    assert_eq!(scene.own("ICE_SINGLE"), 1.0);
    let scene = scene.run(30.0);
    assert_eq!(scene.own("ICE_SINGLE"), 0.0);
    assert!(!scene.closed().contains(&"Boots"));
    let dead = scene.set(&[("BREAKER_E20", 1.0), ("ICE_SINGLE", 1.0)]).run(1.0);
    assert_eq!((dead.own("ICE_AIRFOIL_FAIL"), dead.own("ICE_SINGLE")), (1.0, 1.0));
    assert_eq!(dead.set(&[("ICE_SINGLE", 0.0)]).run(1.0).own("ICE_AIRFOIL_FAIL"), 0.0);
}

#[test]
fn cloud_wakes_the_detector() {
    let scene = Scene::new().give("AMBIENT IN CLOUD", 1.0).run(30.0);
    assert_eq!((scene.own("ICE_DETECTOR_TEST_ICE"), scene.own("ICE_DETECTOR_TEST_FAIL")), (1.0, 0.0));
}
