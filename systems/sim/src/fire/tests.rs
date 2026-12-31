//! The panel's buttons and switches go in; the words in them, the bell and the valves come out.
use crate::tests::Scene;

fn all<const N: usize>(scene: &Scene, names: [&str; N]) -> [f64; N] {
    names.map(|name| scene.own(name))
}

fn quiet() -> Scene {
    Scene::cruise().start().run(30.0).set(&[("MASTER_PRESSED", 1.0)]).run(0.1)
}

#[test]
fn an_engine_fire_flown_by_the_drill() {
    let scene = quiet().set(&[("FAIL_FIRE_ENG_LH", 1.0)]).run(3.0);
    assert_eq!(
        all(&scene, ["ENG_FIRE_LH", "WARN_LH_FIRE_LH_ENG_FIRE", "SOUND_FIRE_BELL", "ENG_FIRE_RH"]),
        [1., 1., 1., 0.]
    );
    // without the button out a bottle does nothing
    let scene = scene.set(&[("FIRE_BOTTLE_1_LH", 1.0)]).run(1.0);
    assert_eq!(all(&scene, ["FIRE_BOTTLE_1_LH", "FIRE_BOTTLE_1_LH_DIS", "FIRE_BOTTLE_1_LH_SQUIB"]), [0.0; 3]);
    let scene = scene.set(&[("CONDITION_L", 0.0), ("FIRE_LH", 1.0)]).run(10.0);
    assert_eq!(
        all(&scene, ["FIRE_BOTTLE_1_LH_SQUIB", "FIRE_BOTTLE_2_LH_SQUIB", "FIRE_BOTTLE_1_RH_SQUIB"]),
        [1.0, 1.0, 0.0]
    );
    let scene = scene.set(&[("FIRE_BOTTLE_1_LH", 1.0)]).run(30.0).set(&[("FIRE_BOTTLE_2_LH", 1.0)]).run(30.0);
    assert_eq!(
        all(&scene, ["FIRE_BOTTLE_1_LH_DIS", "FIRE_BOTTLE_2_LH_DIS", "FIRE_BOTTLE_2_LH_SQUIB"]),
        [1.0, 1.0, 0.0]
    );
    assert_eq!(scene.own("WARN_LH_FIRE_LH_ENG_FIRE"), scene.own("ENG_FIRE_LH"));
    let repaired = scene.set(&[("FAIL_FIRE_ENG_LH", 0.0)]).run(30.0);
    assert_eq!(all(&repaired, ["ENG_FIRE_LH", "WARN_LH_FIRE_LH_ENG_FIRE", "FIRE_BOTTLE_1_LH_DIS"]), [0.0; 3]);
}

#[test]
fn the_simulator_is_told_when_its_fire_is_out() {
    let told = |scene: &Scene| scene.sim.events.iter().filter(|(event, _)| event == "EXTINGUISH_ENGINE_FIRE").count();
    let mut scene = quiet().give(&[("ENG ON FIRE:2", 1.0)]).run(3.0);
    assert_eq!((scene.own("ENG_FIRE_RH"), told(&scene)), (1.0, 0));
    scene = scene.set(&[("CONDITION_R", 0.0), ("FIRE_RH", 1.0)]).run(10.0);
    scene = scene.set(&[("FIRE_BOTTLE_1_RH", 1.0)]).run(1.0).set(&[("FIRE_BOTTLE_2_RH", 1.0)]).run(1.0);
    let out = scene.own("ENG_FIRE_RH") == 0.0;
    assert_eq!(told(&scene) > 0, out);
    assert!(scene.sim.events.iter().all(|(event, values)| event != "EXTINGUISH_ENGINE_FIRE" || values == &[12]));
}

#[test]
fn the_tests_of_the_panel() {
    let scene = quiet().set(&[("FIRE_TEST_LH", 0.0)]).run(1.0);
    assert_eq!(all(&scene, ["FIRE_LOOP_LH_LOOP", "FIRE_BOTTLE_1_LH_AGN", "FIRE_ALARM_LH"]), [1.0, 1.0, 0.0]);
    let scene = scene.set(&[("FIRE_TEST_LH", 2.0)]).run(1.0);
    assert_eq!(all(&scene, ["FIRE_LOOP_LH_LOOP", "FIRE_BOTTLE_2_LH_SQUIB", "FIRE_ALARM_LH"]), [0.0, 1.0, 1.0]);
    // before the cockpit has put the switch to OFF it is no test
    let new = Scene::cruise().set(&[("FIRE_TEST_APU", 0.0)]).start().run(2.0);
    assert_eq!(new.own("FIRE_LOOP_APU_LOOP"), 0.0);
}

/// Operating manual volume 2, PDF page 317.
#[test]
fn the_fuel_stays_shut_until_the_condition_lever_was_at_fuel_off() {
    let shut = |scene: &Scene| scene.own("FUEL_FLOW_LH_BAR") == 0.0;
    let scene = quiet();
    assert!(!shut(&scene));
    let scene = scene.set(&[("FIRE_LH", 1.0)]).run(10.0);
    assert!(shut(&scene));
    let scene = scene.set(&[("FIRE_LH", 0.0)]).run(10.0);
    assert!(shut(&scene));
    let scene = scene.set(&[("CONDITION_L", 0.0)]).run(1.0).set(&[("CONDITION_L", 39.5)]).run(10.0);
    assert!(!shut(&scene));
}
