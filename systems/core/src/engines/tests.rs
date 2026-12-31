//! Scenes from the manuals: what the crew does, and what the engines must then be told. A small made-up engine stands
//! in for the simulator's.
use super::start::Selector;
use super::*;
use crate::clock::STEP;
use crate::electrics;

struct Scene {
    now: Engines,
    inputs: Inputs,
    electrics: Electrics,
    power: electrics::Inputs,
    faults: Faults,
    /// The highest ITT of each engine.
    peak: [f64; 2],
}

impl Scene {
    /// Cold and dark, with both batteries switched on.
    fn cold() -> Self {
        let mut inputs = Inputs { on_ground: true, outside: 15.0, ..Default::default() };
        for one in &mut inputs.each {
            (one.feed, one.selector) = (true, Selector::Start);
        }
        let power = electrics::Inputs {
            battery: [true; 2],
            generator: [true; 2],
            extra: [true; 2],
            alternator: [true; 2],
            inverter: [true; 2],
            on_ground: true,
            outside: 15.0,
            ..Default::default()
        };
        let (now, electrics) = (Engines::default(), Electrics::default());
        Scene { now, inputs, electrics, power, faults: Faults::default(), peak: [0.0; 2] }.run(1.0)
    }

    /// Both engines at ground idle, condition levers at MIN.
    fn idle() -> Self {
        let mut scene = Scene::cold();
        for one in &mut scene.inputs.each {
            (one.burns, one.nh, one.np, one.itt) = (true, 75.0, 66.0, 465.0);
            (one.condition, one.torque, one.blade) = (39.5, 5.0, -5.1);
        }
        scene.now = Engines::default();
        scene.run(20.0)
    }

    /// Both at take-off power, condition levers at MAX, autofeather on.
    fn take_off() -> Self {
        let mut scene = Scene::idle();
        scene.inputs.autofeather = true;
        for one in &mut scene.inputs.each {
            (one.condition, one.power) = (100.0, 95.0);
        }
        scene.run(15.0)
    }

    fn cruise() -> Self {
        let mut scene = Scene::take_off();
        (scene.inputs.on_ground, scene.power.on_ground, scene.inputs.autofeather) = (false, false, false);
        for one in &mut scene.inputs.each {
            (one.condition, one.power) = (39.5, 80.0);
        }
        scene.run(20.0)
    }

    fn step(&mut self) {
        self.now.step(&self.inputs, &self.electrics, &self.power.pulled, self.faults, STEP);
        let orders = self.now.orders();
        for (i, order) in orders.into_iter().enumerate() {
            let one = &mut self.inputs.each[i];
            engine(one, order);
            (self.power.start[i], self.power.speed[i], self.power.propeller[i]) = (order.starter, one.nh, one.np);
            self.peak[i] = self.peak[i].max(self.now.each[i].start.itt);
        }
        self.electrics.step(&self.power, self.faults, STEP);
    }

    fn run(mut self, seconds: f64) -> Self {
        for _ in 0..(seconds / STEP).round() as u32 {
            self.step();
        }
        self
    }

    fn with(mut self, change: impl FnOnce(&mut Inputs)) -> Self {
        change(&mut self.inputs);
        self.run(0.1)
    }

    fn fail(mut self, fault: Fault) -> Self {
        self.faults.set(fault, true);
        self
    }

    fn pull(mut self, places: &[&'static str]) -> Self {
        places.iter().for_each(|place| self.power.pulled.pull(place));
        self.run(0.1)
    }

    /// Presses the left start button, opens the fuel at 10 % and waits.
    fn start_left(self) -> Self {
        let scene = self.with(|inputs| inputs.each[0].start = true).run(5.0);
        assert!(scene.inputs.each[0].nh > 10.0);
        scene.with(|inputs| inputs.each[0].condition = 19.9).run(60.0)
    }
}

/// The simulator's engine, roughly: its speeds go to where they are told.
fn engine(one: &mut One, order: Orders) {
    let own = 75.0 + 0.25 * one.power.max(0.0);
    one.burns = order.fuel;
    let (goal, rate) = match (order.fuel, order.starter) {
        (true, _) => (order.nh.unwrap_or(own), 3.0),
        (_, true) => (25.0, 3.0),
        _ => (0.0, 3.0),
    };
    let go = |now: f64, goal: f64, rate: f64| now + (goal - now).clamp(-rate * STEP, rate * STEP);
    one.nh = go(one.nh, goal, rate);
    one.start &= one.nh < 60.0;
    one.feathered = order.feather;
    one.torque = if one.nh > 60.0 { along(&[(75.0, 5.0), (100.0, 100.0)], one.nh) } else { 0.0 };
    let governed = 80.7 + (one.condition - 39.5).max(0.0) / 60.5 * 19.3;
    let fast = if one.nh < 20.0 {
        0.0
    } else if order.feather {
        26.0
    } else {
        governed.min(60.0 + (one.nh - 74.0) * 4.0).max(0.0) - order.blade.map_or(0.0, |blade| (blade - 30.0).max(0.0))
    };
    one.np = go(one.np, fast, 12.0);
    let blade =
        if order.feather { 77.0 } else { order.blade.unwrap_or(if one.power > levers::BETA { 30.0 } else { -5.1 }) };
    one.blade = go(one.blade, blade, 15.0);
    one.itt = 465.0 + one.power.max(0.0) * 3.0;
}

use parts::along;

#[test]
fn a_normal_start_peaks_as_usual_and_ends_the_starter_at_45_percent() {
    let scene = Scene::cold().with(|inputs| inputs.each[0].start = true).run(1.0);
    let [left, right] = scene.now.orders();
    assert!(left.starter && left.ignition && !left.fuel && !right.starter && !right.ignition);
    assert!(scene.electrics.generators[0].starting);
    let scene = scene.run(4.0).with(|inputs| inputs.each[0].condition = 19.9).run(5.0);
    assert!(scene.now.orders()[0].fuel, "alight within 5 s");
    let scene = scene.run(60.0);
    let left = scene.now.orders()[0];
    assert!(left.fuel && !left.starter && !left.ignition && left.feather);
    assert!((600.0..680.0).contains(&scene.peak[0]), "peak {:.0}", scene.peak[0]);
    assert!((scene.now.each[0].start.itt - 465.0).abs() < 5.0);
    assert!((55.0..=65.0).contains(&scene.now.each[0].oil.pressure) || scene.now.each[0].oil.heat < 40.0);
    // out of feather
    let scene = scene.with(|inputs| inputs.each[0].condition = 39.5).run(20.0);
    assert!(!scene.now.orders()[0].feather);
    assert!((scene.inputs.each[0].np - 66.0).abs() < 1.5, "the control holds 66 %: {:.1}", scene.inputs.each[0].np);
}

#[test]
fn nothing_turns_without_selector_power_or_starter() {
    let turns = |scene: Scene| scene.with(|inputs| inputs.each[0].start = true).run(2.0).now.orders()[0];
    assert!(!turns(Scene::cold().with(|inputs| inputs.each[0].selector = Selector::Off)).starter);
    assert!(!turns(Scene::cold().pull(&["D17"])).starter);
    assert!(!turns(Scene::cold().fail(Fault::Generator1)).starter);
    assert!(!turns(Scene::cold().with(|inputs| inputs.each[0].fire = true)).starter);
    let vent = turns(Scene::cold().with(|inputs| inputs.each[0].selector = Selector::Vent));
    assert!(vent.starter && !vent.ignition);
    let dark = turns(Scene::cold().pull(&["D16"]));
    assert!(dark.starter && !dark.ignition);
}

#[test]
fn without_a_spark_fuel_gathers_and_a_late_light_is_hot() {
    let scene = Scene::cold().pull(&["D16"]).with(|inputs| inputs.each[0].start = true).run(5.0);
    let mut scene = scene.with(|inputs| inputs.each[0].condition = 19.9).run(12.0);
    assert!(!scene.now.orders()[0].fuel && scene.now.each[0].start.puddle > 10.0);
    let mut drained = Scene { now: scene.now.clone(), ..Scene::cold() };
    drained.inputs = scene.inputs;
    drained.power = scene.power.clone();
    drained.electrics = scene.electrics.clone();
    scene.power.pulled = Pulled::default();
    let scene = scene.run(20.0);
    assert!(scene.peak[0] > 850.0, "late light: {:.0}", scene.peak[0]);
    // motored for half a minute with the fuel off, it lights as usual
    let drained = drained.with(|inputs| inputs.each[0].condition = 0.0).run(30.0);
    assert_eq!(drained.now.each[0].start.puddle, 0.0);
}

#[test]
fn a_hot_and_a_hung_start_need_the_crew() {
    let hot = Scene::cold().fail(Fault::HotStart1).start_left();
    assert!(hot.peak[0] > 950.0, "over the limit: {:.0}", hot.peak[0]);
    let hung = Scene::cold().fail(Fault::HungStart1).start_left();
    assert!(hung.inputs.each[0].nh < 50.0, "it stays at {:.0} %", hung.inputs.each[0].nh);
    assert!(hung.now.each[0].start.itt > 640.0);
    let stopped = hung.with(|inputs| (inputs.each[0].condition, inputs.each[0].start) = (0.0, false)).run(30.0);
    assert!(!stopped.now.orders()[0].fuel && stopped.inputs.each[0].nh < 5.0);
}

#[test]
fn an_open_bleed_makes_a_start_hotter_and_cold_makes_it_later() {
    let usual = Scene::cold().start_left().peak[0];
    assert!(Scene::cold().with(|inputs| inputs.each[0].bleed = 1.0).start_left().peak[0] > usual + 50.0);
    let after = |enrich: bool| {
        let scene = Scene::cold().with(|inputs| (inputs.outside, inputs.each[0].enrich) = (-35.0, enrich));
        let scene = scene.with(|inputs| inputs.each[0].start = true).run(5.0);
        scene.with(|inputs| inputs.each[0].condition = 19.9).run(4.0).now.orders()[0].fuel
    };
    assert_eq!((after(false), after(true)), (false, true));
}

#[test]
fn the_button_pressed_again_ends_the_start() {
    let scene = Scene::cold().with(|inputs| inputs.each[0].start = true).run(3.0);
    let scene = scene.with(|inputs| inputs.each[0].start = false);
    assert!(!scene.now.orders()[0].starter && !scene.now.orders()[0].ignition);
}

#[test]
fn cold_cross_start_asks_for_the_tie_while_the_starter_turns() {
    let scene = Scene::cold().with(|inputs| inputs.cold_cross = true);
    assert!(!scene.now.crossing());
    let scene = scene.with(|inputs| inputs.each[1].start = true);
    assert!(scene.now.crossing());
    let scene = scene.with(|inputs| inputs.each[1].start = false);
    assert!(!scene.now.crossing());
    let scene = scene.with(|inputs| inputs.each[0].start = true);
    assert!(scene.now.orders()[0].starter && !scene.now.crossing(), "once for each engine: AOM volume 1, page 233");
    let scene = scene.with(|inputs| inputs.cold_cross = false).with(|inputs| inputs.cold_cross = true);
    assert!(scene.now.crossing());
}

#[test]
fn an_engine_without_feed_or_flame_goes_out_and_can_be_lit_again() {
    let dry = Scene::cruise().with(|inputs| inputs.each[0].feed = false);
    assert_eq!(dry.now.orders().map(|orders| orders.fuel), [false, true]);
    let mut out = Scene::cruise().fail(Fault::FlameOut2).run(25.0);
    assert_eq!(out.now.orders().map(|orders| orders.fuel), [true, false]);
    assert!(out.now.each[1].start.sparks, "the selector is on START");
    out.faults = Faults::default();
    out.inputs.each[1].nh = 20.0;
    assert!(out.run(3.0).now.orders()[1].fuel);
}

/// QRH, PDF page 30: the igniters come on by themselves under 60 %, and the relight has failed under 20 %.
#[test]
fn an_engine_that_runs_down_is_lit_again_by_itself() {
    let mut scene = Scene::cruise();
    scene.inputs.each.iter_mut().for_each(|one| one.selector = Selector::Off);
    let mut scene = scene.fail(Fault::FlameOut1).run(1.0);
    let mut sparks = |nh: f64| {
        scene.inputs.each[0].nh = nh;
        scene.now.step(&scene.inputs, &scene.electrics, &Pulled::default(), scene.faults, STEP);
        scene.now.each[0].start.sparks
    };
    assert_eq!([70.0, 59.0, 30.0, 19.0, 30.0].map(&mut sparks), [false, true, true, false, false]);
}

/// AOM volume 1, PDF pages 129 and 143.
#[test]
fn the_control_s_lamp_goes_out_at_25_percent() {
    let mut scene = Scene::cold().run(1.0);
    let mut fails = |nh: f64| {
        scene.inputs.each[0].nh = nh;
        scene.now.step(&scene.inputs, &scene.electrics, &Pulled::default(), scene.faults, STEP);
        scene.now.each[0].control.fail
    };
    assert_eq!([0.0, 24.0, 26.0].map(&mut fails), [true, true, false]);
}

#[test]
fn the_simulator_s_own_flame_out_is_believed() {
    let mut now = Engines::default();
    let mut scene = Scene::cruise();
    scene.inputs.each[0].burns = false;
    now.each = scene.now.each.clone();
    now.begun = [true; 2];
    for _ in 0..400 {
        now.step(&scene.inputs, &scene.electrics, &Pulled::default(), Faults::default(), STEP);
    }
    assert_eq!(now.orders().map(|orders| orders.fuel), [false, true]);
}

#[test]
fn engines_that_run_when_they_are_taken_over_keep_running() {
    let (warm, mut scene) = (Scene::cruise().inputs, Scene::cold().run(1.0));
    assert!(scene.now.orders().iter().all(|orders| !orders.fuel));
    scene.inputs = warm;
    [0, 1].iter().for_each(|&side| scene.now.take_over(side));
    let scene = scene.run(1.0);
    assert!(scene.now.orders().iter().all(|orders| orders.fuel && !orders.feather));
    let scene = scene.with(|inputs| inputs.each[0].condition = 0.0);
    assert_eq!(scene.now.orders().map(|orders| orders.fuel), [false, true]);
}

#[test]
fn a_lost_control_leaves_the_lower_schedule_and_the_lamp() {
    let healthy = Scene::cruise();
    assert_eq!((healthy.now.orders()[0].nh, healthy.now.each[0].control.fail), (None, false));
    for scene in [
        Scene::cruise().with(|inputs| inputs.each[0].manual = true),
        Scene::cruise().fail(Fault::EngineControl1),
        Scene::cruise().pull(&["I1", "D15"]),
    ] {
        let scene = scene.run(5.0);
        assert!(scene.now.each[0].control.fail && !scene.now.each[1].control.fail);
        assert!(scene.now.orders()[0].nh.is_some_and(|nh| nh < 95.0 - 2.0), "{:?}", scene.now.orders()[0]);
    }
    let fed = Scene::cruise().pull(&["I1"]);
    assert!(fed.now.each[0].control.on, "one of its two feeds is enough");
}

/// Quick reference handbook, PDF page 33: the engine gains speed slower with the electronic control off.
#[test]
fn without_the_electronic_control_power_comes_slower_but_goes_at_once() {
    let order = |power: f64, seconds: f64| {
        let mut one = Scene::cruise().with(|inputs| inputs.each[0].manual = true).inputs.each[0];
        let mut control = super::control::Control::default();
        (one.power, one.nh) = (100.0 - power, 80.0 - power / 100.0);
        for _ in 0..50 {
            control.step(&one, true, true, false, false, None, STEP);
        }
        one.power = power;
        for _ in 0..(seconds / STEP) as usize {
            control.step(&one, true, true, false, false, None, STEP);
        }
        control.nh
    };
    let (soon, late) = (order(100.0, 2.0).unwrap(), order(100.0, 10.0).unwrap());
    assert!((84.0..87.0).contains(&soon), "{soon}");
    assert!((late - 96.0).abs() < 0.1, "{late}");
    assert!(order(0.0, 2.0 * STEP).is_none_or(|nh| nh < 76.0));
}

#[test]
fn a_fault_at_take_off_costs_no_power() {
    let scene = Scene::take_off();
    let before = scene.inputs.each[0].nh;
    let scene = scene.fail(Fault::EngineControl1).run(10.0);
    assert!((scene.inputs.each[0].nh - before).abs() < 0.5);
    let climb = scene.with(|inputs| inputs.each[0].condition = 60.0).run(10.0);
    assert!(climb.inputs.each[0].nh < before - 2.0, "the condition lever ends it too: chapter 73, page 14");
    let scene = Scene::take_off().fail(Fault::EngineControl1).with(|inputs| inputs.each[0].power = 50.0).run(10.0);
    assert!(scene.inputs.each[0].nh < 88.0);
}

/// P&WC training manual, pages 154 and 156.
#[test]
fn the_second_overspeed_stage_cuts_fuel_without_the_electronic_control() {
    let mut scene = Scene::cruise().with(|inputs| inputs.each[0].manual = true);
    let mut asked = |np: f64| {
        scene.inputs.each[0].np = np;
        scene.now.step(&scene.inputs, &scene.electrics, &Pulled::default(), scene.faults, STEP);
        scene.now.orders()[0].nh.unwrap()
    };
    let calm = asked(100.0);
    assert_eq!(asked(109.0), calm);
    assert!((asked(112.0) - (calm - 9.0)).abs() < 1e-6);
    assert_eq!(asked(160.0), control::IDLE - 8.0, "the fire stays lit");
}

#[test]
fn the_overspeed_test_switches_the_control_off_until_it_is_reset() {
    let scene = Scene::idle().with(|inputs| inputs.each[0].speed_test = true);
    assert!(scene.now.each[0].control.fail);
    let scene = scene.with(|inputs| inputs.each[0].speed_test = false);
    assert!(scene.now.each[0].control.fail, "it stays off");
    let scene = scene.with(|inputs| inputs.each[0].manual = true).with(|inputs| inputs.each[0].manual = false);
    assert!(scene.now.each[0].control.on);
    let mut fast = Scene::take_off();
    fast.inputs.each[0].nh = 104.0;
    assert!(fast.run(0.1).now.each[0].control.fail);
}

#[test]
fn trim_moves_the_speed_a_little() {
    let scene = Scene::cruise().with(|inputs| inputs.each[1].trim = 7.0).run(10.0);
    assert!((scene.inputs.each[1].nh - scene.inputs.each[0].nh - 1.75).abs() < 0.1);
}

#[test]
fn fuel_holds_the_propeller_s_speed_on_the_ground() {
    let speed =
        |condition: f64| Scene::idle().with(|inputs| inputs.each[0].condition = condition).run(60.0).inputs.each[0].np;
    assert!((speed(39.5) - 66.0).abs() < 1.0, "MIN {:.1}", speed(39.5));
    assert!((speed(100.0) - 74.0).abs() < 1.0, "MAX {:.1}", speed(100.0));
}

/// Seen in the simulator on 2026-12-31: after a landing at MAX the propellers fell to 50 % and the alternators went off.
#[test]
fn a_propeller_that_is_still_fast_from_the_flight_does_not_take_all_the_fuel_away() {
    let mut scene = Scene::idle().with(|inputs| inputs.each[0].condition = 100.0).run(30.0);
    let mut asked = |np: f64, seconds: f64| {
        for _ in 0..(seconds / STEP) as u32 {
            scene.inputs.each[0].np = np;
            scene.now.step(&scene.inputs, &scene.electrics, &Pulled::default(), scene.faults, STEP);
        }
        scene.now.orders()[0].nh.unwrap_or(75.0)
    };
    assert!(asked(100.0, 15.0) >= 75.0);
    assert!(asked(60.0, 0.1) > 76.5, "it answers at once");
}

#[test]
fn the_condition_lever_feathers_and_cuts_off() {
    let scene = Scene::idle().with(|inputs| inputs.each[0].condition = 19.9).run(1.0);
    let left = scene.now.orders()[0];
    assert!(left.feather && left.fuel);
    let scene = scene.with(|inputs| inputs.each[0].condition = 0.0);
    assert!(!scene.now.orders()[0].fuel);
}

#[test]
fn the_button_the_fire_button_and_their_pump() {
    let scene = Scene::cruise().with(|inputs| inputs.each[1].feather = true).run(1.0);
    assert!(scene.now.orders()[1].feather && scene.now.each[1].propeller.pumping);
    assert!(!scene.run(20.0).now.each[1].propeller.pumping, "the pump stops after 20 s");
    assert!(
        !Scene::cruise().pull(&["D22"]).with(|inputs| inputs.each[1].feather = true).run(1.0).now.orders()[1].feather
    );
    let scene = Scene::cruise().with(|inputs| inputs.each[0].fire = true).run(1.0);
    assert!(scene.now.orders()[0].feather && !scene.now.orders()[0].fuel);
    // the first one's solenoid bars the other's
    let scene = scene.with(|inputs| inputs.each[1].feather = true).run(1.0);
    assert!(!scene.now.orders()[1].feather);
    assert!(scene.with(|inputs| inputs.each[1].condition = 19.9).run(1.0).now.orders()[1].feather);
    let test = Scene::cold().with(|inputs| inputs.each[0].pump_test = true).run(3.0);
    assert!((test.now.each[0].propeller.pressure - 800.0).abs() < 50.0);
}

#[test]
fn autofeather_takes_the_failed_engine_and_only_that_one() {
    let scene = Scene::take_off();
    assert!(scene.now.autofeather.armed);
    let mut scene = scene.fail(Fault::FlameOut1).run(1.0);
    scene.inputs.each[0].nh = 70.0;
    let scene = scene.run(0.3);
    assert!(!scene.now.orders()[0].feather, "it waits half a second");
    let scene = scene.run(2.0);
    assert_eq!(scene.now.orders().map(|orders| orders.feather), [true, false]);
    assert!(!scene.now.autofeather.armed && scene.now.each[0].propeller.pumping);
    let scene = scene.fail(Fault::FlameOut2).run(20.0);
    assert!(!scene.now.orders()[1].feather);
}

#[test]
fn autofeather_is_armed_at_take_off_only() {
    let armed = |change: fn(&mut Inputs)| Scene::take_off().with(change).run(3.0).now.autofeather.armed;
    assert!(armed(|_| ()));
    assert!(!armed(|inputs| inputs.autofeather = false));
    assert!(!armed(|inputs| inputs.each[1].power = 60.0));
    assert!(Scene::take_off().pull(&["D6"]).now.autofeather.armed);
    assert!(Scene::take_off().pull(&["W1"]).now.autofeather.armed);
    assert!(!Scene::take_off().pull(&["W1", "D24"]).run(2.0).now.autofeather.armed);
    let blind = Scene::take_off().pull(&["D6", "D12"]).run(2.0);
    assert!(!blind.now.autofeather.armed && !blind.now.orders()[0].feather, "no signal is no failure");
}

#[test]
fn the_autofeather_test() {
    let scene = Scene::idle().with(|inputs| {
        inputs.autofeather = true;
        inputs.each.iter_mut().for_each(|one| (one.condition, one.feather_test) = (100.0, true));
    });
    assert!(scene.now.autofeather.armed);
    let scene = scene.with(|inputs| inputs.each[0].feather_test = false).run(1.5);
    assert_eq!(scene.now.orders().map(|orders| orders.feather), [true, false]);
    let scene = scene.with(|inputs| inputs.each[1].feather_test = false).run(2.0);
    assert_eq!(scene.now.orders().map(|orders| orders.feather), [false, false]);
}

#[test]
fn lost_oil_empties_the_engine_and_locks_the_pitch() {
    let scene = Scene::cruise();
    let before = scene.inputs.each[0].blade;
    let scene = scene.fail(Fault::OilLoss1).run(130.0);
    let left = &scene.now.each[0];
    assert!(left.oil.pressure < 1.0 && left.propeller.low);
    assert_eq!(scene.now.orders()[0].blade, Some(before));
    assert!(scene.now.each[1].oil.pressure > 55.0 && left.oil.heat > scene.now.each[1].oil.heat + 5.0);
    // the pump has oil of its own, and the button starts it
    assert!(!scene.now.orders()[0].feather);
    assert!(scene.with(|inputs| inputs.each[0].feather = true).run(2.0).now.orders()[0].feather);
}

#[test]
fn a_propeller_that_does_not_feather() {
    let scene = Scene::cruise().fail(Fault::Feathering1).with(|inputs| inputs.each[0].feather = true).run(5.0);
    assert!(!scene.now.orders()[0].feather && scene.now.each[0].propeller.solenoid);
}

/// Quick reference handbook, PDF page 34: where the lever does not feather it, the button is to.
#[test]
fn a_dead_condition_lever_leaves_the_button() {
    let lever = |inputs: &mut Inputs| inputs.each[0].condition = 19.9;
    let scene = Scene::cruise().fail(Fault::FeatherLever1).with(lever).run(5.0);
    assert!(!scene.now.orders()[0].feather);
    assert!(scene.with(|inputs| inputs.each[0].feather = true).run(1.0).now.orders()[0].feather);
}

#[test]
fn a_propeller_may_feather_by_itself() {
    let scene = Scene::cruise().fail(Fault::SelfFeather1).run(1.0);
    assert_eq!(scene.now.orders().map(|orders| orders.feather), [true, false]);
}

#[test]
fn the_overspeed_governor_and_its_test() {
    let mut scene = Scene::cruise();
    scene.inputs.each[0].np = 110.0;
    let blade = scene.inputs.each[0].blade;
    scene.step();
    assert!(scene.now.orders()[0].blade.is_some_and(|angle| angle > blade));
    // power levers slammed forward: seen in the simulator, where it then held 104 % for good, and the fuel control took
    // half of the torque away. It must turn on until the simulator's own governor can have the blades back.
    let mut scene = Scene::take_off();
    let mut turned = [0.0; 2];
    for (np, turned) in [126.0, 104.0].into_iter().zip(&mut turned) {
        for _ in 0..(3.0 / STEP) as u32 {
            scene.inputs.each[0].np = np;
            scene.step();
        }
        *turned = scene.now.orders()[0].blade.unwrap();
    }
    assert!(turned[1] > turned[0] + 5.0, "{turned:?}");
    scene.inputs.each[0].np = 100.5;
    scene.step();
    assert_eq!(scene.now.orders()[0].blade, None);
    let scene = Scene::idle().with(|inputs| (inputs.each[0].condition, inputs.each[0].power) = (100.0, 20.0)).run(20.0);
    assert!(scene.inputs.each[0].np > 79.0);
    let scene = scene.with(|inputs| inputs.each[0].governor_test = true).run(60.0);
    assert!((scene.inputs.each[0].np - 75.0).abs() < 1.5, "{:.1}", scene.inputs.each[0].np);
    let scene = scene.with(|inputs| inputs.each[0].governor_test = false).run(30.0);
    assert_eq!(scene.now.orders()[0].blade, None);
}

#[test]
fn low_pitch_in_flight_is_driven_out() {
    let mut scene = Scene::cruise();
    scene.inputs.each[1].blade = 10.0;
    scene.step();
    assert!(scene.now.orders()[1].blade.is_some_and(|angle| angle > 15.5));
    assert_eq!(scene.run(2.0).now.orders()[1].blade, None);
    assert!(Scene::idle().with(|inputs| inputs.each[0].idle_test = true).now.orders()[0].blade.is_some());
}

/// Quick reference handbook, PDF pages 36 and 37.
#[test]
fn an_engine_that_surges_swings_until_flight_idle() {
    let mut scene = Scene::cruise().fail(Fault::Surge1).run(5.0);
    let (mut least, mut most) = (f64::MAX, f64::MIN);
    for _ in 0..(3.0 / STEP) as u32 {
        scene.step();
        let nh = scene.now.orders()[0].nh.unwrap();
        (least, most) = (least.min(nh), most.max(nh));
    }
    assert!(most - least > 8.0 && least > 75.0, "{least:.1} {most:.1}");
    assert_eq!(scene.now.each[1].control.dip, 0.0);
    let scene = scene.with(|inputs| inputs.each[0].power = 10.5).run(2.0);
    assert!(scene.now.each[0].control.dip == 0.0 && scene.now.each[0].start.burning);
}

/// Quick reference handbook, PDF page 45: the lever cannot feather it, the button's pump has oil of its own.
#[test]
fn a_propeller_without_oil_is_locked_until_its_pump_runs() {
    let scene = Scene::cruise().fail(Fault::PropellerOil1).run(5.0);
    let left = &scene.now.each[0];
    assert!(left.propeller.low && left.oil.pressure > 50.0 && !scene.now.each[1].propeller.low);
    let blade = scene.now.orders()[0].blade;
    assert!(blade.is_some());
    let scene = scene.with(|inputs| (inputs.each[0].power, inputs.each[0].condition) = (10.0, 19.9)).run(5.0);
    assert!(!scene.now.orders()[0].feather && scene.now.orders()[0].blade == blade);
    let scene = scene.with(|inputs| inputs.each[0].feather = true).run(60.0);
    assert!(scene.now.orders()[0].feather);
}

/// Quick reference handbook, PDF pages 47 and 48.
#[test]
fn a_propeller_without_governor_runs_fine_and_can_be_feathered() {
    let before = Scene::cruise().inputs.each[0].blade;
    let mut scene = Scene::cruise().fail(Fault::Overspeed1).run(5.0);
    assert_eq!(scene.now.orders()[0].blade, Some(before - 10.0));
    // the overspeed governor has no say either
    scene.inputs.each[0].np = 112.0;
    scene.step();
    assert_eq!(scene.now.orders()[0].blade, Some(before - 10.0));
    let scene = scene.with(|inputs| (inputs.each[0].power, inputs.each[0].condition) = (10.0, 19.9)).run(5.0);
    assert!(scene.now.orders()[0].feather);
}

/// Quick reference handbook, PDF page 44: seen at low power only, with speed and torque that swing.
#[test]
fn blades_slip_below_flight_idle_and_the_overspeed_governor_catches_them() {
    let mut scene = Scene::cruise().fail(Fault::LowPitch1).run(5.0);
    assert_eq!(scene.now.orders()[0].blade, None);
    (scene.inputs.each[0].blade, scene.inputs.each[1].blade) = (18.0, 18.0);
    let mut least = f64::MAX;
    for _ in 0..(3.0 / STEP) as u32 {
        scene.step();
        least = least.min(scene.now.orders()[0].blade.unwrap_or(99.0));
    }
    assert!(least < 12.0 && scene.now.orders()[1].blade.is_none(), "{least}");
    scene.inputs.each[0].np = 112.0;
    scene.step();
    let slipped = scene.now.orders()[0].blade.unwrap();
    scene.inputs.each[0].np = 112.0;
    scene.step();
    assert!(scene.now.orders()[0].blade.unwrap() > slipped);
    let scene = scene.with(|inputs| inputs.each[0].condition = 19.9).run(5.0);
    assert!(scene.now.orders()[0].feather);
}

#[test]
fn the_propellers_fall_into_step_below_max() {
    let scene = Scene::cruise();
    assert!(!Scene::take_off().now.sync.holds);
    assert!(scene.run(15.0).now.sync.lit);
    assert!(!Scene::cruise().pull(&["D18"]).run(15.0).now.sync.holds);
    assert!(!Scene::cruise().run(15.0).with(|inputs| inputs.each[0].feather = true).run(1.0).now.sync.holds);
}

#[test]
fn every_engine_failure_is_felt() {
    for &fault in &Fault::ALL[Fault::FlameOut1 as usize..=Fault::SelfFeather2 as usize] {
        let play = |scene: Scene| {
            let scene =
                scene.run(1.0).with(|inputs| inputs.each.iter_mut().for_each(|one| one.condition = 19.9)).run(5.0);
            let scene = scene.with(|inputs| inputs.each.iter_mut().for_each(|one| one.condition = 0.0)).run(40.0);
            let start =
                |inputs: &mut Inputs| inputs.each.iter_mut().for_each(|one| (one.start, one.condition) = (true, 19.9));
            let scene = scene.with(start).run(20.0);
            format!("{:?} {:?}", scene.peak, scene.now)
        };
        assert_ne!(play(Scene::cruise()), play(Scene::cruise().fail(fault)), "{}", fault.name());
    }
}

#[test]
fn feathered_blades_are_held_there() {
    let mut scene = Scene::idle().run(1.0);
    assert_eq!(scene.now.orders()[0].blade, None);
    scene.inputs.each[0].condition = 19.9;
    scene = scene.run(1.0);
    assert!(scene.now.orders()[0].blade.is_some_and(|angle| angle > 0.0 && angle < 50.0), "on their way");
    scene = scene.run(5.0);
    assert_eq!(scene.now.orders()[0].blade, Some(77.0));
    scene.inputs.each[0].condition = 39.5;
    scene = scene.run(2.0);
    assert_eq!(scene.now.orders()[0].blade, None, "the governor has them again");
}

#[test]
fn the_left_gauges_read_a_little_less_and_the_engines_are_told_the_same() {
    let scene = Scene::cruise();
    let shown = |scene: &Scene, i: usize| gauges::gauges(i, &scene.inputs.each[i], &scene.now.each[i]);
    let (left, right) = (shown(&scene, 0), shown(&scene, 1));
    let less = [
        (left.torque - right.torque, -1.0),
        (left.nh - right.nh, -0.3),
        (left.itt - right.itt, -8.0),
        (left.oil_heat - right.oil_heat, 3.0),
        (left.oil_pressure - right.oil_pressure, -2.0),
    ];
    for (is, wanted) in less {
        assert!((is - wanted).abs() < 1e-9, "{is} {wanted}");
    }
    assert_eq!((right.torque, right.nh), (scene.inputs.each[1].torque, scene.inputs.each[1].nh));
    assert_eq!((gauges::flow(0, 1000.0), gauges::flow(1, 1000.0), gauges::flow(0, 0.0)), (985.0, 1000.0, 0.0));
    assert_eq!(scene.now.orders()[0], scene.now.orders()[1]);
    // a standing engine shows nothing, and the air's temperature
    let cold = Scene::cold();
    assert_eq!(shown(&cold, 0), shown(&cold, 1));
    assert_eq!((shown(&cold, 0).torque, shown(&cold, 0).nh), (0.0, 0.0));
    assert!((shown(&cold, 0).itt - 15.0).abs() < 0.1 && (shown(&cold, 0).oil_heat - 15.0).abs() < 0.1);
}
