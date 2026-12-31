//! The unit with the electrics that turn it, as the crew uses it.
use super::*;
use crate::clock::STEP;
use crate::electrics::{self, Electrics};

struct Scene {
    apu: Apu,
    electrics: Electrics,
    inputs: Inputs,
    buses: electrics::Inputs,
    faults: Faults,
    hottest: f64,
}

impl Scene {
    /// On the ground with both batteries on, MASTER in and fuel in the line.
    fn new() -> Self {
        let buses = electrics::Inputs {
            battery: [true; 2],
            extra: [true; 2],
            on_ground: true,
            outside: 15.0,
            ..Default::default()
        };
        let inputs = Inputs { master: true, fuel: true, outside: 15.0, ..Default::default() };
        let (apu, electrics) = (Apu::default(), Electrics::default());
        Scene { apu, electrics, inputs, buses, faults: Faults::default(), hottest: 0.0 }.run(1.0)
    }

    fn run(mut self, seconds: f64) -> Self {
        for _ in 0..(seconds / STEP).round() as u32 {
            let power = Power { electrics: &self.electrics, pulled: &self.buses.pulled };
            self.apu.step(&self.inputs, power, self.faults, STEP);
            (self.inputs.start, self.inputs.stop) = (false, false);
            self.buses.unit.on = self.inputs.master;
            self.buses.unit.start = self.apu.cranks();
            self.buses.unit.stops = self.apu.phase == Phase::Stopping;
            self.buses.unit.speed = self.apu.speed;
            self.buses.unit.fire = self.inputs.fire;
            self.electrics.step(&self.buses, self.faults, STEP);
            self.hottest = self.hottest.max(self.apu.heat);
        }
        self
    }

    fn with(mut self, change: impl FnOnce(&mut Inputs)) -> Self {
        change(&mut self.inputs);
        self.run(STEP)
    }

    fn start(self) -> Self {
        self.with(|inputs| inputs.start = true)
    }

    fn stop(self) -> Self {
        self.with(|inputs| inputs.stop = true)
    }

    fn master(self, on: bool) -> Self {
        self.with(|inputs| inputs.master = on)
    }

    fn fail(mut self, fault: Fault) -> Self {
        self.faults.set(fault, true);
        self
    }

    fn running() -> Self {
        Scene::new().start().run(60.0)
    }

    /// Until it turns slower than the control's limit.
    fn run_down(mut self) -> Self {
        while self.apu.speed >= RESETS {
            self = self.run(STEP);
        }
        self
    }
}

#[test]
fn it_starts_on_the_batteries_in_half_a_minute() {
    let scene = Scene::new();
    assert_eq!((scene.apu.phase, scene.apu.speed), (Phase::Off, 0.0));
    let scene = scene.start().run(2.0);
    assert!(scene.apu.cranks() && scene.apu.moves() && !scene.apu.lit && scene.apu.speed > 3.0);
    assert!(scene.electrics.unit.generator.amps < -200.0, "{}", scene.electrics.unit.generator.amps);
    assert!(scene.electrics.live(Bus::Main2) && scene.electrics.live(Bus::Essential));
    let scene = scene.run(16.0);
    assert!(scene.apu.lit && !scene.apu.ready());
    let scene = scene.run(20.0);
    assert!(scene.apu.ready() && !scene.apu.moves() && !scene.apu.failed(), "{}", scene.apu.speed);
    assert!((600.0..900.0).contains(&scene.hottest), "{}", scene.hottest);
    let scene = scene.run(60.0);
    assert!((99.0..101.0).contains(&scene.apu.speed) && (380.0..720.0).contains(&scene.apu.heat));
}

#[test]
fn it_needs_master_its_breakers_and_fuel() {
    let speed = |scene: Scene| scene.start().run(50.0).apu.speed;
    let pull = |place| {
        let mut scene = Scene::new();
        scene.buses.pulled.pull(place);
        scene.run(1.0)
    };
    assert!(speed(Scene::new()) > 99.0);
    assert_eq!(speed(Scene::new().master(false)), 0.0);
    assert_eq!((speed(pull("Y1")), speed(pull("Y2"))), (0.0, 0.0));
    // without its fuel the starter only turns it
    for scene in [pull("Y4"), Scene::new().with(|inputs| inputs.fuel = false), Scene::new().fail(Fault::ApuNoLight)] {
        let scene = scene.start().run(50.0);
        assert!((10.0..30.0).contains(&scene.apu.speed) && scene.apu.heat < 20.0);
        assert_eq!(scene.run(15.0).apu.trip, Some(Trip::Slow));
    }
    let mut dark = Scene::new();
    dark.buses.battery = [false; 2];
    assert_eq!(speed(dark.run(1.0)), 0.0);
}

/// QRH, PDF page 56, and the placard on the main panel.
#[test]
fn stop_lets_it_run_down_and_shows_apu_fail_meanwhile() {
    let scene = Scene::running().stop().run(5.0);
    assert!(!scene.apu.ready() && scene.apu.moves() && scene.apu.failed() && scene.apu.trip.is_none());
    assert!(!scene.apu.valve.passes());
    let scene = scene.start().run(1.0);
    assert_eq!(scene.apu.phase, Phase::Stopping, "no start before it is slow");
    let scene = scene.run_down();
    assert!(!scene.apu.failed() && !scene.apu.moves());
    let scene = scene.master(false).run(20.0);
    assert_eq!((scene.apu.phase, scene.apu.speed), (Phase::Off, 0.0));
    let again = scene.master(true).start().run(60.0);
    assert!(again.apu.ready() && again.hottest < HOT_START);
}

/// QRH, PDF page 58.
#[test]
fn a_reset_while_it_still_turns_makes_the_next_start_hot() {
    let scene = Scene::running().stop().run(24.0).master(false).run(1.0).master(true);
    assert!((10.0..25.0).contains(&scene.apu.speed), "{}", scene.apu.speed);
    let mut scene = scene;
    scene.hottest = 0.0;
    let scene = scene.start().run(30.0);
    assert!((HOT_START..TOO_HOT[0]).contains(&scene.hottest), "{}", scene.hottest);
}

/// QRH, PDF pages 55 to 57.
#[test]
fn a_hot_start_is_cut_off_and_the_next_one_waits_two_minutes() {
    let mut scene = Scene::new().fail(Fault::ApuHotStart).start().run(30.0);
    assert_eq!(scene.apu.trip, Some(Trip::Heat));
    assert!(scene.apu.failed());
    scene.faults = Faults::default();
    let mut scene = scene.run_down().start().run(1.0);
    assert!(!scene.apu.cranks(), "MASTER must go off first");
    scene = scene.master(false);
    let after = |mut scene: Scene, seconds: f64| {
        scene = scene.run(seconds).master(true);
        scene.hottest = 0.0;
        scene.start().run(60.0)
    };
    assert!(after(scene, 60.0).hottest > HOT_START);
    let mut scene = Scene::new().fail(Fault::ApuHotStart).start().run(30.0).run_down().master(false);
    scene.faults = Faults::default();
    let scene = after(scene, 125.0);
    assert!(scene.hottest < HOT_START && scene.apu.ready());
}

/// QRH, PDF page 57.
#[test]
fn the_control_shuts_it_down_by_itself() {
    let trip = |fault| Scene::running().fail(fault).run(20.0).apu.trip;
    assert_eq!(trip(Fault::ApuGovernor), Some(Trip::Speed));
    assert_eq!(trip(Fault::ApuOil), Some(Trip::Oil));
    let dry = Scene::running().with(|inputs| inputs.fuel = false).run(5.0);
    assert_eq!(dry.apu.trip, Some(Trip::FlameOut));
    assert!(dry.apu.failed() && dry.master(false).apu.trip.is_none());
}

/// QRH, PDF page 56.
#[test]
fn it_has_its_ceilings() {
    let at = |feet: f64| Scene::new().with(|inputs| inputs.altitude = feet).start().run(50.0).apu.ready();
    assert!(at(19_000.0) && !at(21_000.0));
    let run = |feet: f64| Scene::running().with(|inputs| inputs.altitude = feet).run(5.0).apu.ready();
    assert!(run(29_000.0) && !run(31_000.0));
}

/// QRH, PDF page 54.
#[test]
fn the_fire_button_stops_all_of_it() {
    let mut scene = Scene::running();
    scene.buses.unit.generator = true;
    let scene = scene.fail(Fault::ApuFire).run(1.0);
    assert!(scene.apu.burning && scene.electrics.unit.generator.online && scene.apu.ready());
    let scene = scene.with(|inputs| inputs.bottle = true).with(|inputs| inputs.bottle = false);
    assert!(scene.apu.burning, "the bottle needs the button out");
    let scene = scene.with(|inputs| inputs.fire = true).run(2.0);
    assert!(!scene.electrics.unit.generator.online && !scene.apu.valve.passes() && !scene.apu.lit);
    assert_eq!(scene.apu.trip, Some(Trip::Fire));
    assert!(scene.apu.failed() && scene.apu.burning);
    let scene = scene.with(|inputs| inputs.bottle = true);
    assert!(!scene.apu.burning);
    let scene = scene.run(60.0).master(false).run(1.0).master(true).start().run(5.0);
    assert_eq!(scene.apu.speed, 0.0, "no start with the button out");
}

#[test]
fn a_stuck_fuel_valve_is_told() {
    let shut = Scene::new().fail(Fault::ApuFuelValve).start().run(20.0);
    assert!(shut.apu.valve.failed() && !shut.apu.lit);
    let open = Scene::running().fail(Fault::ApuFuelValve).stop().run(10.0);
    assert!(open.apu.valve.failed() && !open.apu.lit, "the control shuts its own valve too");
}

#[test]
fn its_work_costs_fuel_and_heat() {
    let mut scene = Scene::running();
    let idle = (scene.apu.flow(0.0, 0.0), scene.apu.heat);
    assert!((50.0..70.0).contains(&idle.0));
    scene.buses.unit.generator = true;
    let scene = scene.with(|inputs| inputs.air = 0.34).run(20.0);
    let amps = scene.electrics.unit.generator.amps;
    assert!((100.0..400.0).contains(&amps), "{amps}");
    assert!(scene.apu.flow(amps, 0.34) > idle.0 + 60.0);
    assert!((idle.1 + 130.0..TOO_HOT[1]).contains(&scene.apu.heat), "{}", scene.apu.heat);
    let hot = scene.with(|inputs| inputs.outside = 45.0).run(60.0);
    assert!(hot.apu.ready(), "{}", hot.apu.heat);
    assert_eq!(hot.stop().run(1.0).apu.flow(0.0, 0.0), 0.0);
}
