//! The drill of the quick reference handbook, PDF pages 20 and 21, and the panel's tests.
use super::*;
use crate::clock::STEP;
use crate::electrics::{self, Electrics};

struct Scene {
    now: Fire,
    inputs: Inputs,
    faults: Faults,
    electrics: Electrics,
    buses: electrics::Inputs,
}

impl Scene {
    /// Both engines run and all is quiet, some time after the start.
    fn new(seconds: f64) -> Self {
        let mut buses = electrics::Inputs { battery: [true; 2], generator: [true; 2], ..Default::default() };
        buses.speed = [95.0; 2];
        let (inputs, faults) = (Inputs { fuel: [true; 2], ..Default::default() }, Faults::default());
        let mut scene = Scene { now: Fire::default(), inputs, faults, electrics: Electrics::default(), buses };
        for _ in 0..(2.0 / STEP) as u32 {
            scene.electrics.step(&scene.buses, scene.faults, STEP);
        }
        scene.run(seconds)
    }

    fn run(mut self, seconds: f64) -> Self {
        for _ in 0..(seconds / STEP).round() as u32 {
            // the buttons and the levers shut the fuel off
            self.inputs.fuel = [0, 1].map(|i| !self.now.cut[i]);
            let power = Power { electrics: &self.electrics, pulled: &self.buses.pulled };
            self.now.step(&self.inputs, power, self.faults, STEP);
            self.inputs.push = [false; BOTTLES];
        }
        self
    }

    fn with(mut self, change: impl FnOnce(&mut Inputs)) -> Self {
        change(&mut self.inputs);
        self.run(STEP)
    }

    fn fail(mut self, fault: Fault) -> Self {
        self.faults.set(fault, true);
        self
    }

    fn pull(mut self, place: &'static str) -> Self {
        self.buses.pulled.pull(place);
        self.run(STEP)
    }

    fn push(self, bottle: usize) -> Self {
        self.with(|inputs| inputs.push[bottle] = true)
    }

    /// The drill for the left engine: the button, ten seconds, a bottle, 30 seconds, and the other one while the word is
    /// still lit. How many bottles it took, or none when it still burns.
    fn drill(self) -> Option<usize> {
        let mut scene = self.with(|inputs| inputs.button[0] = true).run(10.0);
        for bottle in [0, 1] {
            scene = scene.push(bottle).run(30.0);
            assert!(scene.now.panel.empty[bottle] && !scene.now.panel.squib[bottle]);
            if !scene.now.panel.alarm[0] {
                assert!(!scene.now.burning[0]);
                return Some(bottle + 1);
            }
        }
        None
    }
}

#[test]
fn a_fire_is_told_and_most_end_with_the_first_bottle() {
    let scene = Scene::new(1.0);
    assert_eq!(scene.now.panel, Panel::default());
    let scene = scene.fail(Fault::EngineFire1).run(3.0);
    assert_eq!((scene.now.burning, scene.now.panel.alarm), ([true, false], [true, false, false]));
    assert!(scene.run(600.0).now.burning[0], "it does not end by itself");
    let ends: Vec<_> =
        (0..100).map(|n| Scene::new(f64::from(n) * 0.35).fail(Fault::EngineFire1).run(3.0).drill()).collect();
    let many = |end| ends.iter().filter(|&&one| one == end).count();
    assert!((60..90).contains(&many(Some(1))), "{}", many(Some(1)));
    assert!((8..35).contains(&many(Some(2))) && (1..15).contains(&many(None)), "{} {}", many(Some(2)), many(None));
}

#[test]
fn a_bottle_needs_the_button_its_breaker_and_what_is_in_it() {
    let burning = || Scene::new(1.0).fail(Fault::EngineFire1).run(3.0);
    let scene = burning().push(0);
    assert!(scene.now.burning[0] && !scene.now.panel.empty[0], "SQUIB is dark, the button does nothing");
    let armed = |scene: Scene| scene.with(|inputs| inputs.button[0] = true).run(1.0);
    assert_eq!(armed(burning()).now.panel.squib, [true, true, false, false, false]);
    let scene = armed(burning()).pull("C18").push(0);
    assert!(scene.now.burning[0] && !scene.now.fired[0] && scene.now.panel.squib == [false; BOTTLES]);
    // a leaked one shows DIS before it is used, and its cartridge is still there
    let scene = armed(burning().fail(Fault::Bottle1Left));
    assert_eq!((scene.now.panel.empty[0], scene.now.panel.squib[0]), (true, true));
    assert!(scene.push(0).now.burning[0]);
}

#[test]
fn the_button_pressed_again_leaves_the_fuel_shut() {
    let scene = Scene::new(1.0).with(|inputs| inputs.button[1] = true);
    assert_eq!(scene.now.cut, [false, true]);
    let scene = scene.with(|inputs| inputs.button[1] = false).run(60.0);
    assert_eq!(scene.now.cut, [false, true]);
    let scene = scene.with(|inputs| inputs.closed[1] = true).with(|inputs| inputs.closed[1] = false);
    assert_eq!(scene.now.cut, [false; 2]);
}

/// PDF page 315.
#[test]
fn the_tests_show_loops_and_bottles() {
    let test = |scene: Scene, test: Test| scene.with(|inputs| inputs.test = [test; PLACES]).now.panel;
    let quiet = || Scene::new(1.0);
    let all = Panel { alarm: [true; PLACES], squib: [true; BOTTLES], ..Panel::default() };
    assert_eq!(test(quiet(), Test::Fire), all);
    let full = Panel { fail: [true; PLACES], agent: [true; BOTTLES], ..Panel::default() };
    assert_eq!(test(quiet(), Test::Fail), full);
    // a break is found by the first test only, and the loop still finds a fire
    let broken = quiet().fail(Fault::LoopOpen1);
    assert_eq!(broken.now.panel, Panel::default());
    assert!(!test(quiet().fail(Fault::LoopOpen1), Test::Fire).alarm[0]);
    assert!(quiet().fail(Fault::LoopOpen1).fail(Fault::EngineFire1).run(3.0).now.panel.alarm[0]);
    // a short circuit tells itself, and gives no alarm any more
    let short = quiet().fail(Fault::LoopShort2).fail(Fault::EngineFire2).run(3.0);
    assert_eq!((short.now.panel.fail, short.now.panel.alarm), ([false, true, false], [false; PLACES]));
    assert!(!test(short, Test::Fire).alarm[1]);
    // the bottle that is gone, and a panel without its breakers
    assert!(!test(quiet().fail(Fault::BottleApu), Test::Fail).agent[4]);
    let dark = LOOPS.into_iter().chain(SQUIBS).fold(quiet(), Scene::pull);
    assert_eq!(test(dark, Test::Fire), Panel::default());
}

#[test]
fn the_simulator_s_fire_is_ours_and_a_repair_brings_new_bottles() {
    let scene = Scene::new(1.0).with(|inputs| inputs.given[1] = true).run(3.0);
    assert_eq!(scene.now.panel.alarm, [false, true, false]);
    let scene = scene.with(|inputs| inputs.button[1] = true).push(2).push(3);
    assert!(scene.now.panel.empty[2] && scene.now.panel.empty[3]);
    let scene = scene.with(|inputs| inputs.given[1] = false).run(20.0);
    assert_eq!((scene.now.burning, scene.now.panel.alarm, scene.now.fired), ([false; 2], [false; 3], [false; 5]));
}

#[test]
fn a_fire_that_still_has_fuel_goes_on() {
    let mut scene = Scene::new(1.0).fail(Fault::EngineFire1).run(3.0).with(|inputs| inputs.button[0] = true);
    let power = Power { electrics: &scene.electrics, pulled: &scene.buses.pulled };
    (scene.inputs.fuel[0], scene.inputs.push[0]) = (true, true);
    scene.now.step(&scene.inputs, power, scene.faults, STEP);
    assert!(scene.now.fired[0] && scene.now.burning[0]);
}
