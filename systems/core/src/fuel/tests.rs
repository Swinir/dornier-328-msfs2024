//! Scenes from the manuals: what the crew does, and what the fuel system must then do. Pages are those of the PDF file
//! of the operating manual, volume 2; MEL is the minimum equipment list, whose checks before a flight are scenes too.
use super::gauge::Shown;
use super::refuel::{Order, Panel, Transfer, Trim};
use super::signals::Signals;
use super::*;
use crate::clock::STEP;

struct Scene {
    now: Fuel,
    inputs: Inputs,
    supply: Supply,
    faults: Faults,
}

const FULL: [f64; 3] = [2182.6, 1395.5, 187.4];
const L: usize = 0;
const R: usize = 1;

impl Scene {
    /// Standing with power on the buses, full tanks and all buttons in but the electric pumps' own.
    fn parked() -> Self {
        let inputs = Inputs {
            tanks: [FULL; 2],
            automatic: [true; 2],
            jet: [true; 2],
            on_ground: true,
            outside: 15.0,
            ..Default::default()
        };
        let supply = Supply { ..Supply::ALL };
        Scene { now: Fuel::default(), inputs, supply, faults: Faults::default() }.run(8.0)
    }

    /// In the air with both engines running.
    fn cruise() -> Self {
        let mut scene = Scene::parked();
        scene.inputs.wanted = [true; 2];
        scene.inputs.speed = [95.0; 2];
        scene.inputs.flow = [700.0; 2];
        scene.inputs.on_ground = false;
        scene.run(20.0)
    }

    fn run(mut self, seconds: f64) -> Self {
        for _ in 0..(seconds / STEP).round() as u32 {
            self.now.step(&self.inputs, &self.supply, self.faults, STEP);
        }
        self
    }

    fn with(mut self, change: impl FnOnce(&mut Inputs)) -> Self {
        change(&mut self.inputs);
        self.run(8.0)
    }

    fn supplied(mut self, change: impl FnOnce(&mut Supply)) -> Self {
        change(&mut self.supply);
        self.run(8.0)
    }

    fn fail(mut self, fault: Fault) -> Self {
        self.faults.set(fault, true);
        self.run(8.0)
    }

    fn told(&self) -> Signals {
        self.now.signals(&self.inputs)
    }
}

#[test]
fn cold_and_dark_nothing_runs_and_the_valves_are_shut() {
    let mut fuel = Fuel::default();
    for _ in 0..200 {
        fuel.step(&Inputs { tanks: [FULL; 2], ..Default::default() }, &Supply::default(), Faults::default(), STEP);
    }
    assert_eq!((fuel.runs, fuel.inlet, fuel.crossfeed.open), ([false; 2], [0.0; 2], 0.0));
    assert!(fuel.shut_off.iter().all(|valve| valve.open == 0.0));
}

#[test]
fn before_the_start_auto_runs_the_electric_pumps_and_an_engine_takes_over() {
    // MEL 28-4: AUTO in with the engines off shows ELPMP ON and JETPMP FAIL until the engine runs
    let scene = Scene::parked();
    assert_eq!((scene.now.runs, scene.told().jet_fail), ([true; 2], [true; 2]));
    assert_eq!(scene.told().electric_fail, [false; 2]);
    assert_eq!(scene.now.inlet, [0.0; 2], "the shut-off valves are closed");
    let scene = scene.with(|i| i.automatic = [false; 2]);
    assert_eq!(scene.now.runs, [false; 2]);
    let scene = scene.with(|i| i.automatic = [true; 2]).with(|i| i.wanted[L] = true);
    assert!(scene.now.inlet[L] > 15.0 && scene.now.inlet[R] == 0.0);
    let scene = scene.with(|i| (i.speed[L], i.flow[L]) = (68.0, 300.0));
    assert_eq!((scene.now.runs, scene.told().jet_fail), ([false, true], [false, true]));
    assert!(scene.now.inlet[L] > LOW_INLET, "the jet pump feeds it alone");
}

#[test]
fn an_engine_with_no_pump_sucks_what_it_can() {
    // QRH, PDF page 141: the crew flies on, with care
    let alone = || Scene::cruise().with(|i| i.automatic[L] = false).fail(Fault::JetPump1).run(60.0);
    let scene = alone();
    assert!(!scene.now.delivers(L) && scene.now.feeds(L));
    assert!(!alone().with(|i| i.flow[L] = 1100.0).run(2.0).now.feeds(L), "too much for its own pump");
    let scene = scene.with(|i| i.tanks[L] = [0.0; 3]).run(2.0);
    assert!(!scene.now.feeds(L) && scene.now.feeds(R), "an empty tank");
    assert!(!Scene::cruise().with(|i| i.wanted[L] = false).run(8.0).now.feeds(L), "a closed valve");
    assert!(!alone().with(|i| i.speed[L] = 20.0).run(2.0).now.feeds(L), "no start without a pump");
}

#[test]
fn an_engine_with_no_pump_has_low_pressure() {
    let scene = Scene::cruise().with(|i| i.automatic[L] = false).fail(Fault::JetPump1);
    assert!(scene.now.inlet[L] < LOW_INLET && scene.now.inlet[R] > LOW_INLET);
    assert_eq!((scene.told().jet_fail, scene.told().pressure_low), ([true, false], [true, false]));
    assert_eq!((scene.now.delivers(L), scene.now.delivers(R)), (false, true));
    let scene = scene.with(|i| i.electric[L] = true);
    assert!(scene.now.inlet[L] > 15.0 && scene.now.delivers(L));
    assert_eq!(scene.told().jet_fail, [true, false], "the electric pump does not hide the broken one");
}

#[test]
fn auto_brings_the_electric_pump_when_the_jet_pump_fails() {
    let scene = Scene::cruise();
    assert_eq!(scene.now.runs, [false; 2]);
    let scene = scene.fail(Fault::JetPump2);
    assert_eq!((scene.now.runs, scene.now.delivers(R)), ([false, true], true));
    let scene = scene.fail(Fault::PumpAuto2);
    assert_eq!((scene.now.runs[R], scene.told().automatic_fail), (false, [false, true]));
    assert!(!scene.now.delivers(R));
    let scene = scene.with(|i| i.electric[R] = true);
    assert!(scene.now.runs[R] && scene.now.delivers(R), "the button works without AUTO");
}

#[test]
fn a_pulled_breaker_stops_the_electric_pump_with_a_warning() {
    // MEL 28-4 and 28-9
    let scene = Scene::parked().supplied(|s| s.electric[R] = false);
    assert_eq!((scene.told().electric_fail, scene.now.runs), ([false, true], [true, false]));
    let scene = scene.supplied(|s| s.electric[R] = true).fail(Fault::ElectricPump1);
    assert_eq!(scene.told().electric_fail, [true, false]);
}

#[test]
fn jet_pumps_stop_by_a_valve_that_needs_power() {
    let scene = Scene::cruise().with(|i| i.jet[L] = false);
    assert_eq!((scene.now.jets[L], scene.told().jet_fail[L], scene.now.runs[L]), (0.0, false, true));
    let scene = scene.supplied(|s| s.motive[L] = false);
    assert!(scene.now.jets[L] > JET_LEAST && !scene.now.runs[L]);
}

#[test]
fn crossfeed_feeds_both_engines_from_one_side() {
    // page 370: LH is the left engine from the right group; its own pumps go off and the other side's AUTO runs
    let own = Scene::cruise().now.drawn;
    assert!(own.iter().all(|flow| (flow - 700.0).abs() < 1.0), "closed, each engine drinks from its own side: {own:?}");
    let scene = Scene::cruise().with(|i| i.crossfeed = Crossfeed::Left);
    assert_eq!((scene.now.crossfeed.open, scene.now.jets[L], scene.now.runs), (1.0, 0.0, [false, true]));
    assert!(scene.now.inlet[L] > 15.0 && (scene.now.inlet[L] - scene.now.inlet[R]).abs() < 1e-9);
    let drawn = scene.now.drawn;
    assert!(drawn[L] == 0.0 && (drawn[R] - 1400.0).abs() < 1.0, "{drawn:?}");
    let told = scene.told();
    assert!(told.crossfeed_open && !told.crossfeed_fail && told.jet_fail == [false; 2] && told.jet_on == [false; 2]);
    let scene = scene.with(|i| i.electric[L] = true);
    assert_eq!(scene.told().electric_on, [true, false], "page 373: a pump on the side that is fed");
    let scene = scene.with(|i| (i.electric[L], i.crossfeed) = (false, Crossfeed::Off));
    assert_eq!((scene.now.crossfeed.open, scene.now.runs), (0.0, [false; 2]));
}

/// AOM volume 1, PDF pages 127 and 178.
#[test]
fn the_auxiliary_power_unit_has_its_fuel_from_the_right() {
    let parked = Scene::parked().run(5.0);
    assert!(parked.now.delivers_unit(), "AUTO runs the right electric pump");
    let burns = parked.with(|i| i.unit = 90.0).run(1.0);
    assert!(burns.now.delivers_unit() && burns.now.unit[0] == 0.0 && (burns.now.unit[1] - 90.0).abs() < 0.1);
    let off = burns.with(|i| i.automatic[1] = false).run(1.0);
    assert!(!off.now.delivers_unit() && off.now.unit == [0.0; 2]);
    // with the crossfeed valve open it comes from the side whose pumps push
    let across = Scene::cruise().with(|i| (i.crossfeed, i.unit) = (Crossfeed::Right, 90.0)).run(5.0);
    assert!(across.now.unit[0] > 80.0 && (across.now.unit[0] + across.now.unit[1] - 90.0).abs() < 0.1);
}

#[test]
fn a_stuck_or_dead_crossfeed_valve_is_told_after_five_seconds() {
    let mut scene = Scene::cruise();
    scene.faults.set(Fault::Crossfeed, true);
    scene.inputs.crossfeed = Crossfeed::Right;
    let scene = scene.run(4.0);
    assert!(!scene.told().crossfeed_fail);
    let scene = scene.run(1.5);
    assert!(scene.told().crossfeed_fail && !scene.told().crossfeed_open);
    // MEL 28-14: the breaker of the selected side
    let scene = Scene::cruise().with(|i| i.crossfeed = Crossfeed::Right).supplied(|s| s.crossfeed[R] = false);
    assert!(scene.told().crossfeed_fail && scene.told().crossfeed_open);
    let scene = scene.supplied(|s| s.crossfeed[R] = true);
    assert!(!scene.told().crossfeed_fail);
}

#[test]
fn levers_and_fire_buttons_move_the_shut_off_valves() {
    // page 388: the hot bus closes the valve for the fire button
    let scene = Scene::cruise().supplied(|s| s.shut_off = [false; 2]).with(|i| i.wanted[L] = false);
    assert_eq!(scene.now.shut_off[L].open, 1.0, "without power it stays");
    assert!(scene.told().shut_off_fail[L]);
    let scene = scene.with(|i| i.fire[L] = true);
    assert_eq!((scene.now.shut_off[L].open, scene.now.shut_off[R].open), (0.0, 1.0));
    assert!(scene.now.inlet[L] == 0.0 && !scene.told().shut_off_fail[L]);
    let scene = Scene::cruise().fail(Fault::ShutOff2).with(|i| i.fire[R] = true);
    assert!(scene.now.shut_off[R].open == 1.0 && scene.told().shut_off_fail == [false, true]);
}

#[test]
fn low_level_is_told_after_ten_seconds_and_brings_the_electric_pump() {
    // page 375: the feeder under 180 lb and the outer tank under 70 lb; page 374: the feeder under 170 lb
    let mut scene = Scene::cruise();
    scene.inputs.tanks[L] = [0.0, 60.0, 175.0];
    let scene = scene.run(9.0);
    assert!(!scene.told().level_low[L]);
    let scene = scene.run(6.0);
    assert_eq!((scene.told().level_low, scene.told().feeder_low), ([true, false], [false; 2]));
    assert!(scene.now.runs[L]);
    let scene = scene.with(|i| i.tanks[L] = [0.0, 0.0, 165.0]);
    assert!(scene.told().feeder_low[L]);
    let scene = scene.fail(Fault::LowSensor1);
    assert_eq!((scene.told().level_low[L], scene.told().low_fail), (false, [true, false]));
}

#[test]
fn the_last_fuel_needs_both_pumps_and_the_transfer() {
    // page 391: 30 lb of the feeder with one pump, 200 lb of the wing without the transfer pumps
    let low = |tanks| move |i: &mut Inputs| i.tanks[L] = tanks;
    assert!(Scene::cruise().with(low([0.0, 0.0, 25.0])).now.delivers(L));
    assert!(!Scene::cruise().fail(Fault::JetPump1).with(low([0.0, 0.0, 25.0])).now.delivers(L));
    assert!(Scene::cruise().fail(Fault::JetPump1).with(low([0.0, 0.0, 35.0])).now.delivers(L));
    assert!(!Scene::cruise().with(low([0.0; 3])).now.delivers(L));
    assert!(!Scene::cruise().fail(Fault::Transfer1).with(low([0.0, 10.0, 187.4])).now.delivers(L));
    assert!(Scene::cruise().fail(Fault::Transfer1).with(low([0.0, 30.0, 187.4])).now.delivers(L));
}

#[test]
fn the_transfer_is_tested_before_the_start_only() {
    let scene = Scene::parked().fail(Fault::Transfer1).run(10.0);
    assert_eq!(scene.told().transfer, [false; 2], "QRH, PDF page 153: only with less than 160 lb in the feeder");
    let scene = scene.with(|i| i.tanks[L] = [2000.0, 1300.0, 150.0]).run(10.0);
    assert_eq!(scene.told().transfer, [true, false]);
    assert_eq!(Scene::cruise().fail(Fault::Transfer1).run(10.0).told().transfer, [false; 2]);
}

#[test]
fn a_failed_gauge_counts_down_from_the_start_or_shows_dashes() {
    // page 375
    let scene = Scene::parked().fail(Fault::Gauge1);
    assert_eq!((scene.now.gauges[L].shown, scene.now.gauges[R].shown), (Shown::Nothing, Shown::Gauged));
    let scene = scene.with(|i| i.counted[L] = Some(2000.0));
    assert_eq!((scene.now.gauges[L].shown, scene.now.gauges[L].pounds), (Shown::Calculated, 2000.0));
    let scene = Scene::cruise().run(3600.0 - 20.0).fail(Fault::Gauge1);
    let gauge = &scene.now.gauges[L];
    // the tanks of the scene do not empty: only the count goes down, by 700 lb in an hour
    assert_eq!(gauge.shown, Shown::Calculated);
    assert!((gauge.pounds - (3765.5 - 700.0)).abs() < 5.0, "{}", gauge.pounds);
    assert!(scene.told().quantity_fail == [true, false] && scene.told().quantity_inexact == [false; 2]);
    assert_eq!(Scene::cruise().fail(Fault::Sensor2).told().quantity_inexact, [false, true]);
}

/// QRH, PDF page 152.
#[test]
fn dirty_fuel_is_told_and_blinds_the_gauge_of_its_side() {
    let scene = Scene::cruise().fail(Fault::FuelDirty1);
    let told = scene.told();
    assert_eq!((told.dirty, told.quantity_fail, told.filter), ([true, false], [true, false], [false; 2]));
    assert_eq!((scene.now.gauges[L].shown, scene.now.gauges[R].shown), (Shown::Calculated, Shown::Gauged));
}

#[test]
fn the_heater_keeps_the_engine_s_fuel_warm() {
    // chapter 73: full heat under 10 degrees, none above 32; the page's photo has 30 at the engine, -10 in the tank
    let scene = Scene::cruise().with(|i| i.outside = -10.0).run(4.0 * 3600.0);
    assert!((scene.now.tank_heat[L] + 10.0).abs() < 1.5 && (29.0..32.0).contains(&scene.now.feed_heat[L]));
    let hot = Scene::cruise().with(|i| i.outside = 40.0).run(4.0 * 3600.0);
    assert!((hot.now.feed_heat[L] - hot.now.tank_heat[L]).abs() < 0.5);
    assert!((scene.now.tank_heat[L] - Scene::cruise().now.tank_heat[L]).abs() > 10.0, "it takes hours");
}

#[test]
fn a_filter_bypass_is_told() {
    assert_eq!(Scene::cruise().fail(Fault::FuelFilter2).told().filter, [false, true]);
    // handbook, PDF page 154: each engine has a low pressure filter besides, which is told apart
    let low = Scene::cruise().fail(Fault::LpFilter1).told();
    assert_eq!((low.lp_filter, low.filter), ([true, false], [false, false]));
}

/// Lets the change of the tanks come back in, as the simulator does.
fn fill(mut scene: Scene, seconds: f64) -> Scene {
    for _ in 0..(seconds / STEP).round() as u32 {
        scene.now.step(&scene.inputs, &scene.supply, scene.faults, STEP);
        scene.inputs.tanks = scene.now.filled(scene.inputs.tanks);
    }
    scene
}
fn total(scene: &Scene) -> f64 {
    scene.inputs.tanks.iter().flatten().sum()
}

#[test]
fn pressure_refuelling_stops_at_the_chosen_amount() {
    let mut scene = Scene::parked();
    scene.inputs.tanks = [[0.0; 3]; 2];
    scene.inputs.panel.trim = Trim::More;
    let mut scene = fill(scene, 30.0);
    let chosen = scene.now.refuel.chosen;
    assert!((chosen - 3000.0).abs() < 10.0, "{chosen}");
    scene.inputs.panel.trim = Trim::Normal;
    scene.inputs.panel.sides = [Order::Refuel; 2];
    let scene = fill(scene, 60.0);
    assert_eq!(total(&scene), 0.0, "no truck and no master switch");
    let mut scene = scene;
    (scene.inputs.panel.master, scene.inputs.panel.truck) = (true, true);
    let scene = fill(scene, 60.0);
    // page 391: about 500 litres a minute
    assert!((total(&scene) / 0.796 / 2.20462 - 500.0).abs() < 25.0, "{}", total(&scene));
    assert!(scene.told().panel_open);
    let scene = fill(scene, 300.0);
    assert!((total(&scene) - chosen).abs() < 20.0);
    assert!((scene.inputs.tanks[L][2] - 187.4).abs() < 0.1, "the feeder first");
    assert_eq!(scene.now.refuel.valves[L].open, 0.0);
}

#[test]
fn it_ends_when_the_wings_are_full_and_never_in_the_air() {
    let mut scene = Scene::parked();
    scene.inputs.tanks = [[2000.0, 1395.5, 187.4]; 2];
    scene.now.refuel.chosen = 7300.0;
    scene.inputs.panel = Panel { master: true, truck: true, sides: [Order::Refuel; 2], ..Default::default() };
    let scene = fill(scene, 120.0);
    assert!((total(&scene) - 7300.0).abs() < 20.0 && scene.now.refuel.full == [true; 2]);
    let mut flying = Scene::cruise();
    flying.inputs.panel = scene.inputs.panel.clone();
    flying.inputs.panel.sides = [Order::Defuel; 2];
    let before = total(&flying);
    assert_eq!(total(&fill(flying, 60.0)), before);
}

#[test]
fn defuelling_and_the_move_from_wing_to_wing() {
    let mut scene = Scene::parked();
    scene.inputs.panel = Panel { master: true, truck: true, sides: [Order::Defuel, Order::Off], ..Default::default() };
    let mut scene = fill(scene, 60.0);
    let sums = scene.inputs.tanks.map(|side| side.iter().sum::<f64>());
    assert!(sums[L] < 3500.0 && (sums[R] - 3765.5).abs() < 0.1);
    assert!((scene.inputs.tanks[L][2] - 187.4).abs() < 0.1, "the inner tank first");
    let before = total(&scene);
    scene.inputs.panel = Panel { master: true, transfer: Transfer::ToLeft, ..Default::default() };
    let scene = fill(scene, 120.0);
    let after = scene.inputs.tanks.map(|side| side.iter().sum::<f64>());
    assert!(after[L] > sums[L] + 50.0 && (total(&scene) - before).abs() < 0.1);
    // page 372: it is the other side's electric pump that pushes
    let stopped = fill(scene.with(|i| i.automatic[R] = false), 60.0);
    let (one, two) = (total(&stopped), stopped.inputs.tanks[L].iter().sum::<f64>());
    let later = fill(stopped, 60.0);
    assert!((later.inputs.tanks[L].iter().sum::<f64>() - two).abs() < 0.1 && (total(&later) - one).abs() < 0.1);
}

#[test]
fn it_appears_in_flight_with_open_valves() {
    let inputs = Inputs {
        tanks: [FULL; 2],
        wanted: [true; 2],
        speed: [95.0; 2],
        flow: [700.0; 2],
        jet: [true; 2],
        automatic: [true; 2],
        ..Default::default()
    };
    let mut fuel = Fuel::default();
    fuel.step(&inputs, &Supply::default(), Faults::default(), STEP);
    assert!(fuel.shut_off.iter().all(|valve| valve.open == 1.0) && fuel.delivers(L) && fuel.delivers(R));
}

#[test]
fn every_failure_is_felt() {
    let (first, last) = (Fault::JetPump1 as usize, Fault::LpFilter2 as usize);
    for &fault in &Fault::ALL[first..=last] {
        let all = |scene: Scene| {
            let flying = (scene.told(), scene.now.leaks);
            let scene = scene.with(|i| i.crossfeed = Crossfeed::Left).with(|i| i.fire = [true; 2]);
            let mut parked = Scene { faults: scene.faults, ..Scene::parked() };
            parked.inputs.tanks = [[2000.0, 1300.0, 150.0]; 2];
            let parked = parked.run(20.0);
            let off = Scene { faults: scene.faults, ..Scene::cruise() };
            let off = off.with(|i| (i.jet, i.automatic) = ([false; 2], [false; 2]));
            (flying, [scene.told(), parked.told(), off.told()])
        };
        assert_ne!(all(Scene::cruise()), all(Scene::cruise().fail(fault)), "{}", fault.name());
    }
}

/// QRH, PDF pages 147 and 150.
#[test]
fn a_pump_that_hangs_runs_on_and_weakens_the_crossfeed() {
    let off = |i: &mut Inputs| (i.jet, i.automatic) = ([false; 2], [false; 2]);
    assert_eq!(Scene::cruise().with(off).told().jet_stays, [false; 2]);
    let scene = Scene::cruise().fail(Fault::ElectricStays1).fail(Fault::JetStays2).with(off);
    assert_eq!((scene.told().electric_stays, scene.told().jet_stays), ([true, false], [false, true]));
    assert!(scene.now.delivers(L) && scene.now.delivers(R));
    let scene = Scene::cruise().fail(Fault::ElectricStays1).with(|i| i.crossfeed = Crossfeed::Left);
    assert!(scene.told().electric_on[L] && scene.now.drawn[L] > 100.0, "{:?}", scene.now.drawn);
    assert!(Scene::cruise().told().electric_stays == [false; 2] && Scene::parked().told().electric_stays == [false; 2]);
}

/// QRH, PDF pages 156 to 158.
#[test]
fn a_leak_in_the_wing_goes_on_and_one_in_the_nacelle_ends_with_the_engine() {
    let lost = |fault, wanted| {
        let mut scene = Scene::cruise().fail(fault);
        scene.inputs.wanted[L] = wanted;
        let scene = fill(scene, 10.0);
        let before = total(&scene);
        let after = fill(scene, 60.0);
        assert!(after.inputs.tanks[R] == FULL && after.now.refuelling() == (before > total(&after)));
        before - total(&after)
    };
    let (wing, nacelle) = (lost(Fault::WingLeak1, true), lost(Fault::NacelleLeak1, true));
    assert!((wing - 48.0).abs() < 1.0 && (nacelle - 48.0).abs() < 1.0, "{wing} {nacelle}");
    assert!((lost(Fault::WingLeak1, false) - wing).abs() < 1.0);
    assert_eq!(lost(Fault::NacelleLeak1, false), 0.0);
}

/// QRH, PDF page 153.
#[test]
fn a_low_feeder_without_low_level_sensors_lowers_the_speed_limit() {
    let low = |i: &mut Inputs| i.tanks[L] = [0.0, 60.0, 165.0];
    assert!(!Scene::cruise().with(low).told().slow && !Scene::cruise().fail(Fault::LowSensor1).told().slow);
    assert!(Scene::cruise().fail(Fault::LowSensor1).with(low).told().slow);
    assert!(!Scene::cruise().fail(Fault::LowSensor2).with(low).told().slow, "not on the other side");
}

/// QRH, PDF pages 136 and 137: a feeder that has run empty on a sloping ramp.
#[test]
fn an_engine_with_an_empty_feeder_starts_from_the_other_side() {
    let mut scene = Scene::parked();
    scene.inputs.tanks[L][2] = 0.0;
    let alone = |i: &mut Inputs| (i.wanted[L], i.electric[L]) = (true, true);
    let scene = scene.with(alone);
    assert!(!scene.now.delivers(L) && scene.told().feeder_low == [true, false]);
    let scene = scene.supplied(|s| s.motive[L] = false);
    let scene = scene.with(|i| (i.electric, i.crossfeed) = ([false, true], Crossfeed::Left));
    assert!(scene.now.delivers(L) && scene.now.drawn[L] == 0.0);
    let scene = scene.with(|i| (i.speed[L], i.flow[L], i.tanks[L][2]) = (75.0, 265.0, 25.0));
    let scene = scene.with(|i| (i.electric, i.crossfeed) = ([true, false], Crossfeed::Off));
    let scene = scene.supplied(|s| s.motive[L] = true);
    assert!(scene.now.delivers(L) && scene.now.runs[L] && scene.now.drawn[R] < 0.1, "both pumps take the last of it");
}
