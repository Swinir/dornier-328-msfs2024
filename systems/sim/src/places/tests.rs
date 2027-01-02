//! Flights that begin at the gate, on the runway and in the air.
use super::*;
use crate::Running;
use crate::vars::Fake;

fn sim(burns: bool, stands: bool) -> Fake {
    let mut sim = Fake::default();
    set(&mut sim, burns);
    sim.given.insert("SIM ON GROUND".into(), f64::from(u8::from(stands)));
    sim.given.insert("ATTITUDE CAGE".into(), 0.0);
    sim
}

/// The simulator starts or stops both engines.
fn set(sim: &mut Fake, burns: bool) {
    for n in 1..=2 {
        for (name, value) in [("GENERAL ENG COMBUSTION", 1.0), ("TURB ENG N1", 70.0), ("GENERAL ENG STARTER", 0.0)] {
            sim.given.insert(format!("{name}:{n}"), if burns { value } else { 0.0 });
        }
    }
}

/// Which place every one of our switches has.
fn stand(sim: &Fake, place: usize) {
    for (name, places) in PLACES {
        assert_eq!(sim.own[&format!("DO328_{name}")], places[place], "{name}");
    }
}

fn bleeds(sim: &Fake) -> Vec<Vec<i32>> {
    sim.events
        .iter()
        .filter(|(name, _)| name == "ENGINE_BLEED_AIR_SOURCE_SET")
        .map(|(_, values)| values.clone())
        .collect()
}

#[test]
fn at_the_gate_it_is_parked_and_the_crew_may_change_that() {
    let mut sim = sim(false, true);
    sim.own.insert("DO328_CONDITION_L".into(), 100.0); // from the flight before
    let mut running = Running::new(&mut sim);
    running.update(&mut sim, 0.05);
    stand(&sim, 0);
    assert_eq!(bleeds(&sim), [[1, 0], [2, 0]]);
    assert!(sim.events.iter().any(|(name, _)| name == "ATTITUDE_CAGE_BUTTON"));
    sim.own.insert("DO328_NWS".into(), 0.0);
    (0..20).for_each(|_| running.update(&mut sim, 0.05));
    assert_eq!(sim.own["DO328_NWS"], 0.0);
}

#[test]
fn a_flight_from_the_runway_is_ready_though_the_simulator_loads_it_cold() {
    let mut sim = sim(false, true);
    let mut running = Running::new(&mut sim);
    (0..20).for_each(|_| running.update(&mut sim, 0.05));
    set(&mut sim, true);
    sim.events.clear();
    (0..20).for_each(|_| running.update(&mut sim, 0.05));
    stand(&sim, 1);
    assert_eq!(bleeds(&sim), [[1, 1], [2, 1]]);
}

#[test]
fn on_the_ground_the_autopilot_is_off_and_the_probes_are_warm_for_the_take_off_only() {
    let told = |burns: bool, stands: bool| {
        let mut sim = sim(burns, stands);
        for (name, value) in [("AUTOPILOT MASTER", 0.0), ("PITOT HEAT SWITCH:1", 1.0), ("PITOT HEAT SWITCH:2", 0.0)] {
            sim.given.insert(name.into(), value);
        }
        sim.given.insert("PITOT HEAT SWITCH:3".into(), 0.0);
        let mut running = Running::new(&mut sim);
        running.update(&mut sim, 0.05);
        sim.given.insert("AUTOPILOT MASTER".into(), 1.0);
        running.update(&mut sim, 0.05);
        let of = |wanted: &str| {
            let events = sim.events.iter().filter(|(name, _)| name == wanted);
            events.map(|(_, values)| values.clone()).collect::<Vec<_>>()
        };
        // the guidance, which takes the autopilot over, may say it a second time
        (of("PITOT_HEAT_TOGGLE"), !of("AUTOPILOT_OFF").is_empty())
    };
    assert_eq!(told(true, true), (vec![vec![2], vec![3]], true));
    assert_eq!(told(false, true), (vec![vec![1]], true));
    // in the air, one that comes on counts as a press of our button: the tests of the guidance
    assert_eq!(told(true, false).0, vec![vec![2], vec![3]]);
}

#[test]
fn in_the_air_autofeather_is_off_whatever_the_flight_before_has_left() {
    let mut sim = sim(true, false);
    for name in ["CONDITION_L", "CONDITION_R", "NWS", "FEATHER_AUTO"] {
        sim.own.insert(format!("DO328_{name}"), 1.0);
    }
    let mut running = Running::new(&mut sim);
    (0..20).for_each(|_| running.update(&mut sim, 0.05));
    stand(&sim, 2);
    assert_eq!(bleeds(&sim).len(), 2, "told once");
}

#[test]
fn the_cockpit_leaves_these_switches_to_the_module() {
    let cockpit = include_str!("../../../../data/cockpit-controls.json");
    for (name, _) in PLACES {
        assert!(cockpit.contains(&format!("\"CTL_{name}\"")), "{name} is no control of the cockpit");
        let row = cockpit.lines().find(|line| line.trim_start().starts_with(&format!("\"{name}\": {{")));
        let starts = cockpit.lines().any(|line| line.contains(&format!("\"CTL_{name}\"")) && line.contains("\"rest\""))
            || row.is_some_and(|row| row.contains("\"start\""));
        assert!(!starts || row.is_some_and(|row| row.contains("\"placed\": true")), "{name} starts in both");
    }
}

#[test]
fn a_flight_from_the_runway_whose_wheels_still_hang_above_it_is_ready_for_the_take_off() {
    let mut sim = sim(false, false);
    sim.given.insert("RADIO HEIGHT".into(), 8.0);
    sim.given.insert("AMBIENT PRESSURE".into(), 1013.0);
    let mut running = Running::new(&mut sim);
    (0..20).for_each(|_| running.update(&mut sim, 0.05));
    set(&mut sim, true);
    sim.given.insert("AMBIENT PRESSURE".into(), 940.0);
    (0..20).for_each(|_| running.update(&mut sim, 0.05));
    stand(&sim, 1);
    assert!(sim.own["DO328_CABIN_PSI"].abs() < 0.05, "the cabin stands at the height of the field");
}
