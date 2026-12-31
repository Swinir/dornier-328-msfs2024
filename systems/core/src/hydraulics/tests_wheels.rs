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

/// AOM volume 2, PDF page 672: the two messages come on the ground only, for a system that tells the air there, or that
/// still told the ground 400 ft above the field on the last flight.
#[test]
fn a_weight_system_that_stays_is_found_on_the_ground() {
    let flown = Scene::ready().fail(Fault::Weight1);
    let flown = flown.with(|now| (now.on_ground, now.altitude) = (false, 350.0)).run(1.0);
    let low = flown.with(|now| now.on_ground = true).run(1.0);
    assert_eq!(low.now.weight.inoperative, [false; 2], "it never went over 400 ft");
    let high = low.with(|now| (now.on_ground, now.altitude) = (false, 800.0)).run(1.0);
    assert_eq!((high.now.weight.told, high.now.weight.inoperative), ([true, false], [false; 2]));
    assert!(high.now.notes.proximity[2] && high.now.notes.switches == 1, "two switches that disagree");
    let landed = high.with(|now| now.on_ground = true).run(1.0);
    assert!(landed.now.weight.inoperative == [true, false] && landed.now.weight.stands());

    let air = Scene::cruise().fail(Fault::Weight2).run(1.0).with(|now| now.on_ground = true).run(1.0);
    assert_eq!((air.now.weight.told, air.now.weight.inoperative), ([true, false], [false, true]));
    let mended = air.mend(Fault::Weight2).run(1.0);
    assert_eq!((mended.now.weight.told, mended.now.weight.inoperative), ([true; 2], [false; 2]));
}

/// PDF pages 723 and 728, and the handbook's page 179: anti-skid and steering are switched off for the landing.
#[test]
fn without_weight_on_the_wheels_neither_brakes_nor_steering_work() {
    for fault in [Fault::ProxiWeight, Fault::ProximityUnit, Fault::Weight1] {
        let flight = Scene::cruise().fail(fault).run(1.0).with(|now| (now.on_ground, now.lever_down) = (true, true));
        let landed = flight.with(|now| (now.rolling, now.pedals) = (90.0, [1.0; 2])).run(4.0);
        assert!(landed.now.brakes.withheld && landed.now.brakes.limits() == [0.0; 2], "{fault:?}");
        assert_eq!(landed.now.gear.steering, 0.0, "{fault:?}");
        let braked = landed.with(|now| (now.skid, now.pedals) = (false, [0.4; 2])).run(1.0);
        assert!(!braked.now.brakes.withheld && braked.now.brakes.limits() == [1.0; 2], "{fault:?}");
    }
    let whole = Scene::cruise().with(|now| (now.on_ground, now.lever_down) = (true, true)).run(30.0);
    assert!(!whole.now.brakes.withheld && whole.now.gear.steering == 1.0);
}

/// The handbook, PDF page 172: the unit takes with it what it tells, the normal extension and the priority valve's AUTO.
#[test]
fn a_dead_proximity_unit_says_only_that() {
    let flight = Scene::cruise().fail(Fault::ProximityUnit).fail(Fault::ProxiA).fail(Fault::ProxiLock).run(1.0);
    let notes = &flight.now.notes;
    assert!(notes.unit && notes.switches == 0 && notes.proximity == [false; 4] && notes.quantity_failed == [false; 2]);
    let down = flight.with(|now| now.lever_down = true).run(30.0);
    assert!(down.now.gear.at.iter().all(|&leg| leg < 0.01), "{:?}", down.now.gear.at);
    let again = down.mend(Fault::ProximityUnit).run(30.0);
    assert!(!again.now.notes.unit && again.now.gear.at.iter().all(|&leg| leg > 0.99));
}

/// The gear lever is free once both switches of each leg tell the air: PDF page 719.
#[test]
fn one_system_that_tells_the_ground_locks_the_lever() {
    assert!(Scene::ready().now.weight.locks_lever() && !Scene::cruise().now.weight.locks_lever());
    let stays = Scene::ready().fail(Fault::Weight2).with(|now| now.on_ground = false).run(1.0);
    assert!(stays.now.weight.locks_lever() && !stays.now.weight.stands());
}
