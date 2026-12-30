//! Scenes from the manuals: what the crew does, and what the buses must then show.
use super::lights::Lights;
use super::*;
use crate::clock::STEP;

struct Scene {
    now: Electrics,
    inputs: Inputs,
    faults: Faults,
}

impl Scene {
    /// On the ground, cold and dark, with the buttons that stay in from flight to flight.
    fn cold() -> Self {
        let inputs = Inputs {
            generator: [true; 2],
            extra: [true; 2],
            alternator: [true; 2],
            inverter: [true; 2],
            on_ground: true,
            outside: 15.0,
            ..Default::default()
        };
        Scene { now: Electrics::default(), inputs, faults: Faults::default() }
    }

    /// In the air with both engines running.
    fn cruise() -> Self {
        let mut scene = Scene::cold();
        scene.inputs.battery = [true; 2];
        scene.inputs.on_ground = false;
        scene.inputs.speed = [95.0; 2];
        scene.inputs.propeller = [83.0; 2];
        scene.run(5.0)
    }

    fn run(mut self, seconds: f64) -> Self {
        for _ in 0..(seconds / STEP).round() as u32 {
            self.now.step(&self.inputs, self.faults, STEP);
        }
        self
    }

    fn with(mut self, change: impl FnOnce(&mut Inputs)) -> Self {
        change(&mut self.inputs);
        self.run(1.0)
    }

    fn fail(mut self, fault: Fault) -> Self {
        self.faults.set(fault, true);
        self.run(1.0)
    }

    /// Checks which buses are alive; all others must be dead.
    fn alive(&self, buses: &[Bus]) -> &Self {
        use Bus::*;
        for bus in [Main1, Main2, Bus1, Bus2, Extra1, Extra2, Essential, Emergency, Backup, Hydraulic] {
            assert_eq!(self.now.live(bus), buses.contains(&bus), "{bus:?} has {:.1} V", self.now.at(bus));
        }
        self
    }
}

use Bus::*;
const ALL: [Bus; 10] = [Main1, Main2, Bus1, Bus2, Extra1, Extra2, Essential, Emergency, Backup, Hydraulic];
const NO_EXTRA: [Bus; 8] = [Main1, Main2, Bus1, Bus2, Essential, Emergency, Backup, Hydraulic];

#[test]
fn cold_and_dark_only_the_hot_buses_live() {
    let scene = Scene::cold().run(10.0);
    scene.alive(&[]);
    assert!(scene.now.at(Hot1) > 25.0 && scene.now.at(Hot2) > 25.0);
}

#[test]
fn batteries_alone_join_the_main_buses_and_leave_the_non_essential_ones() {
    let scene = Scene::cold().with(|inputs| inputs.battery = [true; 2]);
    scene.alive(&NO_EXTRA);
    assert!(scene.now.control.tie);
    assert_eq!(scene.now.control.essential, Feed::Main1);
    assert_eq!(scene.now.ac.inverters, [true, false], "inverter 2 hangs on non essential bus 2");
    assert_eq!(scene.now.ac.low, [ac::LOW; 2], "inverter 1 feeds both sides");
}

#[test]
fn in_flight_each_generator_has_its_side() {
    let scene = Scene::cruise().run(600.0);
    scene.alive(&ALL);
    assert!(!scene.now.control.tie);
    for (i, main) in MAIN.into_iter().enumerate() {
        assert!((28.0..=28.5).contains(&scene.now.at(main)));
        assert!((50.0..400.0).contains(&scene.now.generators[i].amps), "{}", scene.now.generators[i].amps);
        assert!(scene.now.batteries[i].charge > 0.95 && scene.now.amps[i] <= 0.0);
    }
    assert_eq!(scene.now.ac.buses, [ac::MAINS; 2]);
    assert!((365.0..375.0).contains(&scene.now.ac.hertz[0]));
}

#[test]
fn a_lost_generator_sheds_its_non_essential_bus_until_the_tie_is_pushed() {
    let scene = Scene::cruise().fail(Fault::Generator1);
    assert!(scene.now.generators[0].tripped);
    scene.alive(&[Main1, Main2, Bus1, Bus2, Extra2, Essential, Emergency, Backup, Hydraulic]);
    assert_eq!(scene.now.control.essential, Feed::Main2, "the better side feeds the essential bus");
    let scene = scene.with(|inputs| inputs.tie = true);
    scene.alive(&ALL);
    assert!(scene.now.at(Main1) > 28.0 && scene.now.amps[0] <= 0.0);
}

#[test]
fn two_lost_generators_leave_the_batteries_then_the_rectifier() {
    let mut scene = Scene::cruise().fail(Fault::Generator1).fail(Fault::Generator2);
    scene.alive(&NO_EXTRA);
    let before = scene.now.amps[0] + scene.now.amps[1];
    scene.inputs.rectifier = ac::Rectifier::Left;
    let scene = scene.run(1.0);
    scene.alive(&NO_EXTRA);
    assert_eq!(scene.now.control.essential, Feed::Nothing);
    assert!((27.5..28.5).contains(&scene.now.at(Essential)));
    assert!(scene.now.amps[0] + scene.now.amps[1] < before - 40.0, "the batteries carry less");
    let scene = scene.fail(Fault::Alternator1);
    assert_eq!(scene.now.control.essential, Feed::Main1, "without its alternator the unit lets go");
    assert!(scene.now.live(Essential));
}

#[test]
fn the_batteries_last_as_long_as_the_manual_says() {
    let mut scene = Scene::cruise().fail(Fault::Generator1).fail(Fault::Generator2);
    let mut minutes = 0;
    while scene.now.live(Essential) {
        scene = scene.run(60.0);
        minutes += 1;
        assert!(minutes < 60, "they never empty");
    }
    assert!((20..=32).contains(&minutes), "{minutes} minutes");
    assert!(scene.now.live(Emergency), "the pack takes over the standby horizon");
    assert!(!scene.now.live(Bus1));
}

#[test]
fn ground_power_takes_over_and_joins_both_sides() {
    let scene = Scene::cold().with(|inputs| inputs.plugged = true);
    assert!(scene.now.control.available);
    scene.alive(&[]);
    let scene = scene.with(|inputs| (inputs.external, inputs.battery) = (true, [true; 2]));
    scene.alive(&ALL);
    assert_eq!((scene.now.control.battery, scene.now.control.tie), ([false; 2], true));
    assert!(!scene.now.control.available);
    // the unit goes away and comes back: only a new push takes it
    let scene = scene.with(|inputs| inputs.plugged = false).with(|inputs| inputs.plugged = true);
    assert!(!scene.now.control.external && scene.now.control.available);
    let scene = scene.with(|inputs| inputs.external = false).with(|inputs| inputs.external = true);
    assert!(scene.now.control.external);
}

/// The ground unit's protection hangs on bus 2, and only takes over while the other unit feeds the direct current:
/// training manual, chapter 24, pages 24-49 and 24-50.
#[test]
fn alternating_ground_power_needs_the_direct_one() {
    let scene = Scene::cold().with(|inputs| (inputs.plugged, inputs.plugged_ac) = (true, true));
    assert!(!scene.now.lights(&scene.inputs).external_ac_ready);
    let scene = scene.with(|inputs| (inputs.battery, inputs.external_ac) = ([true; 2], true));
    assert!(scene.now.lights(&scene.inputs).external_ac_ready && !scene.now.ac.external);
    let scene = scene.with(|inputs| inputs.external = true);
    assert!(!scene.now.lights(&scene.inputs).external_ac_ready && scene.now.ac.external);
    assert_eq!(scene.now.ac.buses, [115.0; 2]);
    let scene = scene.with(|inputs| inputs.external = false);
    assert_eq!((scene.now.ac.external, scene.now.ac.buses), (false, [0.0; 2]));
}

#[test]
fn a_start_on_the_batteries_dips_but_holds() {
    let mut scene = Scene::cold().with(|inputs| inputs.battery = [true; 2]);
    scene.inputs.start[0] = true;
    let scene = scene.run(0.2);
    let first = -scene.now.generators[0].amps;
    assert!((800.0..1700.0).contains(&first), "{first} A");
    assert!((14.0..22.0).contains(&scene.now.at(Main1)), "{} V", scene.now.at(Main1));
    let scene = scene.with(|inputs| inputs.speed[0] = 40.0);
    assert!(-scene.now.generators[0].amps < first / 1.5, "a turning starter takes less");
    let scene = scene.with(|inputs| inputs.speed[0] = 46.0);
    assert!(!scene.now.generators[0].starting && !scene.now.generators[0].online);
    let scene = scene.with(|inputs| (inputs.speed[0], inputs.start[0]) = (70.0, false));
    assert!(scene.now.generators[0].online && !scene.now.control.tie);
    assert_eq!(scene.now.control.isolated, [false; 2]);
}

#[test]
fn a_runaway_regulator_is_cut_off_and_the_battery_comes_back() {
    let scene = Scene::cruise().fail(Fault::Regulator2);
    assert!(scene.now.generators[1].tripped && !scene.now.generators[1].online);
    assert!(scene.now.control.battery[1]);
    let mut scene = scene.with(|inputs| inputs.generator[1] = false);
    scene.faults = Faults::default();
    assert!(scene.with(|inputs| inputs.generator[1] = true).now.generators[1].online, "the button resets it");
}

#[test]
fn a_short_circuit_on_an_auxiliary_bus_blows_its_fuse_only() {
    let scene = Scene::cruise().fail(Fault::ShortBus2).run(5.0);
    scene.alive(&[Main1, Main2, Bus1, Extra1, Extra2, Essential, Emergency, Backup, Hydraulic]);
    assert!(scene.now.control.blown[1]);
    assert_eq!(scene.now.control.isolated, [false; 2]);
}

#[test]
fn a_short_circuit_on_a_main_bus_cuts_it_off_and_saves_the_other() {
    let scene = Scene::cruise().fail(Fault::ShortMain1).run(10.0);
    scene.alive(&[Main2, Bus2, Extra2, Essential, Emergency, Backup, Hydraulic]);
    assert_eq!(scene.now.control.isolated, [true, false]);
    assert_eq!(scene.now.control.battery, [false, true]);
    let joined = scene.with(|inputs| inputs.tie = true);
    assert!(joined.now.live(Main2) && !joined.now.control.tie, "the tie stays open");
}

#[test]
fn a_hot_battery_shows_within_minutes() {
    let mut scene = Scene::cruise().fail(Fault::BatteryHeat1);
    scene = scene.run(1200.0);
    assert!(scene.now.batteries[0].heat > 71.0, "{}", scene.now.batteries[0].heat);
    assert!(scene.now.batteries[1].heat < 30.0);
}

#[test]
fn alternating_current_goes_over_when_the_tie_is_armed() {
    let scene = Scene::cruise().fail(Fault::Alternator2);
    assert_eq!(scene.now.ac.buses, [ac::MAINS, 0.0]);
    let scene = scene.with(|inputs| inputs.tie_ac = true);
    assert_eq!((scene.now.ac.buses, scene.now.ac.tie), ([ac::MAINS; 2], true));
    let whole = Scene::cruise().with(|inputs| inputs.tie_ac = true);
    assert!(!whole.now.ac.tie, "two alternators never work together");
}

#[test]
fn every_failure_is_felt() {
    for &fault in Fault::ALL {
        let mut healthy = Scene::cruise();
        let mut broken = Scene::cruise();
        for scene in [&mut healthy, &mut broken] {
            scene.inputs.rectifier = ac::Rectifier::Left;
            scene.inputs.tie = true;
        }
        let (healthy, broken) = (healthy.run(10.0), broken.fail(fault).run(9.0));
        assert_ne!(format!("{:?}", healthy.now), format!("{:?}", broken.now), "{}", fault.name());
    }
}

#[test]
fn the_same_inputs_give_the_same_result() {
    let run = || format!("{:?}", Scene::cruise().fail(Fault::Generator1).run(60.0).now);
    assert_eq!(run(), run());
}

#[test]
fn the_buttons_tell_the_state() {
    let lit = |scene: &Scene| scene.now.lights(&scene.inputs);
    let scene = Scene::cruise();
    let quiet = Lights { extra_on: [true; 2], tie_open: true, tie_ac_open: true, ..Default::default() };
    assert_eq!(lit(&scene), quiet, "in cruise only the bars shine");
    let scene = scene.fail(Fault::Generator1).fail(Fault::Alternator2).fail(Fault::Battery2);
    let expected = Lights {
        generator_fail: [true, false],
        battery_fail: [false, true],
        alternator_fail: [false, true],
        extra_on: [false, true],
        extra_off: [true, false],
        ..quiet
    };
    assert_eq!(lit(&scene), expected);
    let cold = Scene::cold().with(|inputs| (inputs.battery, inputs.plugged) = ([true, false], true));
    let now = lit(&cold);
    assert_eq!((now.generator_off, now.generator_fail), ([true; 2], [false; 2]), "a standing engine is no failure");
    assert_eq!((now.battery_off, now.battery_fail), ([false, true], [false; 2]));
    assert!(now.external_ready && !now.external_on && now.tie_closed);
}
