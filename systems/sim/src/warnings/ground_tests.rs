//! The ground proximity warning through the whole module: the simulator's aircraft, the buttons and the breakers go in,
//! the words of the screens and the voice come out.
use crate::tests::Scene;

/// "Too low, gear" and the soft "glideslope": `ground_proximity/voice.rs`.
const TOO_LOW_GEAR: f64 = 5.0;
const GLIDESLOPE: f64 = 8.0;

/// Fail, the red word, the amber one, the voice.
fn seen(scene: &Scene) -> [f64; 4] {
    ["GPWS_FAIL", "GPWS_WARNING", "GPWS_BELOW_GLIDE", "GPWS_VOICE"].map(|name| scene.own(name))
}

/// Level at 2,000 ft over the ground, gear and flaps set for landing, an instrument landing system on receiver 1.
fn approach() -> Scene {
    let legs = ["GEAR HANDLE POSITION", "GEAR CENTER POSITION", "GEAR LEFT POSITION", "GEAR RIGHT POSITION"];
    let flaps = ["TRAILING EDGE FLAPS LEFT ANGLE", "TRAILING EDGE FLAPS RIGHT ANGLE"];
    let scene = Scene::cruise().give(&legs.map(|leg| (leg, 1.0))).give(&flaps.map(|flap| (flap, 20.0))).give(&[
        ("RADIO HEIGHT", 2000.0),
        ("PRESSURE ALTITUDE", 2400.0),
        ("AMBIENT PRESSURE", 930.0),
        ("AIRSPEED INDICATED", 125.0),
        ("AIRSPEED MACH", 0.2),
        ("VERTICAL SPEED", 0.0),
        ("NAV HAS GLIDE SLOPE:1", 1.0),
        ("NAV GS FLAG:1", 1.0),
        ("NAV GSI:1", 0.0),
        ("NAV GLIDE SLOPE ERROR:1", 0.0),
    ]);
    let scene = scene.start().run(40.0);
    assert_eq!(seen(&scene), [0.0; 4]);
    scene
}

/// At this height, once all is said about it.
fn at(scene: Scene, height: f64) -> Scene {
    scene.give(&[("RADIO HEIGHT", height)]).run(20.0)
}

#[test]
fn the_simulator_s_descent_and_height_reach_the_curves() {
    let scene = approach().give(&[("VERTICAL SPEED", -4600.0)]).run(1.0);
    assert_eq!(seen(&scene), [0.0, 1.0, 0.0, 1.0]);
    let scene = scene.give(&[("VERTICAL SPEED", -7000.0)]).run(1.5);
    assert_eq!(seen(&scene), [0.0, 1.0, 0.0, 2.0]);
    let scene = scene.give(&[("VERTICAL SPEED", 0.0)]).run(5.0);
    assert_eq!(seen(&scene), [0.0; 4]);
}

#[test]
fn too_low_without_gear_is_told_and_the_fire_bell_is_more_important() {
    let up = [("GEAR HANDLE POSITION", 0.0), ("GEAR LEFT POSITION", 0.0)];
    let scene = at(approach(), 520.0).give(&up).run(1.0);
    assert_eq!(seen(&scene), [0.0; 4]);
    let burns = |scene: Scene, there: f64| scene.give(&[("ENG ON FIRE:1", there)]);
    let scene = burns(scene.give(&[("RADIO HEIGHT", 480.0)]), 1.0).run(10.0);
    assert_eq!((seen(&scene)[..2].to_vec(), scene.own("SOUND_FIRE_BELL")), (vec![0.0, 1.0], 1.0));
    assert_eq!(scene.own("GPWS_VOICE"), 0.0);
    let scene = scene.set(&[("MASTER_PRESSED", 1.0)]).run(0.5);
    assert_eq!((scene.own("GPWS_VOICE"), scene.own("SOUND_FIRE_BELL")), (TOO_LOW_GEAR, 0.0));
    // it does not hang on the tone generators
    let tones = [("BREAKER_A17", 1.0), ("BREAKER_WALL_R_N2", 1.0)];
    let scene = at(approach(), 520.0).give(&up).set(&tones).run(1.0).give(&[("RADIO HEIGHT", 480.0)]).run(0.4);
    assert_eq!(scene.own("GPWS_VOICE"), 11.0, "the call goes first, as nothing counts as wrong yet");
    let scene = scene.run(1.6);
    assert_eq!(scene.own("GPWS_VOICE"), TOO_LOW_GEAR);
}

#[test]
fn below_the_glide_slope_either_button_cancels_and_both_show_it() {
    let low = |scene: Scene| at(scene, 600.0).give(&[("NAV GSI:1", -90.0)]).run(1.0);
    assert_eq!(seen(&low(approach())), [0.0, 0.0, 1.0, GLIDESLOPE]);
    let high = at(approach(), 600.0).give(&[("NAV GSI:1", 90.0)]).run(1.0);
    assert_eq!(seen(&high), [0.0; 4], "too high");
    for button in ["GS_CNCL_L", "GS_CNCL_R"] {
        let scene = low(approach()).set(&[(button, 1.0)]).run(3.0);
        assert_eq!((seen(&scene), scene.own("GS_CNCL_L"), scene.own("GS_CNCL_R")), ([0.0; 4], 1.0, 1.0));
        let again = scene.set(&[(button, 0.0)]).run(1.0);
        assert_eq!((seen(&again)[2], again.own("GS_CNCL_L"), again.own("GS_CNCL_R")), (1.0, 0.0, 0.0));
        let landed = again.set(&[(button, 1.0)]).run(1.0).give(&[("SIM ON GROUND", 1.0)]).run(1.0);
        assert_eq!((landed.own("GS_CNCL_L"), landed.own("GS_CNCL_R")), (0.0, 0.0));
        // without its breaker a button does nothing
        let dead = low(approach()).set(&[("BREAKER_REAR_U3", 1.0), (button, 1.0)]).run(1.0);
        assert_eq!((seen(&dead)[2], dead.own(button)), (1.0, 0.0));
    }
}

#[test]
fn far_below_the_needle_s_end_the_angle_counts() {
    // two dots at 100 ft are beside the hard field, 3.5 dots are in it
    let sags = |degrees| [("NAV GSI:1", -119.0), ("NAV GLIDE SLOPE ERROR:1", degrees)];
    let voice = |degrees| at(approach(), 100.0).give(&sags(degrees)).run(1.0).own("GPWS_VOICE");
    assert_eq!((voice(0.7), voice(1.2), voice(-1.2)), (8.0, 9.0, 9.0));
}

#[test]
fn the_flaps_button_and_its_lamp_hang_on_a_breaker() {
    let flat = [("TRAILING EDGE FLAPS LEFT ANGLE", 12.0), ("TRAILING EDGE FLAPS RIGHT ANGLE", 12.0)];
    let low = |own: &[(&str, f64)]| {
        at(approach().give(&flat).run(1.0), 160.0).set(own).give(&[("RADIO HEIGHT", 140.0)]).run(1.0)
    };
    let told = |scene: Scene| (scene.own("GPWS_WARNING"), scene.own("GPWS_FLAPS_OVERRIDE"));
    assert_eq!(told(low(&[])), (1.0, 0.0));
    assert_eq!(told(low(&[("FLAPS_OVERRIDE", 1.0)])), (0.0, 1.0));
    assert_eq!(told(low(&[("FLAPS_OVERRIDE", 1.0), ("BREAKER_REAR_U3", 1.0)])), (1.0, 0.0));
}

#[test]
fn it_fails_with_its_power_its_sensors_and_its_computer() {
    let radio = [("BREAKER_B18", 1.0), ("BREAKER_WALL_L_G9", 1.0)];
    let attitude = [("BREAKER_A25", 1.0), ("BREAKER_WALL_L_F1", 1.0)];
    for out in [
        &[("BREAKER_REAR_S5", 1.0)][..],
        &[("BREAKER_A15", 1.0)],
        &[("ELEC_INV_1", 1.0), ("ELEC_AC_TIE", 0.0), ("BREAKER_A22", 1.0), ("BREAKER_WALL_R_M9", 1.0)],
        &[("FAIL_GPWS", 1.0)],
        &[("FAIL_ADC_1", 1.0)],
        &[("FAIL_AHRS_1", 1.0)],
        &[("FAIL_RAD_ALT_1", 1.0)],
        &radio,
        &attitude,
    ] {
        let scene = approach().set(out).give(&[("VERTICAL SPEED", -7000.0)]).run(5.0);
        assert_eq!(seen(&scene), [1.0, 0.0, 0.0, 0.0], "{out:?}");
    }
    for one in [radio[0], radio[1], attitude[0], attitude[1]] {
        assert_eq!(approach().set(&[one]).run(5.0).own("GPWS_FAIL"), 0.0, "{one:?}: the other feed is left");
    }
}

#[test]
fn the_key_on_the_test_menu_tests_it_on_the_ground() {
    let scene = approach().give(&[("SIM ON GROUND", 1.0), ("RADIO HEIGHT", 0.0)]).run(5.0);
    for key in ["TEST_MFD1", "TEST_MFD2"] {
        let scene = approach().give(&[("SIM ON GROUND", 1.0), ("RADIO HEIGHT", 0.0)]).run(5.0);
        let scene = scene.set(&[(key, 5.0)]).run(0.5).set(&[(key, 0.0)]);
        assert_eq!(seen(&scene), [1.0, 0.0, 1.0, GLIDESLOPE]);
        let scene = scene.run(3.0);
        assert_eq!(seen(&scene), [1.0, 1.0, 0.0, 2.0]);
        assert_eq!(seen(&scene.run(5.0)), [0.0; 4]);
    }
    assert_eq!(seen(&scene.set(&[("TEST_MFD1", 4.0)]).run(1.0)), [0.0; 4]);
}

#[test]
fn the_minimum_is_called_at_the_decision_height_of_either_side() {
    for side in ["DH_SET_L", "DH_SET_R"] {
        let scene = at(approach().set(&[(side, 200.0)]), 210.0).give(&[("RADIO HEIGHT", 199.0)]).run(0.2);
        assert_eq!(scene.own("GPWS_VOICE"), 12.0);
    }
}

/// Without recordings the gear horn is all that the crew hears: issue #85.
#[test]
fn a_voice_that_has_no_recording_silences_nothing() {
    let up = [("GEAR HANDLE POSITION", 0.0), ("GEAR LEFT POSITION", 0.0), ("RADIO HEIGHT", 480.0)];
    let idle = (1..=2).map(|n| (format!("GENERAL ENG THROTTLE LEVER POSITION:{n}"), 10.0)).collect::<Vec<_>>();
    let idle: Vec<_> = idle.iter().map(|(name, value)| (name.as_str(), *value)).collect();
    let mut scene = at(approach(), 520.0).give(&up).give(&idle).run(0.5);
    let mut both = 0;
    for _ in 0..40 {
        scene = scene.run(0.1);
        both += u32::from(scene.own("GPWS_VOICE") > 0.0 && scene.own("SOUND_GEAR_HORN") > 0.0);
    }
    assert!(both > 5, "{both}");
}
