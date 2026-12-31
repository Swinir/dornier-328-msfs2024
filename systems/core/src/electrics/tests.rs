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

    fn pull(mut self, places: &[&'static str]) -> Self {
        places.iter().for_each(|place| self.inputs.pulled.pull(place));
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

/// Those that the quick reference handbook has the crew pull within five minutes, PDF page 83, when the rectifier has
/// the essential bus.
const MARKED: [&str; 11] = ["A8", "A27", "A28", "B1", "B4", "B27", "B28", "C27", "C28", "D27", "D28"];
/// And those that follow without it, page 84. A26, U4 and U6 are marked too: our cockpit has no such breakers, they
/// belong to options.
const MARKED_TOO: [&str; 14] =
    ["A11", "A12", "A13", "A14", "A15", "A16", "A17", "A18", "C14", "C25", "D15", "D21", "E13", "E23"];

fn minutes_on_batteries(rectifier: ac::Rectifier, marked: &[&'static str]) -> u32 {
    let mut scene = Scene::cruise().fail(Fault::Generator1).fail(Fault::Generator2);
    scene.inputs.rectifier = rectifier;
    let mut scene = scene.run(300.0).pull(marked);
    let mut minutes = 5;
    while scene.now.live(Bus1) {
        scene = scene.run(60.0);
        minutes += 1;
        assert!(minutes < 120, "they never empty");
    }
    assert!(scene.now.live(Emergency), "the pack takes over the standby horizon");
    assert_eq!(scene.now.live(Essential), rectifier != ac::Rectifier::Normal);
    minutes
}

#[test]
fn the_batteries_last_as_long_as_the_manual_says() {
    use ac::Rectifier::{Left, Normal};
    let all = minutes_on_batteries(Normal, &[]);
    assert!((15..30).contains(&all), "{all} minutes with everything on");
    let less = minutes_on_batteries(Normal, &[&MARKED[..], &MARKED_TOO].concat());
    assert!((30..=36).contains(&less), "{less} minutes with the marked breakers pulled");
    let long = minutes_on_batteries(Left, &MARKED);
    assert!((80..=90).contains(&long), "{long} minutes while the rectifier has the essential bus");
}

#[test]
fn a_pulled_breaker_takes_its_load_off() {
    let amps = |scene: Scene| scene.now.generators[1].amps;
    let (all, less) = (amps(Scene::cruise()), amps(Scene::cruise().pull(&["D28"])));
    assert!((all - less - 20.0 * loads::used(Bus2)).abs() < 0.5, "{all} A, then {less} A");
}

#[test]
fn the_breakers_of_the_small_buses_cut_them_off() {
    let scene = Scene::cruise().pull(&["D10"]);
    assert!(scene.now.live(Hydraulic), "bus 1 has it");
    assert!(!scene.pull(&["D8"]).now.live(Hydraulic));
    // both small buses go on with their packs, whose volts are lower
    let scene = Scene::cruise();
    let (emergency, backup) = (scene.now.at(Emergency), scene.now.at(Backup));
    let scene = scene.pull(&["A5", "A18"]);
    assert!(scene.now.live(Emergency) && scene.now.at(Emergency) < emergency - 1.0);
    assert!(scene.now.live(Backup) && scene.now.at(Backup) < backup - 1.0);
}

#[test]
fn breakers_stop_an_inverter_and_a_generator_and_darken_the_bars() {
    let scene = Scene::cruise().pull(&["A22"]);
    assert_eq!((scene.now.ac.inverters, scene.now.ac.low), ([false, true], [ac::LOW; 2]));
    assert!(scene.now.lights(&scene.inputs).inverter_fail[0]);
    let scene = scene.pull(&["A6"]);
    assert_eq!(scene.now.generators.each_ref().map(|generator| generator.online), [true, false]);
    let other = Scene::cruise().pull(&["Z2"]);
    assert_eq!(other.now.generators.each_ref().map(|generator| generator.online), [false, true]);
    let scene = Scene::cruise().pull(&["A20", "F7"]);
    let lights = scene.now.lights(&scene.inputs);
    assert!(!lights.tie_open && !lights.tie_closed);
    assert_eq!((lights.extra_on, lights.extra_off), ([false, true], [false; 2]));
}

#[test]
fn each_breaker_stands_once_in_the_table() {
    let places: std::collections::BTreeSet<_> = breakers::ALL.iter().map(|breaker| breaker.place).collect();
    assert_eq!((places.len(), breakers::ALL.len()), (224, 224));
    assert!(MARKED.iter().chain(&MARKED_TOO).all(|place| places.contains(place)));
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

/// Rows S and T hang behind the inverters: an inverter takes less with them out, and one that runs alone has both.
#[test]
fn what_hangs_behind_an_inverter_loads_it() {
    let amps = |scene: &Scene| scene.now.flows.inverters;
    let both = amps(&Scene::cruise());
    let less = amps(&Scene::cruise().pull(&["S1", "S2", "S5", "S7"]));
    assert!(less[0] < both[0] - 3.0 && less[1] == both[1], "{less:?} {both:?}");
    let alone = amps(&Scene::cruise().pull(&["A22"]));
    assert!(alone[0] == 0.0 && alone[1] > both[1] + 3.0 && alone[1] < 15.0, "{alone:?}");
}

/// Its row takes nothing while the auxiliary power unit is off.
#[test]
fn the_auxiliary_power_unit_loads_bus_2_while_it_is_on() {
    let amps = |scene: &Scene| scene.now.flows.loads[Bus2 as usize];
    let off = Scene::cruise();
    let on = Scene::cruise().with(|inputs| inputs.unit.on = true);
    assert!(amps(&on) > amps(&off) + 5.0);
    assert!((amps(&on.pull(&["Y1", "Y2", "Y3", "Y4", "Y5", "Y6"])) - amps(&off)).abs() < 0.1);
}

/// Its place in the line is an estimate: ground power first, then the engines' generators.
#[test]
fn the_auxiliary_power_unit_feeds_what_no_other_generator_does() {
    let ready = |inputs: &mut Inputs| {
        (inputs.unit.on, inputs.unit.generator, inputs.unit.speed) = (true, true, 100.0);
    };
    let unit = |scene: &Scene| (scene.now.unit.generator.online, scene.now.unit.side);
    let alone = Scene::cold().with(|inputs| inputs.battery = [true; 2]).with(ready);
    assert_eq!((unit(&alone), alone.now.control.tie), ((true, 1), true));
    alone.alive(&ALL);
    assert!(alone.now.unit.generator.amps > 150.0 && alone.now.amps[0] <= 0.0, "it charges the batteries");
    let ground = alone.with(|inputs| (inputs.plugged, inputs.external) = (true, true));
    assert!(!unit(&ground).0 && ground.now.control.external && !ground.now.unit.generator.tripped);
    let cruise = Scene::cruise().with(ready);
    assert!(!unit(&cruise).0, "both engines give enough");
    let left = cruise.fail(Fault::Generator1);
    assert_eq!((unit(&left), left.now.control.tie), ((true, 0), false));
    left.alive(&ALL);
    let tied = left.with(|inputs| inputs.tie = true);
    assert!(!unit(&tied).0, "never two on joined buses");
    let both = tied.with(|inputs| inputs.tie = false).fail(Fault::Generator2);
    assert!(unit(&both).0 && both.now.control.tie);
    both.alive(&ALL);
}

/// QRH, PDF pages 54 and 58.
#[test]
fn its_generator_trips_resets_and_gets_hot() {
    let ready = |inputs: &mut Inputs| {
        (inputs.battery, inputs.unit.generator, inputs.unit.speed) = ([true; 2], true, 100.0);
    };
    let mut scene = Scene::cold().with(ready).fail(Fault::ApuGenerator);
    assert!(scene.now.unit.generator.tripped && !scene.now.unit.generator.online);
    assert!(scene.now.lights(&scene.inputs).unit_fail);
    scene.faults = Faults::default();
    let scene = scene.run(1.0);
    assert!(scene.now.unit.generator.tripped);
    let scene = scene.with(|inputs| inputs.unit.generator = false);
    assert!(scene.now.lights(&scene.inputs).unit_off && !scene.now.lights(&scene.inputs).unit_fail);
    let scene = scene.with(|inputs| inputs.unit.generator = true);
    assert!(scene.now.unit.generator.online && !scene.now.lights(&scene.inputs).unit_off);
    let hot = scene.fail(Fault::ApuGeneratorHeat).run(40.0);
    assert!(hot.now.unit.overheat && !hot.with(|inputs| inputs.unit.generator = false).run(40.0).now.unit.overheat);
    let cut = |change: fn(&mut Inputs)| Scene::cold().with(ready).with(change).now.unit.generator.online;
    assert!(cut(|_| ()) && !cut(|inputs| inputs.unit.fire = true) && !cut(|inputs| inputs.pulled.pull("Y3")));
}

/// QRH, PDF page 314: an engine starts on it with ground power off.
#[test]
fn an_engine_starts_on_the_auxiliary_power_unit() {
    let mut scene = Scene::cold().with(|inputs| {
        (inputs.battery, inputs.unit.generator, inputs.unit.speed) = ([true; 2], true, 100.0);
    });
    scene.inputs.start[1] = true;
    for second in 0..25 {
        scene.inputs.speed[1] = f64::from(second) * 1.8;
        scene = scene.run(1.0);
        assert!(scene.now.at(Main1) > 17.0 && scene.now.unit.generator.online, "{second}: {}", scene.now.at(Main1));
    }
    let scene = scene.with(|inputs| (inputs.start[1], inputs.speed[1]) = (false, 70.0));
    assert!(scene.now.generators[1].online && scene.now.unit.generator.online);
    assert_eq!((scene.now.unit.side, scene.now.control.tie), (0, false), "it goes over to the other side");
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
    let scene = scene.pull(&["Z1"]);
    assert!(!scene.now.ac.external && !scene.now.lights(&scene.inputs).external_ac_ready, "its own breaker");
    let scene = scene.with(|inputs| (inputs.pulled, inputs.external) = (Default::default(), false));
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
    // QRH, PDF page 90: the tie costs the other generator, until it is opened and the generator reset
    let joined = scene.with(|inputs| (inputs.tie, inputs.generator[0]) = (true, false)).run(10.0);
    assert!(joined.now.generators[1].tripped && !joined.now.control.tie && joined.now.live(Main2));
    let reset = joined.with(|inputs| (inputs.tie, inputs.generator[1]) = (false, false));
    let reset = reset.with(|inputs| inputs.generator[1] = true).run(5.0);
    assert!(reset.now.generators[1].online && reset.now.control.isolated[0]);
}

#[test]
fn a_hot_battery_shows_within_minutes() {
    let mut scene = Scene::cruise().fail(Fault::BatteryHeat1);
    scene = scene.run(1200.0);
    assert!(scene.now.batteries[0].heat > 71.0, "{}", scene.now.batteries[0].heat);
    assert!(scene.now.batteries[1].heat < 30.0);
    let warm = scene.now.batteries[0].heat;
    let off = scene.with(|inputs| inputs.battery[0] = false).run(120.0);
    assert!(off.now.batteries[0].heat < warm - 0.5, "OFF lets it cool down");
}

#[test]
fn a_cut_feeder_of_the_essential_bus_leaves_it_to_the_rectifier() {
    let cut = Scene::cruise().fail(Fault::EssentialFeed);
    assert!(!cut.now.live(Bus::Essential) && cut.now.live(Bus::Main1) && !cut.now.control.blown[4]);
    let back = cut.with(|inputs| inputs.rectifier = ac::Rectifier::Left).run(2.0);
    assert!(back.now.live(Bus::Essential));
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
    // those of the electrics come first
    for &fault in &Fault::ALL[..=Fault::Tie as usize] {
        let mut healthy = Scene::cruise();
        let mut broken = Scene::cruise();
        for scene in [&mut healthy, &mut broken] {
            scene.inputs.rectifier = ac::Rectifier::Left;
            scene.inputs.tie = true;
        }
        if fault == Fault::EssentialFeed {
            // the rectifier would take its place
            for scene in [&mut healthy, &mut broken] {
                scene.inputs.rectifier = ac::Rectifier::Normal;
            }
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
    let quiet = Lights { extra_on: [true; 2], tie_open: true, tie_ac_open: true, unit_off: true, ..Default::default() };
    assert_eq!(lit(&scene), quiet, "in cruise only the bars and the OFF of GEN-APU shine");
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
    let shine = |now: &Lights| (now.generator_off, now.generator_fail);
    assert_eq!(shine(&now), ([false; 2], [true; 2]), "FAIL before the start: operating manual 1, PDF page 129");
    let out = cold.with(|inputs| (inputs.generator, inputs.external) = ([false, true], true));
    assert_eq!(shine(&lit(&out)), ([true, false], [false, true]), "and beside ground power");
    let cold = out;
    assert_eq!((now.battery_off, now.battery_fail), ([false, true], [false; 2]));
    assert!(now.external_ready && !now.external_on && now.tie_closed);
    assert!(lit(&cold).external_on);
}

/// What goes into each bus comes out of it: the amperes shown between the parts are those of the circuit.
#[test]
fn the_flows_add_up() {
    let near = |one: f64, other: f64| assert!((one - other).abs() < 0.1, "{one} A is not {other} A");
    let load = |scene: &Scene, bus: Bus| scene.now.flows.loads[bus as usize];
    let scene = Scene::cruise();
    let flows = &scene.now.flows;
    near(flows.fuses[1], load(&scene, Bus2));
    near(flows.fuses[3], load(&scene, Extra2));
    near(scene.now.generators[1].amps + scene.now.amps[1], flows.fuses[1] + flows.fuses[3]);
    assert!(flows.inverters[0] > 4.0 && flows.inverters[0] < load(&scene, Essential));
    assert_eq!((flows.external, flows.rectifier, flows.tie), (0.0, 0.0, 0.0));
    let scene = scene.fail(Fault::Generator1).with(|inputs| inputs.tie = true);
    assert!(scene.now.flows.tie < -50.0, "the right side feeds the left: {} A", scene.now.flows.tie);
    let scene = scene.with(|inputs| inputs.rectifier = ac::Rectifier::Right);
    assert!(scene.now.flows.rectifier > 50.0);
    assert_eq!(scene.now.flows.fuses[4], 0.0);
}

#[test]
fn the_ground_unit_and_the_packs_show_what_they_give() {
    let scene =
        Scene::cold().with(|inputs| (inputs.plugged, inputs.external, inputs.battery) = (true, true, [true; 2]));
    assert!(scene.now.flows.external > 100.0);
    let scene = Scene::cruise().pull(&["A5"]);
    assert!(scene.now.flows.packs[0] > 0.5, "the pack has the emergency bus: {} A", scene.now.flows.packs[0]);
    assert!(scene.now.flows.packs[1] <= 0.0);
}

#[test]
fn the_hydraulic_sub_bus_tells_where_it_hangs() {
    let scene = Scene::cruise();
    let from = |scene: &Scene| breakers::hydraulic(&scene.inputs.pulled, |bus| scene.now.live(bus));
    assert_eq!(from(&scene), Some(Essential));
    let scene = scene.pull(&["D10"]);
    assert_eq!(from(&scene), Some(Bus1));
    assert_eq!(from(&scene.pull(&["D8"])), None);
}

#[test]
fn a_start_sheds_both_non_essential_buses_until_the_generator_is_in() {
    let ground = |inputs: &mut Inputs| (inputs.plugged, inputs.external, inputs.battery) = (true, true, [true; 2]);
    for external in [false, true] {
        let mut scene = Scene::cruise();
        scene.inputs.on_ground = true;
        (scene.inputs.speed[0], scene.inputs.propeller[0]) = (0.0, 0.0);
        let scene = if external { scene.with(ground) } else { scene.with(|inputs| inputs.tie = true) };
        scene.alive(&ALL);
        let mut scene = scene.with(|inputs| inputs.start[0] = true);
        for speed in [0.0, 30.0, 44.0, 46.0, 60.0] {
            scene = scene.with(|inputs| (inputs.speed[0], inputs.start[0]) = (speed, speed < 45.0));
            assert!(!scene.now.live(Extra1) && !scene.now.live(Extra2), "{speed} %");
        }
        scene.with(|inputs| inputs.speed[0] = 62.0).alive(&ALL);
    }
    let given_up = Scene::cruise().with(|inputs| (inputs.speed[0], inputs.tie) = (20.0, true));
    let given_up = given_up.with(|inputs| inputs.start[0] = true);
    assert!(!given_up.now.live(Extra2));
    given_up.with(|inputs| inputs.start[0] = false).alive(&ALL);
}

#[test]
fn a_generator_gets_too_hot_above_its_rating_or_without_air() {
    let heat = |amps: f64, blocked: bool| {
        let mut one = Generator::default();
        (one.amps, one.online) = (amps, true);
        (0..3600).for_each(|_| one.warm(95.0, blocked, 15.0, 1.0));
        one
    };
    assert!(!heat(400.0, false).overheat && heat(440.0, false).overheat);
    let scene = Scene::cruise().fail(Fault::GeneratorHeat2).run(1200.0);
    let hot = |scene: &Scene| scene.now.generators.each_ref().map(|one| one.overheat);
    assert_eq!(hot(&scene), [false, true]);
    // quick reference handbook, PDF page 92: tie on, button out
    let scene = scene.with(|inputs| (inputs.tie, inputs.generator[1]) = (true, false));
    assert_eq!(hot(&scene), [false, true]);
    let scene = scene.run(600.0);
    assert_eq!(hot(&scene), [false; 2]);
    scene.alive(&ALL);
}

#[test]
fn an_alternator_joins_at_the_lower_end_of_its_range() {
    let at = |scene: Scene, np: f64| scene.with(|inputs| inputs.propeller = [np; 2]);
    let scene = at(Scene::cruise(), 29.0);
    assert_eq!(scene.now.lights(&scene.inputs).alternator_fail, [true; 2], "feathered");
    let scene = at(scene, 64.0);
    assert_eq!(scene.now.ac.alternators, [false; 2]);
    assert_eq!(at(at(scene, 66.0), 63.0).now.ac.alternators, [true; 2]);
}

#[test]
fn the_test_of_the_packs_shines_when_they_are_charged() {
    let shines = |scene: &Scene| scene.now.lights(&scene.inputs).packs;
    let mut scene = Scene::cold().run(1.0);
    assert!(!shines(&scene));
    scene = scene.with(|inputs| inputs.test = true);
    assert!(shines(&scene));
    scene.now.packs[1].charge = 0.2;
    assert!(!shines(&scene));
    let scene = Scene::cruise().with(|inputs| inputs.test = true);
    assert!(!shines(&scene), "only while the aircraft has no other power");
}
