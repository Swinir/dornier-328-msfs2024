//! The brakes without their anti-skid system, the steering's failures and the switches of the gear.
use super::*;

/// On the runway with this speed in knots and the pedals down, for a second.
fn braked(rolling: f64, pedals: f64, skid: bool, faults: Faults) -> Scene {
    let mut scene = Scene::ready();
    scene.faults = faults;
    scene.with(|now| (now.rolling, now.pedals, now.skid) = (rolling, [pedals; 2], skid)).run(1.0)
}

/// The handbook, PDF page 188: brake with caution, or the wheels lock.
#[test]
fn without_anti_skid_hard_braking_locks_the_wheels() {
    let mut failed = Faults::default();
    failed.set(Fault::AntiSkid, true);
    for (skid, faults) in [(true, failed), (false, Faults::default())] {
        assert_eq!(braked(100.0, 1.0, skid, faults).now.brakes.limits(), [0.5; 2]);
        assert!(!braked(100.0, 0.4, skid, faults).now.brakes.locked[0], "light braking is safe");
        assert!(!braked(60.0, 0.7, skid, faults).now.brakes.locked[0], "moderate braking under 80 kt too");
        assert!(!braked(5.0, 1.0, skid, faults).now.brakes.locked[0]);
        let slid = braked(100.0, 1.0, skid, faults).with(|now| now.pedals = [0.5, 0.3]).run(0.5);
        assert_eq!(slid.now.brakes.locked, [true, false], "only a pedal that is let go frees its wheels");
        assert!(slid.now.brakes.heat.discs[0] < 16.0, "a wheel that slides does not warm its brake");
    }
    let whole = braked(100.0, 1.0, true, Faults::default());
    assert!(whole.now.brakes.limits() == [1.0; 2] && whole.now.brakes.heat.trend[0] > 10.0);
}

#[test]
fn the_steering_has_two_more_ways_to_fail() {
    let on = Scene::ready().run(5.0);
    assert!(on.now.gear.steering == 1.0 && !on.now.gear.bypass_failed && !on.now.gear.start_failed);
    let mut stuck = Scene::ready();
    stuck.faults.set(Fault::SteeringBypass, true);
    let stuck = stuck.with(|now| now.steering = false).run(5.0);
    assert!(stuck.now.gear.bypass_failed && stuck.now.gear.steering == 1.0, "it steers with the button out");
    let mut asleep = Scene::ready();
    asleep.faults.set(Fault::SteeringStart, true);
    let asleep = asleep.run(1.0);
    assert!(asleep.now.gear.start_failed && asleep.now.gear.steering == 0.0 && !asleep.now.gear.steering_failed);
    assert!(!asleep.with(|now| now.steering = false).run(1.0).now.gear.start_failed);
}

#[test]
fn the_gears_proximity_switches_count_with_those_of_the_levels() {
    let mut scene = Scene::ready();
    scene.faults.set(Fault::ProxiWeight, true);
    let mut scene = scene.run(1.0);
    assert_eq!((scene.now.notes.switches, scene.now.notes.proximity), (1, [false, false, true, false]));
    scene.faults.set(Fault::ProxiB, true);
    let scene = scene.run(1.0);
    assert_eq!((scene.now.notes.switches, scene.now.notes.proximity), (2, [true, false, true, false]));
}

#[test]
fn a_probe_that_is_dead_tells_so() {
    let mut scene = Scene::ready();
    scene.faults.set(Fault::BrakeProbe3, true);
    assert_eq!(scene.run(1.0).now.brakes.heat.dead, [false, false, true, false]);
}
