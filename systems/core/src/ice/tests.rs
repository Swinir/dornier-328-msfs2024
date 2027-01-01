//! Scenes from the manuals: the turns of the boots, the heaters, and what each failure shows.
use super::boots::{MIDDLE, SECTIONS};
use super::*;
use crate::air::sky::pressure;
use crate::clock::STEP;
use crate::electrics::breakers::Pulled;
use crate::electrics::{Bus, Electrics};
use crate::faults::Fault;

struct Scene {
    now: Ice,
    inputs: Inputs,
    electrics: Electrics,
    pulled: Pulled,
    faults: Faults,
}

impl Scene {
    /// In flight at 10,000 ft with everything off but the probes, the windshields and the de-icing air.
    fn flight() -> Self {
        let inputs = Inputs {
            bleed: [true; 2],
            windshield: [true; 2],
            probes: [true; 3],
            speed: [92.0; 2],
            propeller: [85.0; 2],
            pressure: pressure(10_000.0),
            outside: -5.0,
            airspeed: 200.0,
            ..Default::default()
        };
        let mut electrics = Electrics::default();
        electrics.volts = electrics.volts.map(|_| 28.0);
        electrics.ac.buses = [115.0; 2];
        Scene { now: Ice::default(), inputs, electrics, pulled: Pulled::default(), faults: Faults::default() }
    }

    fn run(mut self, seconds: f64) -> Self {
        for _ in 0..(seconds / STEP).round() as u32 {
            let power = Power { electrics: &self.electrics, pulled: &self.pulled };
            self.now.step(&self.inputs, power, self.faults, STEP);
        }
        self
    }

    fn with(mut self, change: impl FnOnce(&mut Inputs)) -> Self {
        change(&mut self.inputs);
        self
    }

    fn pull(mut self, places: &[&'static str]) -> Self {
        places.iter().for_each(|place| self.pulled.pull(place));
        self
    }

    fn fail(mut self, fault: Fault) -> Self {
        self.faults.set(fault, true);
        self
    }

    /// Runs and gives, for each section, the tenths of seconds in which it was seen full: first and last.
    fn turns(mut self, seconds: f64) -> (Self, [Vec<(f64, f64)>; SECTIONS]) {
        let mut seen: [Vec<(f64, f64)>; SECTIONS] = Default::default();
        for tenth in 0..(seconds * 10.0) as u32 {
            self = self.run(0.1);
            let now = f64::from(tenth + 1) / 10.0;
            for (section, seen) in self.now.boots.sections.iter().zip(&mut seen) {
                match seen.last_mut() {
                    Some(last) if section.full() && now - last.1 < 0.15 => last.1 = now,
                    _ if section.full() => seen.push((now, now)),
                    _ => {}
                }
            }
        }
        (self, seen)
    }
}

/// AOM volume 2, PDF pages 447 to 450: a section every 10 s, full from about 4 to 6 s after its valve opened.
#[test]
fn the_sections_fill_one_after_the_other() {
    let (scene, seen) = Scene::flight().with(|inputs| inputs.single = true).turns(200.0);
    for (i, seen) in seen.iter().enumerate() {
        assert_eq!(seen.len(), 1, "section {i} fills once: {seen:?}");
        let (from, to) = (seen[0].0 - 10.0 * i as f64, seen[0].1 - 10.0 * i as f64);
        assert!((3.5..4.5).contains(&from) && (5.8..6.5).contains(&to), "section {i}: {from} to {to}");
    }
    assert!(!scene.now.boots.single && !scene.now.airfoil_failed());
}

#[test]
fn the_single_light_shines_until_the_turn_is_over() {
    let scene = Scene::flight().with(|inputs| inputs.single = true).run(45.0);
    assert!(scene.now.boots.single);
    let over = scene.run(2.0);
    assert!(!over.now.boots.single);
    let again = over.with(|inputs| inputs.single = false).run(1.0).with(|inputs| inputs.single = true).run(1.0);
    assert!(again.now.boots.single);
}

/// PDF pages 427 and 442: every 180 s and every 60 s; a new choice begins at once, and it goes before SINGLE.
#[test]
fn the_automatic_turns_repeat() {
    let starts = |cycle: Cycle| {
        let (_, seen) = Scene::flight().with(|inputs| inputs.cycle = cycle).turns(370.0);
        seen[0].iter().map(|turn| turn.0.round()).collect::<Vec<_>>()
    };
    assert_eq!(starts(Cycle::Slow), [4.0, 184.0, 364.0]);
    assert_eq!(starts(Cycle::Fast), [4.0, 64.0, 124.0, 184.0, 244.0, 304.0, 364.0]);
    let single = Scene::flight().with(|inputs| inputs.single = true).run(25.0);
    let (scene, seen) = single.with(|inputs| inputs.cycle = Cycle::Slow).turns(30.0);
    assert!(!scene.now.boots.single && (3.5..4.5).contains(&seen[0][0].0));
    assert!(!scene.with(|inputs| inputs.cycle = Cycle::Off).run(5.0).now.boots.at_work());
}

/// PDF page 971: one engine is enough, and the packs' bleed buttons have no part in it.
#[test]
fn either_engine_fills_all_boots() {
    let one = |bleed: [bool; 2]| {
        let scene = Scene::flight().with(|inputs| (inputs.speed, inputs.cycle) = ([0.0, 92.0], Cycle::Fast));
        scene.with(|inputs| inputs.bleed = bleed).run(50.0)
    };
    let left = one([true, true]);
    assert!(!left.now.airfoil_failed());
    assert_eq!(left.now.weak, [true, false]);
    // MEL, item 30-14: with the button out AIRFOIL DEICE FAIL comes
    assert!(one([true, false]).now.airfoil_failed());
}

#[test]
fn a_boot_that_stays_empty_is_told() {
    let scene = Scene::flight().fail(Fault::BootWing).with(|inputs| inputs.cycle = Cycle::Fast).run(30.0);
    assert!(!scene.now.airfoil_failed(), "its turn has not come yet");
    let scene = scene.run(10.0);
    assert!(scene.now.airfoil_failed() && scene.now.boots.sections[MIDDLE].failed);
    assert!(!scene.with(|inputs| inputs.cycle = Cycle::Off).run(1.0).now.airfoil_failed());
}

/// Breakers: PDF page 295. MEL, items 30-12 and 30-15: what comes when they are pulled.
#[test]
fn each_timer_has_its_breaker() {
    let slow = Scene::flight().pull(&["E6"]).with(|inputs| inputs.cycle = Cycle::Slow).run(1.0);
    assert!(slow.now.boots.timer_failed && slow.now.airfoil_failed());
    let single = slow.with(|inputs| (inputs.cycle, inputs.single) = (Cycle::Off, true)).run(5.0);
    assert!(!single.now.boots.timer_failed && single.now.boots.single);
    assert!(single.pull(&["E20"]).run(1.0).now.boots.timer_failed);
    let intake = Scene::flight().pull(&["E10"]).with(|inputs| inputs.intake = [true; 2]).run(1.0);
    assert_eq!([0, 1].map(|i| intake.now.intake_failed(i)), [true, false]);
    let blind = Scene::flight().pull(&["E14"]).with(|inputs| inputs.speed = [0.0; 2]).run(1.0);
    assert_eq!((blind.now.blind, blind.now.weak), ([true, false], [false, true]));
}

/// PDF pages 451 and 452: every 60 s for 6 s.
#[test]
fn the_intakes_have_their_own_turn() {
    let scene = Scene::flight().with(|inputs| inputs.intake[1] = true).run(5.0);
    assert!(scene.now.boots.intakes[1].full() && !scene.now.boots.intakes[0].full());
    let scene = scene.run(30.0);
    assert!(!scene.now.boots.intakes[1].full() && !scene.now.intake_failed(1));
    assert!(scene.run(30.0).now.boots.intakes[1].full());
    let broken = Scene::flight().fail(Fault::BootIntake2).with(|inputs| inputs.intake = [true; 2]).run(10.0);
    assert_eq!([0, 1].map(|i| broken.now.intake_failed(i)), [false, true]);
}

/// QRH, PDF page 293: off and at once on again shows a failure, a rest of a minute cures it.
#[test]
fn an_intake_wants_a_rest_before_it_is_switched_on_again() {
    let set = |scene: Scene, on: bool, seconds: f64| scene.with(|inputs| inputs.intake[0] = on).run(seconds);
    let scene = set(Scene::flight(), true, 20.0);
    assert!(!scene.now.intake_failed(0), "the first time nothing is wrong");
    let scene = set(set(scene, false, 2.0), true, 20.0);
    assert!(scene.now.intake_failed(0));
    let scene = set(set(scene, false, 30.0), true, 5.0);
    assert!(scene.now.intake_failed(0), "half a minute is too short to cure it");
    let scene = set(scene, false, 61.0);
    assert!(!scene.now.intake_failed(0));
    let scene = set(set(scene, true, 20.0), false, 30.0);
    assert!(!set(scene, true, 20.0).now.intake_failed(0), "without a failure a short rest does");
}

/// QRH, PDF page 296: off until after the take-off.
#[test]
fn the_windshields_heat_gives_up_on_hot_ground() {
    let at = |outside: f64, airspeed: f64| {
        let scene = Scene::flight().with(|inputs| (inputs.outside, inputs.airspeed) = (outside, airspeed));
        scene.run(130.0)
    };
    assert_eq!(
        [(34.0, 0.0), (38.0, 140.0)].map(|(heat, speed)| at(heat, speed).now.heaters.front_failed[0]),
        [false; 2]
    );
    let hot = at(38.0, 0.0);
    assert_eq!(hot.now.heaters.front_failed, [true; 2]);
    let flown = hot.with(|inputs| inputs.airspeed = 140.0).run(10.0);
    assert!(flown.now.heaters.front_failed[0], "it stays until the button was out");
    let flown =
        flown.with(|inputs| inputs.windshield = [false; 2]).run(1.0).with(|inputs| inputs.windshield = [true; 2]);
    assert_eq!(flown.run(200.0).now.heaters.front, [true; 2]);
}

/// PDF pages 456 and 457: the cold setting heats for longer.
#[test]
fn the_blades_are_warmed_in_two_halves() {
    let at = |heat: Heat, seconds: f64| {
        let scene = Scene::flight().with(|inputs| (inputs.propeller_heat, inputs.outside) = ([heat, Heat::Off], -20.0));
        scene.run(seconds).now.heaters.blades
    };
    assert_eq!([3.0, 10.0, 39.0, 50.0, 75.0].map(|s| at(Heat::Mild, s)[0]), [1, 0, 2, 0, 1]);
    assert_eq!([20.0, 30.0, 60.0, 70.0, 90.0].map(|s| at(Heat::Cold, s)[0]), [1, 0, 2, 0, 1]);
    assert_eq!(at(Heat::Cold, 20.0)[1], 0);
}

/// PDF page 430: not under 46 % of the propeller's speed, and the cold setting not above 10 degrees.
#[test]
fn the_propellers_heat_has_its_limits() {
    let failed = |heat: Heat, speed: f64, outside: f64| {
        let scene = Scene::flight().with(|inputs| inputs.propeller_heat = [heat; 2]);
        let scene = scene.with(|inputs| (inputs.propeller, inputs.outside) = ([speed; 2], outside));
        scene.run(1.0).now.heaters.propeller_failed[0]
    };
    assert!(!failed(Heat::Cold, 85.0, -15.0) && failed(Heat::Cold, 85.0, 12.0) && !failed(Heat::Mild, 85.0, 12.0));
    assert!(failed(Heat::Mild, 40.0, 0.0) && !failed(Heat::Off, 40.0, 0.0));
}

/// The heaters hang on the alternators: MEL, items 30-16 and 30-11.
#[test]
fn the_heaters_fail_with_their_bus() {
    let on = |inputs: &mut Inputs| (inputs.horns, inputs.propeller_heat) = ([true; 2], [Heat::Mild; 2]);
    let mut scene = Scene::flight().with(on);
    scene.electrics.ac.buses[0] = 0.0;
    let heaters = scene.run(1.0).now.heaters;
    assert_eq!((heaters.horn_failed, heaters.propeller_failed), ([true, false], [true, false]));
    // one button warms the front of its own side and the side window across
    assert_eq!((heaters.front_failed, heaters.side_failed), ([true, false], [false, true]));
    let heaters = Scene::flight().with(on).pull(&["W5", "W8"]).run(1.0).now.heaters;
    assert_eq!((heaters.front_failed, heaters.horn_failed), ([false, true], [false, true]), "behind the seat");
}

#[test]
fn the_probes_have_their_buses_and_breakers() {
    let failed = |scene: Scene| {
        let now = scene.run(1.0).now.heaters;
        (now.pitot_failed, now.vane_failed, now.thermometer_failed)
    };
    assert_eq!(failed(Scene::flight()), ([false; 3], [false; 2], false));
    let pulled = Scene::flight().pull(&["E13", "R9", "E23"]);
    assert_eq!(failed(pulled), ([true, false, false], [false, true], true));
    let mut dead = Scene::flight();
    dead.electrics.volts[Bus::Bus2 as usize] = 0.0;
    assert_eq!(failed(dead), ([false, false, true], [false; 2], false));
    assert_eq!(failed(Scene::flight().pull(&["W6"])), ([false, false, true], [false; 2], false));
    let off = Scene::flight().with(|inputs| inputs.probes = [false; 3]).pull(&["E13"]);
    assert_eq!(failed(off), ([false; 3], [false; 2], false));
}

/// PDF page 446: the signal lasts 60 s and comes back while there is ice.
#[test]
fn the_detector_speaks_in_icing_cloud() {
    let scene = Scene::flight().run(120.0);
    assert!(!scene.now.detector.ice && !scene.now.detector.failed);
    let scene = scene.with(|inputs| inputs.cloud = true).run(20.0);
    assert!(scene.now.detector.ice);
    let scene = scene.with(|inputs| inputs.cloud = false).run(30.0);
    assert!(scene.now.detector.ice);
    assert!(!scene.run(35.0).now.detector.ice);
    let warm = Scene::flight().with(|inputs| (inputs.cloud, inputs.outside) = (true, 8.0)).run(120.0);
    assert!(!warm.now.detector.ice);
    let test = Scene::flight().with(|inputs| inputs.test = true).run(1.0);
    assert!(test.now.detector.ice && test.now.detector.failed);
    let dead = Scene::flight().pull(&["E19"]).with(|inputs| inputs.cloud = true).run(60.0);
    assert!(!dead.now.detector.ice && dead.now.detector.failed);
    let mut cold = Scene::flight();
    cold.electrics.ac.buses = [115.0, 0.0];
    let mut cold = cold.run(1.0);
    assert!(!cold.now.detector.failed);
    cold.electrics.ac.buses = [0.0; 2];
    assert!(cold.run(1.0).now.detector.failed, "both alternators are lost: QRH, PDF page 89");
}

#[test]
fn ice_that_the_simulator_grows_is_found_outside_of_clouds() {
    let mut scene = Scene::flight();
    for step in 0..40 {
        scene = scene.with(|inputs| inputs.ice = f64::from(step) / 10.0).run(STEP);
    }
    assert!(!scene.now.detector.ice);
    for step in 0..600 {
        scene = scene.with(|inputs| inputs.ice = 5.0 + f64::from(step) / 100.0).run(STEP);
    }
    assert!(scene.now.detector.ice);
}

#[test]
fn every_failure_is_felt() {
    let (first, last) = (Fault::BootWing as usize, Fault::IceDetector as usize);
    for &fault in &Fault::ALL[first..=last] {
        let run = |scene: Scene| {
            let scene = scene.with(|inputs| (inputs.cycle, inputs.intake) = (Cycle::Fast, [true; 2]));
            let scene = scene.with(|inputs| (inputs.propeller_heat, inputs.horns) = ([Heat::Mild; 2], [true; 2]));
            format!("{:?}", scene.run(40.0).now)
        };
        assert_ne!(run(Scene::flight()), run(Scene::flight().fail(fault)), "{}", fault.name());
    }
}

/// Quick reference handbook, PDF page 290: the caution stays in SINGLE where a boot or its valve is the cause.
#[test]
fn a_single_turn_that_fails_stays_told() {
    let scene = Scene::flight().fail(Fault::BootWing).with(|inputs| inputs.single = true).run(200.0);
    assert!(!scene.now.boots.single && scene.now.airfoil_failed());
    let again = scene.with(|inputs| inputs.single = false).run(1.0).with(|inputs| inputs.single = true).run(1.0);
    assert!(!again.now.airfoil_failed(), "a new turn is judged afresh");
}
