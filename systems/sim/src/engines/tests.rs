//! A start and a flight with a simulator of made-up values.
use super::*;
use crate::vars::Fake;
use crate::{Running, vars};

/// The simulator with both engines standing, or running at this NH.
fn sim(runs: bool) -> Fake {
    let mut sim = Fake::default();
    for n in 1..=2 {
        for (name, _) in GIVEN {
            sim.given.insert(format!("{name}:{n}"), 0.0);
        }
        for name in ["ELECTRICAL MASTER BATTERY", "ELECTRICAL GENERATOR SWITCH", "GENERAL ENG FUEL VALVE"] {
            sim.given.insert(format!("{name}:{n}"), 1.0);
        }
        for name in ["TURB ENG COMMANDED N1", "PROP BETA FORCED POSITION"] {
            sim.given.insert(format!("{name}:{n}"), 0.0);
        }
        for name in ["TURB ENG COMMANDED N1 OVERRIDE ACTIVE", "PROP BETA FORCED ACTIVE"] {
            sim.given.insert(format!("{name}:{n}"), 0.0);
        }
        if runs {
            for (name, value) in [
                ("GENERAL ENG COMBUSTION", 1.0),
                ("TURB ENG CONDITION LEVER POSITION", 2.0),
                ("TURB ENG N1", 95.0),
                ("PROP MAX RPM PERCENT", 81.0),
                ("PROP BETA", 35.0),
                ("GENERAL ENG THROTTLE LEVER POSITION", 80.0),
                ("TURB ENG ITT", 700.0),
            ] {
                sim.given.insert(format!("{name}:{n}"), value);
            }
        }
    }
    // the fuel system: half full tanks, crossfeed off
    sim.given.extend((1..=6).map(|n| (format!("FUELSYSTEM TANK QUANTITY:{n}"), 28.0)));
    sim.own.insert("DO328_FUEL_XFEED".into(), 1.0);
    sim.given.insert("SIM ON GROUND".into(), f64::from(u8::from(!runs)));
    sim.given.insert("AMBIENT TEMPERATURE".into(), 15.0);
    sim.own.insert("DO328_ELEC_TRU".into(), 1.0);
    for name in HELD.into_iter().chain(["TEST_FI_LH", "TEST_FI_RH", "START_SELECTOR_LH", "START_SELECTOR_RH"]) {
        sim.own.insert(format!("DO328_{name}"), 1.0);
    }
    sim
}

/// Lets it run, with a simulator that obeys the events for its first engine at once.
fn run(running: &mut Running, sim: &mut Fake, seconds: f64) {
    for _ in 0..(seconds * 20.0).round() as u32 {
        running.update(sim, 0.05);
        for (event, values) in std::mem::take(&mut sim.events) {
            let mut set = |name: &str, value: f64| sim.given.insert(format!("{name}:1"), value);
            match event.as_str() {
                "STARTER1_SET" => set("GENERAL ENG STARTER", f64::from(values[0])),
                "TURBINE_IGNITION_SWITCH_SET1" => set("TURB ENG IGNITION SWITCH", f64::from(values[0])),
                "TOGGLE_FEATHER_SWITCH_1" => {
                    let before = sim.given["PROP FEATHER SWITCH:1"];
                    sim.given.insert("PROP FEATHER SWITCH:1".into(), 1.0 - before)
                }
                _ => None,
            };
        }
        let fuel = sim.given["TURB ENG CONDITION LEVER POSITION:1"].min(1.0);
        sim.given.insert("GENERAL ENG COMBUSTION:1".into(), fuel);
    }
}

fn given(sim: &mut Fake, name: &str, value: f64) {
    sim.given.insert(name.into(), value);
}

fn own(sim: &mut vars::Fake, name: &str, value: f64) {
    sim.own.insert(format!("DO328_{name}"), value);
}

#[test]
fn a_start_from_the_cockpit() {
    let mut sim = sim(false);
    let mut running = Running::new(&mut sim);
    run(&mut running, &mut sim, 2.0);
    assert_eq!(sim.given["PROP FEATHER SWITCH:1"], 1.0, "a parked propeller is feathered");
    // the button does what its row in the table of controls says
    given(&mut sim, "GENERAL ENG STARTER:1", 1.0);
    run(&mut running, &mut sim, 0.5);
    assert_eq!(sim.given["GENERAL ENG STARTER:1"], 0.0, "the selector is on OFF");
    own(&mut sim, "FUEL_ELPMP_AUTO_LH", 0.0); // before start: AOM volume 1, PDF page 140
    own(&mut sim, "START_SELECTOR_LH", 0.0);
    given(&mut sim, "GENERAL ENG STARTER:1", 1.0);
    given(&mut sim, "TURB ENG N1:1", 15.0);
    run(&mut running, &mut sim, 1.0);
    assert_eq!((sim.given["GENERAL ENG STARTER:1"], sim.given["TURB ENG IGNITION SWITCH:1"]), (1.0, 1.0));
    assert_eq!((sim.own["DO328_ENGINE_START_LH_START"], sim.own["DO328_ENGINE_START_LH_IG2"]), (1.0, 1.0));
    assert!(sim.own["DO328_GEN_LH_AMPS"] < -100.0, "the electrics pull it");
    own(&mut sim, "CONDITION_L", 19.9);
    run(&mut running, &mut sim, 1.0);
    assert_eq!(sim.given["TURB ENG CONDITION LEVER POSITION:1"], 0.0, "it is not alight yet");
    run(&mut running, &mut sim, 3.0);
    assert_eq!(sim.given["TURB ENG CONDITION LEVER POSITION:1"], 1.0);
    assert!(sim.own["DO328_ENG_ITT_LH"] > 200.0);
    given(&mut sim, "TURB ENG N1:1", 46.0);
    run(&mut running, &mut sim, 1.0);
    assert_eq!((sim.given["GENERAL ENG STARTER:1"], sim.given["TURB ENG IGNITION SWITCH:1"]), (0.0, 0.0));
    assert_eq!(sim.own["DO328_ENGINE_START_LH_START"], 0.0);
}

#[test]
fn a_flight_that_begins_on_the_runway_has_its_alternators_at_once() {
    let online = |sim: &Fake| ["ALT_LH_ONLINE", "ALT_RH_ONLINE"].map(|name| sim.own[&format!("DO328_{name}")]);
    let begin = |feathered: f64, np: f64| {
        let mut sim = sim(true);
        let mut running = Running::new(&mut sim);
        for n in 1..=2 {
            given(&mut sim, &format!("GENERAL ENG COMBUSTION:{n}"), 0.0);
        }
        running.update(&mut sim, 0.05);
        for n in 1..=2 {
            given(&mut sim, &format!("GENERAL ENG COMBUSTION:{n}"), 1.0);
            given(&mut sim, &format!("PROP MAX RPM PERCENT:{n}"), np);
            given(&mut sim, &format!("PROP FEATHER SWITCH:{n}"), feathered);
        }
        for _ in 0..40 {
            running.update(&mut sim, 0.05);
        }
        (sim, running)
    };
    let (mut sim, mut running) = begin(0.0, 13.0);
    assert_eq!(online(&sim), [1.0; 2], "the simulator takes most of a minute to speed them up");
    assert_eq!(online(&begin(1.0, 13.0).0), [0.0; 2], "feathered ones stay as they are");
    // once a propeller has had its own speed, that counts again
    given(&mut sim, "PROP MAX RPM PERCENT:1", 70.0);
    running.update(&mut sim, 0.05);
    given(&mut sim, "PROP MAX RPM PERCENT:1", 13.0);
    for _ in 0..10 {
        running.update(&mut sim, 0.05);
    }
    assert_eq!(online(&sim), [0.0, 1.0]);
    // and an engine that stops takes its alternator with it
    given(&mut sim, "GENERAL ENG COMBUSTION:2", 0.0);
    for _ in 0..10 {
        running.update(&mut sim, 0.05);
    }
    assert_eq!(online(&sim), [0.0; 2]);
}

#[test]
fn a_flight_that_begins_in_the_air_is_left_alone() {
    let mut sim = sim(true);
    // nor do the switches stand at OFF yet, or the levers where the engines are
    HELD.iter().for_each(|name| own(&mut sim, name, 0.0));
    let mut running = Running::new(&mut sim);
    for _ in 0..10 {
        running.update(&mut sim, 0.05);
    }
    HELD.iter().for_each(|name| own(&mut sim, name, 1.0));
    ["CONDITION_L", "CONDITION_R"].iter().for_each(|name| own(&mut sim, name, 100.0));
    for _ in 0..100 {
        running.update(&mut sim, 0.05);
    }
    // only the switches of places.rs and the loudness of the radios
    let known = |name: &str| {
        name == "ENGINE_BLEED_AIR_SOURCE_SET" || crate::audio::ORDERS.iter().any(|(event, ..)| *event == name)
    };
    assert!(sim.events.iter().all(|(name, _)| known(name)), "{:?}", sim.events);
    assert_eq!(sim.given["TURB ENG COMMANDED N1 OVERRIDE ACTIVE:1"], 0.0);
    assert_eq!((sim.own["DO328_ECU_LH_FAIL"], sim.own["DO328_ECU_RH_FAIL"]), (0.0, 0.0));
}

/// Seen in the simulator: the aircraft is loaded cold, a moment later its engines run, with the simulator's own condition
/// levers at cut off and our switches not yet where they belong.
#[test]
fn engines_that_the_simulator_sets_running_are_taken_over() {
    let (mut sim, warm) = (sim(false), sim(true));
    own(&mut sim, "FUEL_XFEED", 0.0);
    let mut running = Running::new(&mut sim);
    run(&mut running, &mut sim, 2.0);
    for (name, &value) in warm.given.iter().filter(|(name, _)| !name.contains("CONDITION LEVER")) {
        given(&mut sim, name, value);
    }
    (1..=2).for_each(|n| given(&mut sim, &format!("TURB ENG N1:{n}"), 50.0));
    given(&mut sim, "SIM ON GROUND", 1.0);
    let mut fed = Vec::new();
    for step in 0..200 {
        if step == 80 {
            own(&mut sim, "FUEL_XFEED", 1.0);
        }
        running.update(&mut sim, 0.05);
        fed.extend((1..=2).map(|n| sim.given[&format!("TURB ENG CONDITION LEVER POSITION:{n}")]));
    }
    assert_eq!(fed, [2.0; 400], "from the first step on");
    assert_eq!(sim.given["TURB ENG CONDITION LEVER POSITION:1"], 2.0);
    assert_eq!((sim.own["DO328_CONDITION_L"], sim.own["DO328_CONDITION_R"]), (100.0, 100.0));
    own(&mut sim, "CONDITION_L", 0.0);
    run(&mut running, &mut sim, 1.0);
    assert_eq!(sim.given["TURB ENG CONDITION LEVER POSITION:1"], 0.0, "from then on the lever counts");
}

#[test]
fn an_engine_that_takes_more_than_it_can_suck_is_cut_and_crossfeed_would_have_kept_it() {
    let cut = |crossfeed: f64| {
        let mut sim = sim(true);
        ["CONDITION_L", "CONDITION_R"].iter().for_each(|name| own(&mut sim, name, 100.0));
        own(&mut sim, "FUEL_XFEED", crossfeed);
        given(&mut sim, "ENG FUEL FLOW PPH:1", 500.0);
        let mut running = Running::new(&mut sim);
        run(&mut running, &mut sim, 5.0);
        assert_eq!(sim.given["TURB ENG CONDITION LEVER POSITION:1"], 2.0);
        for fault in ["FAIL_JETPMP_LH", "FAIL_ELPMP_LH"] {
            own(&mut sim, fault, 1.0);
        }
        run(&mut running, &mut sim, 0.5);
        assert_eq!(sim.given["TURB ENG CONDITION LEVER POSITION:1"], 2.0, "the lines hold some");
        run(&mut running, &mut sim, 5.0);
        assert_eq!(sim.given["TURB ENG CONDITION LEVER POSITION:1"], 2.0, "its own pump is enough for a little");
        given(&mut sim, "ENG FUEL FLOW PPH:1", 1100.0);
        run(&mut running, &mut sim, 5.0);
        sim.given["TURB ENG CONDITION LEVER POSITION:1"]
    };
    // OFF, and LH: the left engine from the right tanks
    assert_eq!((cut(1.0), cut(0.0)), (0.0, 2.0));
}

#[test]
fn a_key_that_cuts_the_fuel_moves_our_lever() {
    let mut sim = sim(true);
    own(&mut sim, "CONDITION_L", 100.0);
    own(&mut sim, "CONDITION_R", 100.0);
    let mut running = Running::new(&mut sim);
    run(&mut running, &mut sim, 1.0);
    given(&mut sim, "TURB ENG CONDITION LEVER POSITION:1", 0.0);
    run(&mut running, &mut sim, 1.0);
    assert_eq!(sim.own["DO328_CONDITION_L"], 0.0);
    assert_eq!(sim.own["DO328_CONDITION_R"], 100.0);
    assert_eq!(sim.given["TURB ENG CONDITION LEVER POSITION:1"], 0.0);
}

#[test]
fn what_it_takes_over_it_gives_back() {
    let mut sim = sim(true);
    own(&mut sim, "CONDITION_L", 50.0);
    own(&mut sim, "CONDITION_R", 50.0);
    let mut running = Running::new(&mut sim);
    run(&mut running, &mut sim, 1.0);
    own(&mut sim, "ECU_LH", 1.0);
    run(&mut running, &mut sim, 1.0);
    assert_eq!(sim.given["TURB ENG COMMANDED N1 OVERRIDE ACTIVE:1"], 1.0);
    assert_eq!(sim.given["TURB ENG COMMANDED N1:1"], 95.0 - 3.2);
    assert_eq!(sim.own["DO328_ECU_LH_FAIL"], 1.0);
    own(&mut sim, "ECU_LH", 0.0);
    run(&mut running, &mut sim, 1.0);
    assert_eq!(sim.given["TURB ENG COMMANDED N1 OVERRIDE ACTIVE:1"], 0.0);
    given(&mut sim, "PROP MAX RPM PERCENT:1", 108.0);
    run(&mut running, &mut sim, 0.5);
    assert!(sim.given["PROP BETA FORCED ACTIVE:1"] == 1.0 && sim.given["PROP BETA FORCED POSITION:1"] > 35.5);
}

#[test]
fn the_feather_button_feathers_and_cold_cross_joins_the_buses() {
    let mut sim = sim(true);
    own(&mut sim, "CONDITION_L", 50.0);
    own(&mut sim, "CONDITION_R", 50.0);
    let mut running = Running::new(&mut sim);
    run(&mut running, &mut sim, 1.0);
    own(&mut sim, "FEATHER_LH", 1.0);
    run(&mut running, &mut sim, 1.0);
    assert_eq!((sim.given["PROP FEATHER SWITCH:1"], sim.own["DO328_ENG_PROP_PUMP_LH"]), (1.0, 1.0));
    let mut sim = self::sim(false);
    let mut running = Running::new(&mut sim);
    own(&mut sim, "COLD_CROSS", 1.0);
    own(&mut sim, "START_SELECTOR_LH", 0.0);
    given(&mut sim, "ELECTRICAL MASTER BATTERY:1", 0.0);
    run(&mut running, &mut sim, 1.0);
    given(&mut sim, "ELECTRICAL MASTER BATTERY:1", 1.0);
    given(&mut sim, "GENERAL ENG STARTER:1", 1.0);
    run(&mut running, &mut sim, 1.0);
    assert_eq!((sim.own["DO328_ELEC_DC_TIE_LEVEL"], sim.own["DO328_ELEC_NON_ESS_1_BAR"]), (1.0, 0.0));
}

#[test]
fn a_simulator_that_does_not_obey_is_told_once_a_second() {
    let mut sim = sim(false);
    let mut running = Running::new(&mut sim);
    (0..60).for_each(|_| running.update(&mut sim, 0.05));
    let feathers = sim.events.iter().filter(|(event, _)| event == "TOGGLE_FEATHER_SWITCH_1").count();
    assert_eq!(feathers, 3);
}

#[test]
fn the_latch_stops_the_power_lever_at_flight_idle_in_the_air() {
    const LEVER: &str = "GENERAL ENG THROTTLE LEVER POSITION:1";
    let mut sim = sim(true);
    let mut running = Running::new(&mut sim);
    let mut after = |sim: &mut Fake, on_ground: f64, asked: f64| {
        given(sim, "SIM ON GROUND", on_ground);
        given(sim, LEVER, asked);
        run(&mut running, sim, 0.5);
        sim.given[LEVER]
    };
    assert_eq!(after(&mut sim, 0.0, 60.0), 60.0);
    assert_eq!(after(&mut sim, 0.0, -20.0), 10.5);
    // on the wheels it goes on, but not into reverse by itself
    assert_eq!(after(&mut sim, 1.0, 10.5), 0.0);
    assert_eq!(after(&mut sim, 1.0, -20.0), -20.0);
    // a lever that was moved up again is where the pilot wants it
    assert_eq!((after(&mut sim, 0.0, 0.0), after(&mut sim, 0.0, 30.0)), (10.5, 30.0));
    assert_eq!(after(&mut sim, 1.0, 30.0), 30.0);
}

/// AOM volume 1, PDF page 156: with the autofeather's TEST buttons held the screens show more than 50 % torque.
#[test]
fn a_held_test_button_shows_torque() {
    let mut sim = sim(false);
    let mut running = Running::new(&mut sim);
    given(&mut sim, "TURB ENG MAX TORQUE PERCENT:1", 4.0);
    own(&mut sim, "FEATHER_TEST_LH", 1.0);
    run(&mut running, &mut sim, 0.5);
    assert!(sim.own["DO328_ENG_TORQUE_LH"] > 50.0);
    own(&mut sim, "FEATHER_TEST_LH", 0.0);
    run(&mut running, &mut sim, 0.5);
    assert_eq!(sim.own["DO328_ENG_TORQUE_LH"], 4.0);
}
