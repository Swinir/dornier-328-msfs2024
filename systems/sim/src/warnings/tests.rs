//! The simulator's aircraft and our switches go in; lamps, sounds and the screens' values come out.
use crate::tests::Scene;

const FIRES: [(&str, &str, &str, &str); 3] = [
    ("ENG ON FIRE:1", "FIRE_TEST_LH", "BREAKER_C17", "WARN_LH_FIRE_LH_ENG_FIRE"),
    ("ENG ON FIRE:2", "FIRE_TEST_RH", "BREAKER_C21", "WARN_RH_FIRE_RH_ENG_FIRE"),
    ("APU ON FIRE DETECTED", "FIRE_TEST_APU", "BREAKER_C19", "WARN_OXYGEN_LOWER_APU_FIRE"),
];

/// In cruise with everything seen and answered.
fn quiet() -> Scene {
    let scene = Scene::cruise().start().run(30.0).set(&[("MASTER_PRESSED", 1.0)]).run(0.1);
    assert_eq!(on(&scene), [""; 0]);
    scene
}

/// Every red word, sound and lamp of ours that is on.
fn on(scene: &Scene) -> Vec<&str> {
    let ours = |name: &str| {
        ["WARN_", "SOUND_", "MASTER_WARNING", "LAMP_GEAR", "TO_CONF_", "SHAKER"].iter().any(|one| name.starts_with(one))
    };
    let names = scene.sim.own.iter().filter_map(|(name, value)| Some((name.strip_prefix("DO328_")?, *value)));
    names.filter(|(name, value)| ours(name) && *value > 0.0).map(|(name, _)| name).collect()
}

/// Parked without power, as an evening's last crew leaves it.
fn cold() -> Scene {
    let mut scene = Scene::cruise().give(&[
        ("SIM ON GROUND", 1.0),
        ("AIRSPEED INDICATED", 0.0),
        ("AIRSPEED MACH", 0.0),
        ("RADIO HEIGHT", 0.0),
        ("BRAKE PARKING POSITION", 1.0),
        ("AMBIENT PRESSURE", 1013.0),
        ("GEAR HANDLE POSITION", 1.0),
        ("GEAR CENTER POSITION", 1.0),
        ("GEAR LEFT POSITION", 1.0),
        ("GEAR RIGHT POSITION", 1.0),
    ]);
    for name in ["ELECTRICAL MASTER BATTERY", "ELECTRICAL GENERATOR SWITCH", "TURB ENG N1", "PROP MAX RPM PERCENT"]
        .into_iter()
        .chain(["GENERAL ENG COMBUSTION", "GENERAL ENG THROTTLE LEVER POSITION", "TURB ENG MAX TORQUE PERCENT"])
    {
        scene.sim.given.extend((1..=2).map(|n| (format!("{name}:{n}"), 0.0)));
    }
    scene
}

#[test]
fn a_cold_aircraft_without_power_is_silent_and_one_on_its_battery_tells_the_oil_pressure() {
    let scene =
        cold().start().run(20.0).set(&[("LAMP_TEST", 1.0), ("GEAR_LAMP_TEST", 1.0), ("NEW_CAUTION", 1.0)]).run(1.0);
    assert!(!on(&scene).iter().any(|name| name.starts_with("SOUND") || name.starts_with("MASTER")), "{:?}", on(&scene));
    assert_eq!((scene.own("POWER_WARN_PANEL"), scene.own("NEW_CAUTION")), (0.0, 0.0));
    let scene = scene.set(&[("LAMP_TEST", 0.0), ("GEAR_LAMP_TEST", 0.0)]).run(1.0);
    let scene = scene.give(&[("ELECTRICAL MASTER BATTERY:1", 1.0), ("ELECTRICAL MASTER BATTERY:2", 1.0)]).run(1.0);
    let seen = on(&scene);
    for name in ["WARN_L_OIL_PRS_L_OIL_PRS", "WARN_R_OIL_PRS_R_OIL_PRS", "MASTER_WARNING", "SOUND_TRIPLE_CHIME"] {
        assert!(seen.contains(&name), "{name}: {seen:?}");
    }
    assert!(!seen.contains(&"LAMP_GEAR_LEVER") && !seen.iter().any(|name| name.starts_with("TO_CONF")));
}

#[test]
fn a_fire_and_its_test_have_word_flash_and_bell_but_not_without_the_breaker() {
    for (fire, test, breaker, word) in FIRES {
        let mut wanted = vec!["MASTER_WARNING", "SOUND_FIRE_BELL", word];
        wanted.sort_unstable();
        let scene = quiet().give(&[(fire, 1.0)]).run(3.0);
        assert_eq!(on(&scene), wanted);
        let scene = scene.set(&[("MASTER_PRESSED", 1.0)]).run(1.0);
        assert_eq!((on(&scene), scene.own("MASTER_PRESSED")), (vec![word], 0.0));
        assert_eq!(on(&quiet().set(&[(test, 2.0)]).run(1.0)), wanted);
        assert_eq!(on(&quiet().set(&[(test, 0.0)]).run(1.0)), [""; 0]);
        assert_eq!(on(&quiet().set(&[(breaker, 1.0), (test, 2.0)]).give(&[(fire, 1.0)]).run(3.0)), [""; 0]);
    }
}

#[test]
fn doors_and_dark_displays_light_their_words() {
    let scene = lined_up().give(&[("INTERACTIVE POINT OPEN:1", 30.0)]).run(1.0);
    assert_eq!(on(&scene), ["MASTER_WARNING", "SOUND_TRIPLE_CHIME", "WARN_DOORS_DOORS"]);
    let scene = quiet().set(&[("BREAKER_A11", 1.0)]).run(1.0);
    assert_eq!(on(&scene), [""; 0]);
    let scene = scene.set(&[("BREAKER_A27", 1.0)]).run(1.0);
    assert_eq!(on(&scene), ["MASTER_WARNING", "SOUND_TRIPLE_CHIME", "WARN_LAV_FIRE_PFD"]);
}

#[test]
fn a_word_of_another_system_counts_too() {
    let scene = quiet().set(&[("OXY_PAX_SUPPLY", 0.0), ("BREAKER_A17", 1.0)]).give(&[("ENG ON FIRE:1", 1.0)]).run(3.0);
    assert!(on(&scene).contains(&"SOUND_FIRE_BELL"), "the second tone generator is left");
    let scene = scene.set(&[("BREAKER_WALL_R_N2", 1.0)]).run(1.0);
    assert_eq!(on(&scene), ["MASTER_WARNING", "WARN_LH_FIRE_LH_ENG_FIRE"]);
    // a cabin at 25,000 ft without packs
    let scene = quiet().set(&[("AIR_PACK_LH", 1.0), ("AIR_PACK_RH", 1.0)]).give(&[("PRESSURIZATION DUMP SWITCH", 1.0)]);
    let mut scene = scene;
    for _ in 0..90 {
        scene = scene.run(10.0);
        if scene.own("WARN_CAB_ALT_CAB_ALT") > 0.0 {
            break;
        }
    }
    assert_eq!((scene.own("WARN_CAB_ALT_CAB_ALT"), scene.own("MASTER_WARNING")), (1.0, 1.0));
}

/// Lined up, everything right.
fn lined_up() -> Scene {
    let scene = Scene::cruise().give(&[
        ("SIM ON GROUND", 1.0),
        ("AIRSPEED INDICATED", 0.0),
        ("AIRSPEED MACH", 0.0),
        ("RADIO HEIGHT", 0.0),
        ("AMBIENT PRESSURE", 1013.0),
        ("TRAILING EDGE FLAPS LEFT ANGLE", 12.0),
        ("TRAILING EDGE FLAPS RIGHT ANGLE", 12.0),
        ("GENERAL ENG THROTTLE LEVER POSITION:1", 15.0),
        ("GENERAL ENG THROTTLE LEVER POSITION:2", 15.0),
        ("GEAR HANDLE POSITION", 1.0),
        ("GEAR CENTER POSITION", 1.0),
        ("GEAR LEFT POSITION", 1.0),
        ("GEAR RIGHT POSITION", 1.0),
    ]);
    let scene = scene.start().run(5.0);
    scene.set(&[("CONDITION_L", 100.0), ("CONDITION_R", 100.0), ("FEATHER_AUTO", 1.0)]).run(25.0)
}

#[test]
fn the_take_off_configuration_tells_the_screens_what_is_wrong() {
    let test = [("TEST_TO_CONF", 1.0)];
    assert_eq!(on(&lined_up().set(&test).run(1.0)), [""; 0]);
    for (name, value, item) in [
        ("TRAILING EDGE FLAPS RIGHT ANGLE", 20.0, "TO_CONF_FLAPS"),
        ("ELEVATOR TRIM PCT EX2", 80.0, "TO_CONF_TRIM"),
        ("ELEVATOR TRIM PCT EX2", -10.0, "TO_CONF_TRIM"),
        ("BRAKE PARKING POSITION", 1.0, "TO_CONF_BRAKE"),
    ] {
        let scene = lined_up().give(&[(name, value)]).run(0.2);
        assert_eq!(on(&scene), [""; 0], "{name}: nobody asks yet");
        let wanted = ["MASTER_WARNING", "SOUND_TAKEOFF_HORN", item, "WARN_TO_CONF_T_O_CONF"];
        assert_eq!(on(&scene.set(&test).run(0.2)), wanted);
        let levers = ["GENERAL ENG THROTTLE LEVER POSITION:1", "GENERAL ENG THROTTLE LEVER POSITION:2"];
        assert_eq!(on(&lined_up().give(&[(name, value)]).give(&levers.map(|name| (name, 90.0))).run(0.2)), wanted);
    }
    for (name, value, item) in [("CONDITION_R", 76.7, "TO_CONF_PROPS"), ("FEATHER_AUTO", 0.0, "TO_CONF_FEATHER")] {
        assert!(on(&lined_up().set(&[(name, value)]).set(&test).run(0.2)).contains(&item));
    }
}

#[test]
fn the_gear_horn_flashes_its_lamp_and_the_button_tests_both() {
    let retarded =
        ["GENERAL ENG THROTTLE LEVER POSITION:1", "GENERAL ENG THROTTLE LEVER POSITION:2"].map(|it| (it, 10.5));
    let both = ["LAMP_GEAR_LEVER", "SOUND_GEAR_HORN"];
    // without the ground proximity warning, whose voice would go first
    let scene = quiet().set(&[("BREAKER_REAR_S5", 1.0)]).give(&retarded).run(0.5);
    assert_eq!(on(&scene), [""; 0], "a descent from cruise");
    let scene = scene.give(&[("RADIO HEIGHT", 400.0)]).run(0.5);
    assert_eq!(on(&scene), both);
    let radios = ["BREAKER_B18", "BREAKER_WALL_L_G9", "BREAKER_WALL_R_P5"].map(|breaker| (breaker, 1.0));
    let scene = scene.set(&radios).run(0.5);
    assert_eq!(on(&scene), [""; 0], "no radio height, and 210 kt are fast");
    let scene = scene.give(&[("AIRSPEED INDICATED", 130.0)]).run(0.5);
    assert_eq!(on(&scene), both);
    let legs = ["GEAR HANDLE POSITION", "GEAR CENTER POSITION", "GEAR LEFT POSITION", "GEAR RIGHT POSITION"]
        .map(|leg| (leg, 1.0));
    let scene = scene.give(&legs).run(0.5);
    assert_eq!(on(&scene), [""; 0]);
    assert_eq!(on(&scene.set(&[("GEAR_LAMP_TEST", 1.0)]).run(0.5)), both);
}

#[test]
fn an_amber_message_a_lamp_test_and_a_stall_test_are_heard() {
    let scene = quiet().set(&[("NEW_CAUTION", 1.0)]).run(0.2);
    assert_eq!((on(&scene), scene.own("NEW_CAUTION")), (vec!["SOUND_SINGLE_CHIME"], 0.0));
    let scene = quiet().set(&[("LAMP_TEST", 1.0)]).run(0.5);
    assert_eq!(on(&scene), ["SOUND_TRIPLE_CHIME"]);
    assert_eq!(on(&scene.run(4.0)), ["SOUND_FIRE_BELL"]);
    let scene = lined_up().set(&[("TEST_STALL_LH", 1.0)]).run(1.0);
    assert_eq!((on(&scene), scene.own("PUSHER")), (vec!["SHAKER_LH", "SOUND_STICK_SHAKER"], 0.0));
    let scene = scene.set(&[("TEST_STALL_RH", 1.0)]).run(1.0);
    assert_eq!((on(&scene).len(), scene.own("PUSHER")), (3, 1.0));
    let scene = scene.set(&[("STICK_PUSHER", 1.0)]).run(1.0);
    assert_eq!(scene.own("PUSHER"), 0.0);
}

#[test]
fn the_clock_s_alarm_is_heard_with_power_and_after_the_others() {
    let alarm = [("CLOCK_ALARM_L", 1.0)];
    let scene = quiet().set(&alarm).run(0.5);
    assert_eq!(on(&scene), ["SOUND_CLOCK_ALARM"]);
    assert_eq!(on(&scene.set(&[("LAMP_TEST", 1.0)]).run(0.5)), ["SOUND_TRIPLE_CHIME"]);
    assert_eq!(on(&quiet().set(&alarm).set(&[("BREAKER_A04", 1.0)]).run(0.5)), [""; 0]);
}

#[test]
fn the_button_com_1_hot_gives_the_clearance_head_a_dead_aircraft_s_battery() {
    let scene = cold().start().run(2.0);
    assert_eq!(scene.own("DC_COM1_HOT_VOLTS"), 0.0);
    let scene = scene.set(&[("COM1_HOT", 1.0)]).run(1.0);
    assert!(scene.own("DC_COM1_HOT_VOLTS") > 20.0 && scene.own("DC_ESS_VOLTS") < 1.0);
}

/// AOM volume 2, PDF page 77: the red word is for a switch that has failed too.
#[test]
fn a_broken_door_switch_lights_the_doors_word() {
    let scene = lined_up().set(&[("FAIL_DOOR_SWITCH", 1.0)]).run(1.0);
    assert!(on(&scene).contains(&"WARN_DOORS_DOORS"));
}
