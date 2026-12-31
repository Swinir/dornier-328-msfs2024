//! The switches go in, the orders to the simulator and the emergency lights come out.
use crate::tests::Scene;

const BELT: (&str, &str) = ("CABIN SEATBELTS ALERT SWITCH", "CABIN_SEATBELTS_ALERT_SWITCH_TOGGLE");
const SMOKE: (&str, &str) = ("CABIN NO SMOKING ALERT SWITCH", "CABIN_NO_SMOKING_ALERT_SWITCH_TOGGLE");

/// How often the simulator was told an event.
fn told(scene: &Scene, event: &str) -> usize {
    scene.sim.events.iter().filter(|one| one.0 == event).count()
}

/// Whether the module turns a dark sign over, with its switch and the gear like this and its breaker in or out.
fn turned((name, event): (&str, &str), switch: f64, gear: f64, breaker: f64) -> bool {
    let ours = if name == BELT.0 { "SIGN_SEAT_BELT" } else { "SIGN_NO_SMOKING" };
    let parts = ["GEAR HANDLE POSITION", "GEAR CENTER POSITION", "GEAR LEFT POSITION", "GEAR RIGHT POSITION"];
    let scene = Scene::cruise().give(&parts.map(|part| (part, gear))).give(&[(name, 0.0)]);
    let scene = scene.set(&[("BREAKER_WALL_L_K8", breaker)]).start().run(3.0);
    // the simulator of the tests never answers, so the module asks again after a second
    let mut scene = scene.set(&[(ours, 0.0)]).run(1.5);
    scene.sim.events.clear();
    told(&scene.set(&[(ours, switch)]).run(0.5), event) == 1
}

#[test]
fn a_sign_follows_its_switch_and_at_auto_the_gear() {
    for sign in [BELT, SMOKE] {
        assert!(turned(sign, 1.0, 1.0, 0.0) && !turned(sign, 1.0, 0.0, 0.0), "AUTO follows the gear");
        assert!(turned(sign, 2.0, 0.0, 0.0) && !turned(sign, 0.0, 1.0, 0.0));
        assert!(!turned(sign, 2.0, 1.0, 1.0), "without its breaker it is dark");
    }
}

#[test]
fn a_sign_is_told_once_and_not_again_while_it_is_right() {
    let scene = Scene::cruise().give(&[(BELT.0, 0.0)]).start().run(3.0);
    let scene = scene.set(&[("SIGN_SEAT_BELT", 2.0)]).run(0.05).give(&[(BELT.0, 1.0)]).run(20.0);
    assert_eq!(told(&scene, BELT.1), 1);
}

#[test]
fn the_ceiling_lamp_at_timer_goes_out_after_four_minutes_and_at_on_it_stays() {
    let after = |place: f64| {
        let scene = Scene::cruise().set(&[("LIGHT_COCKPIT", place)]).start().run(238.0);
        let early = told(&scene, "CABIN_LIGHTS_SET");
        let scene = scene.run(10.0);
        (early, scene.sim.events.iter().filter(|one| one.0 == "CABIN_LIGHTS_SET").cloned().collect::<Vec<_>>())
    };
    assert_eq!(after(0.0), (0, vec![("CABIN_LIGHTS_SET".into(), vec![0, 2])]));
    assert_eq!((after(1.0), after(2.0)), ((0, vec![]), (0, vec![])));
}

#[test]
fn the_emergency_lights_at_arm_wait_for_both_buses_to_die() {
    let scene = Scene::cruise().start().run(5.0).set(&[("EMERGENCY_LIGHTS", 1.0)]).run(1.0);
    assert_eq!(scene.own("EMERGENCY_LIGHTS_LIT"), 0.0);
    let scene = scene.set(&[("ELEC_NON_ESS_1", 1.0)]).run(2.0);
    assert_eq!(scene.own("EMERGENCY_LIGHTS_LIT"), 0.0, "one bus is left");
    let scene = scene.set(&[("ELEC_NON_ESS_2", 1.0)]).run(2.0);
    assert_eq!(scene.own("EMERGENCY_LIGHTS_LIT"), 1.0);
    let scene = scene.set(&[("EMERGENCY_LIGHTS", 0.0)]).run(1.0);
    assert_eq!(scene.own("EMERGENCY_LIGHTS_LIT"), 0.0);
}
