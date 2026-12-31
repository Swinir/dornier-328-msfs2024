//! Scenes from the manuals: what the crew does, and what the air must then do.
use super::sky::{PSI, altitude, pressure};
use super::*;
use crate::clock::STEP;
use crate::electrics::breakers::Pulled;
use crate::electrics::{Bus, Electrics};
use crate::faults::Fault;

struct Scene {
    now: Air,
    inputs: Inputs,
    electrics: Electrics,
    pulled: Pulled,
    faults: Faults,
}

/// Percent of the gas generator's speed at idle on the ground, and in climb and cruise.
const IDLE: f64 = 74.0;
const CLIMB: f64 = 95.0;

impl Scene {
    /// Parked with all buses alive, engines off, buttons as they stay from flight to flight.
    fn parked() -> Self {
        let inputs = Inputs {
            bleed: [true; 2],
            pack: [true; 2],
            knob: [40.0; 2],
            recirculation: true,
            efis_fan: true,
            avionic_fan: true,
            on_ground: true,
            pressure: pressure(0.0),
            outside: 15.0,
            ..Default::default()
        };
        let mut electrics = Electrics::default();
        electrics.volts = electrics.volts.map(|_| 28.0);
        electrics.ac.buses = [115.0; 2];
        Scene { now: Air::default(), inputs, electrics, pulled: Pulled::default(), faults: Faults::default() }
    }

    fn taxi() -> Self {
        Scene::parked().with(|inputs| inputs.speed = [IDLE; 2]).run(60.0)
    }

    /// In the air for a while, so that everything has settled.
    fn cruise(feet: f64) -> Self {
        let mut scene = Scene::parked();
        scene.inputs.on_ground = false;
        scene.inputs.airspeed = 200.0;
        scene.inputs.speed = [CLIMB; 2];
        scene.at(feet).run(120.0)
    }

    /// Moves the aircraft to an altitude; the air outside is the standard one, warmed by the speed.
    fn at(mut self, feet: f64) -> Self {
        self.inputs.pressure = pressure(feet);
        self.inputs.outside = 15.0 - 1.98 * feet / 1000.0 + if self.inputs.on_ground { 0.0 } else { 12.0 };
        self
    }

    /// Climbs or descends with so many feet a minute; gives the fastest climb and descent of the cabin.
    fn go(mut self, feet: f64, rate: f64) -> (Self, [f64; 2]) {
        let mut here = altitude(self.inputs.pressure);
        let mut most = [0.0_f64; 2];
        while (feet - here).abs() > 0.1 {
            here += (feet - here).clamp(-rate / 60.0, rate / 60.0);
            self = self.at(here).run(1.0);
            most = [most[0].max(self.now.cabin.rate), most[1].min(self.now.cabin.rate)];
        }
        (self, most)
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

    fn feet(&self) -> f64 {
        self.now.cabin.altitude()
    }
}

#[track_caller]
fn near(value: f64, wanted: f64, by: f64) {
    assert!((value - wanted).abs() <= by, "{value} is not {wanted} within {by}");
}

/// AOM volume 2, PDF page 143, and QRH, PDF page 231.
#[test]
fn the_cabin_stands_at_the_altitudes_of_the_manual() {
    let ceiling = Scene::cruise(31_000.0).run(300.0);
    near(ceiling.feet(), 8_000.0, 60.0);
    near(ceiling.now.cabin.difference, 6.75, 0.03);
    let middle = Scene::cruise(25_000.0).run(300.0);
    near(middle.feet(), 5_300.0, 60.0);
    near(middle.now.cabin.difference, 6.64, 0.03);
}

/// The same page: not more than 550 ft a minute, and no pressure left on the ground.
#[test]
fn a_whole_flight_stays_within_the_limits() {
    let scene = Scene::taxi();
    assert!(scene.now.cabin.difference.abs() < 0.1, "{}", scene.now.cabin.difference);
    let ready = scene.with(|inputs| inputs.speed = [CLIMB; 2]).run(40.0);
    near(ready.feet(), -150.0, 20.0);
    let flying = ready.with(|inputs| {
        inputs.on_ground = false;
        inputs.airspeed = 180.0;
        inputs.landing = Some(2_000.0);
    });
    let (low, [fastest, _]) = flying.go(20_000.0, 1_800.0);
    assert!(fastest < 570.0, "{fastest}");
    // from here the schedule climbs with nearly half the aircraft's rate, which gets less with the height
    let (middle, [fastest, _]) = low.go(25_000.0, 1_200.0);
    assert!(fastest < 550.0, "{fastest}");
    let (up, [fastest, _]) = middle.go(31_000.0, 900.0);
    assert!(fastest < 550.0, "{fastest}");
    let up = up.run(300.0);
    near(up.feet(), 8_000.0, 60.0);
    // the change from one port of the engines to the other is a short bump
    let ready = up.with(|inputs| inputs.speed = [82.0; 2]).run(20.0);
    let (down, [_, fastest]) = ready.go(2_000.0, 1_500.0);
    assert!(fastest > -570.0, "{fastest}");
    near(down.feet(), 2_000.0, 150.0);
    let landed = down.with(|inputs| (inputs.on_ground, inputs.speed, inputs.airspeed) = (true, [IDLE; 2], 20.0));
    let landed = landed.run(60.0);
    assert!(landed.now.cabin.difference.abs() < 0.1 && landed.now.cabin.valves[0] > 0.9);
}

#[test]
fn one_pack_holds_the_cabin() {
    let scene = Scene::cruise(31_000.0).with(|inputs| inputs.pack[0] = false).run(600.0);
    near(scene.feet(), 8_000.0, 80.0);
}

/// Without air the cabin climbs with the leak alone: slowly, and the red panel warns above 9,500 ft (PDF page 121).
#[test]
fn both_packs_off_empty_the_cabin_in_minutes() {
    let mut scene = Scene::cruise(31_000.0).with(|inputs| inputs.pack = [false; 2]);
    let mut minutes = 0.0;
    while scene.feet() < 14_000.0 {
        assert_eq!(scene.now.backup.warns, scene.now.backup.told[0] > 9_500.0);
        scene = scene.run(6.0);
        minutes += 0.1;
        assert!(minutes < 20.0);
    }
    assert!((3.0..12.0).contains(&minutes), "{minutes}");
    assert!(scene.now.backup.warns);
}

#[test]
fn a_hole_takes_the_pressure_within_a_minute() {
    let scene = Scene::cruise(31_000.0).fail(Fault::Hull).run(60.0);
    assert!(scene.feet() > 15_000.0, "{}", scene.feet());
}

/// PDF page 143: the rates at both ends of the knob; 7.0 psi with 0.1 of tolerance is the most.
#[test]
fn by_hand_the_knob_sets_the_rate() {
    let manual = |knob: f64| {
        let scene = Scene::cruise(20_000.0).with(|inputs| inputs.pressure_manual = true);
        scene.with(|inputs| (inputs.manual_knob, inputs.high) = (knob, true)).run(20.0)
    };
    near(manual(100.0).now.cabin.rate, 2_500.0, 200.0);
    let down = manual(4.0);
    assert!((-1_700.0..-1_000.0).contains(&down.now.cabin.rate), "{}", down.now.cabin.rate);
    assert_eq!(down.now.cabin.valves[0], 0.0);
    let full = Scene::cruise(31_000.0).with(|inputs| inputs.pressure_manual = true).run(600.0);
    near(full.now.cabin.difference, 7.0, 0.1);
}

/// PDF page 143: the limiter of 14,500 ft within 500; page 145: the dump works in either mode.
#[test]
fn the_dump_stops_at_the_altitude_limiter() {
    for manual in [false, true] {
        let scene = Scene::cruise(31_000.0).with(|inputs| (inputs.dump, inputs.pressure_manual) = (true, manual));
        let scene = scene.run(300.0);
        near(scene.feet(), 14_500.0, 500.0);
    }
    let dead = Scene::cruise(31_000.0).pull(&["D25"]).with(|inputs| inputs.dump = true).run(60.0);
    near(dead.feet(), 8_000.0, 100.0);
}

#[test]
fn the_outside_never_presses_the_cabin_in() {
    let (scene, _) = Scene::cruise(20_000.0).with(|inputs| inputs.pack = [false; 2]).go(0.0, 12_000.0);
    assert!(scene.now.cabin.difference > -0.4, "{}", scene.now.cabin.difference);
}

#[test]
fn the_controller_lives_on_either_bus_and_its_failure_is_told() {
    let scene = Scene::cruise(25_000.0).pull(&["D5"]).run(60.0);
    assert!(scene.now.control.works);
    let dead = scene.fail(Fault::CabinControl).run(600.0);
    assert!(!dead.now.control.works);
    near(dead.now.cabin.difference, 7.0, 0.1);
    let stuck = Scene::cruise(25_000.0).fail(Fault::OutflowRear);
    let place = stuck.now.cabin.valves[0];
    let stuck = stuck.with(|inputs| inputs.pack[0] = false).run(120.0);
    assert_eq!(stuck.now.cabin.valves[0], place);
    assert!(stuck.feet() > 6_500.0, "{}", stuck.feet());
}

/// PDF page 122: 600 ft apart for 20 s.
#[test]
fn a_dead_backup_sensor_differs_from_the_controller() {
    let scene = Scene::cruise(25_000.0).pull(&["D26"]).run(15.0);
    assert!(!scene.now.backup.differs && !scene.now.backup.warns);
    assert!(scene.run(10.0).now.backup.differs);
}

#[test]
fn an_open_door_lets_the_pressure_go() {
    let scene = Scene::taxi().with(|inputs| (inputs.door, inputs.speed) = (true, [CLIMB; 2])).run(30.0);
    assert!(scene.now.cabin.difference.abs() < 0.01);
}

/// The engine's training manual, page 6.4: the high pressure port at low power, the low pressure one at high power.
#[test]
fn the_high_pressure_port_feeds_at_idle_only() {
    let idle = Scene::taxi();
    assert!(idle.now.bleed.high.iter().all(valve::Valve::open));
    assert!(idle.now.bleed.ducts.iter().all(|duct| duct.pressure > 20.0));
    for feet in [0.0, 10_000.0, 31_000.0] {
        let scene = Scene::cruise(feet);
        assert!(!scene.now.bleed.high[0].open() && scene.now.bleed.main[0].open(), "{feet}");
        assert!(scene.now.bleed.ducts[0].pressure > 14.0, "{feet}");
        near(scene.now.packs.packs[0].flow, 0.17, 0.001);
    }
}

/// PDF page 971: one engine can feed both packs through the crossbleed valve.
#[test]
fn an_engine_feeds_both_packs_through_the_crossbleed_valve() {
    let one = Scene::cruise(20_000.0).with(|inputs| inputs.speed = [0.0, CLIMB]).run(30.0);
    assert_eq!(one.now.packs.used()[0], 0.0);
    assert!(!one.now.bleed.main[0].failed(), "without air the valve may be shut");
    let both = one.with(|inputs| inputs.cross = true).run(30.0);
    assert!(both.now.bleed.cross.open());
    assert_eq!(both.now.bleed.taken[0], 0.0);
    near(both.now.bleed.taken[1], 0.34, 0.01);
    let stuck = both.fail(Fault::BleedCross).with(|inputs| inputs.cross = false).run(10.0);
    assert!(stuck.now.bleed.cross.open() && stuck.now.bleed.cross.failed());
}

#[test]
fn the_auxiliary_power_unit_gives_air_on_the_ground() {
    let scene = Scene::parked().with(|inputs| (inputs.apu_bleed, inputs.apu_ready, inputs.cross) = (true, true, true));
    let scene = scene.run(30.0);
    near(scene.now.packs.used().iter().sum(), 0.34, 0.01);
    assert_eq!(scene.now.bleed.taken, [0.0; 2]);
    // it joins the right duct: QRH, PDF page 59
    let ducts = scene.with(|inputs| inputs.cross = false).run(10.0).now.bleed.ducts.map(|air| air.pressure);
    assert!(ducts[0] < 1.0 && ducts[1] > 10.0, "{ducts:?}");
}

#[test]
fn the_auxiliary_power_unit_has_a_valve_and_a_leak_detector() {
    let gives = || {
        Scene::parked()
            .with(|inputs| {
                (inputs.apu_bleed, inputs.apu_ready, inputs.bleed) = (true, true, [false; 2]);
            })
            .run(30.0)
    };
    let scene = gives();
    assert!(scene.now.bleed.apu && !scene.now.bleed.apu_leak && !scene.now.bleed.apu_open);
    near(scene.now.bleed.apu_taken, 0.17, 0.01);
    let cold = scene.with(|inputs| inputs.apu_ready = false).run(5.0);
    assert!(!cold.now.bleed.apu && !cold.now.bleed.apu_valve.open() && cold.now.bleed.apu_taken == 0.0);
    // QRH, PDF page 60: open although an engine's air is selected
    let stuck = gives().fail(Fault::ApuBleedValve).with(|inputs| inputs.apu_bleed = false).run(10.0);
    assert!(stuck.now.bleed.apu && stuck.now.bleed.apu_valve.failed() && !stuck.now.bleed.apu_open);
    assert!(stuck.with(|inputs| inputs.bleed[0] = true).run(1.0).now.bleed.apu_open);
    // page 59: the leak goes with the air in the right duct, whoever gives it
    let leak = gives().fail(Fault::ApuBleedLeak).run(20.0);
    assert!(leak.now.bleed.apu_leak && !leak.now.bleed.leak[1]);
    assert!(!gives().fail(Fault::ApuBleedLeak).pull(&["Y6"]).run(20.0).now.bleed.apu_leak);
    assert!(!leak.with(|inputs| inputs.apu_bleed = false).run(20.0).now.bleed.apu_leak);
    assert!(Scene::cruise(5_000.0).fail(Fault::ApuBleedLeak).run(30.0).now.bleed.apu_leak);
}

/// QRH, PDF page 225: both packs fail when the unit's air goes by itself, until their buttons were out.
#[test]
fn the_packs_tell_that_the_auxiliary_power_unit_s_air_has_gone() {
    let gives = |cross: bool| {
        let on = |inputs: &mut Inputs| {
            (inputs.apu_bleed, inputs.apu_ready, inputs.bleed, inputs.cross) = (true, true, [false; 2], cross);
        };
        Scene::parked().with(on).run(30.0)
    };
    let starved = |scene: &Scene| [0, 1].map(|i| scene.now.packs.packs[i].starved);
    assert_eq!(starved(&gives(true)), [false; 2]);
    let gone = |cross: bool| gives(cross).with(|inputs| inputs.apu_ready = false).run(10.0);
    assert_eq!((starved(&gone(true)), starved(&gone(false))), ([true; 2], [false, true]));
    assert_eq!(starved(&gone(true).with(|inputs| inputs.pack = [false, true]).run(1.0)), [false, true]);
    let off = gives(true).with(|inputs| inputs.apu_bleed = false).run(10.0);
    assert_eq!(starved(&off), [false; 2], "its button is out");
}

/// QRH, PDF page 231.
#[test]
fn the_cabin_follows_the_schedule_of_the_handbook() {
    let rows = [(3_000.0, 0.0), (10_000.0, 1_000.0), (20_000.0, 3_400.0), (25_000.0, 5_300.0), (31_000.0, 8_000.0)];
    for (outside, inside) in rows {
        near(super::control::schedule(outside), inside, 0.1);
    }
}

/// PDF pages 122 and 971: too hot or too much pressure shuts the main valve, until the button goes out.
#[test]
fn the_switches_of_the_duct_shut_its_valve() {
    let hot = Scene::cruise(5_000.0).fail(Fault::BleedHigh1).run(60.0);
    assert!(hot.now.bleed.high[0].failed() && hot.now.bleed.overheat[0]);
    assert!(!hot.now.bleed.main[0].open() && hot.now.bleed.main[0].failed());
    assert_eq!(hot.now.packs.used()[0], 0.0);
    let full = |inputs: &mut Inputs| inputs.speed = [102.0; 2];
    let pressed = Scene::cruise(2_000.0).with(full).fail(Fault::BleedRegulator2).run(10.0);
    assert!(pressed.now.bleed.overpressure == [false, true] && !pressed.now.bleed.main[1].open());
    let mut again = pressed.with(|inputs| inputs.bleed[1] = false).run(5.0);
    again.faults = Faults::default();
    let again = again.with(|inputs| inputs.bleed[1] = true).run(5.0);
    assert!(again.now.bleed.main[1].open() && !again.now.bleed.overpressure[1]);
}

#[test]
fn a_main_bleed_valve_that_sticks_open_is_told_when_it_should_close() {
    let scene = Scene::cruise(10_000.0).fail(Fault::BleedMain1);
    assert!(!scene.now.bleed.main[0].failed());
    let scene = scene.with(|inputs| inputs.bleed[0] = false).run(10.0);
    assert!(scene.now.bleed.main[0].open() && scene.now.bleed.main[0].failed());
}

#[test]
fn a_leak_is_told_and_ends_with_the_bleed_air() {
    let scene = Scene::cruise(10_000.0).fail(Fault::BleedLeak1).run(30.0);
    assert_eq!(scene.now.bleed.leak, [true, false]);
    assert!(scene.now.bleed.taken[0] > scene.now.bleed.taken[1]);
    let blind = Scene::cruise(10_000.0).fail(Fault::BleedLeak1).pull(&["E15"]).run(30.0);
    assert!(!blind.now.bleed.leak[0]);
    assert!(!scene.with(|inputs| inputs.bleed[0] = false).run(60.0).now.bleed.leak[0]);
}

/// PDF pages 133 to 135: 220 degrees shut the pack; under 120 knots only the fan cools it.
#[test]
fn a_pack_without_its_fan_gets_too_hot_on_the_ground() {
    let scene = Scene::parked().pull(&["L2"]).with(|inputs| inputs.speed = [IDLE; 2]).run(20.0);
    assert!(scene.now.packs.packs[0].fan_failed && !scene.now.packs.packs[1].fan_failed);
    let scene = scene.run(280.0);
    assert!(scene.now.packs.packs[0].overheat && !scene.now.packs.packs[1].overheat);
    assert_eq!(scene.now.packs.used()[0], 0.0);
    let flying = Scene::cruise(5_000.0).pull(&["L2"]).run(300.0);
    assert!(!flying.now.packs.packs[0].fan_failed && !flying.now.packs.packs[0].overheat);
    let stuck = Scene::cruise(5_000.0).fail(Fault::Pack2).run(300.0);
    assert!(stuck.now.packs.packs[1].overheat);
    // it runs again once it is cold and the button was out: the jet's training manual 21, page 48
    let mut again = stuck.with(|inputs| inputs.pack[1] = false).run(60.0);
    again.faults = Faults::default();
    assert!(again.with(|inputs| inputs.pack[1] = true).run(10.0).now.packs.used()[1] > 0.1);
}

/// PDF page 133: the economy flow needs power and the right duct's air; HIGH gives more.
#[test]
fn the_economy_flow_needs_the_right_duct() {
    let economy = Scene::cruise(10_000.0);
    let high = Scene::cruise(10_000.0).with(|inputs| inputs.high = true).run(10.0);
    assert!(high.now.packs.used()[0] > economy.now.packs.used()[0] * 1.2);
    let alone = economy.with(|inputs| inputs.bleed[1] = false).run(10.0);
    assert_eq!(alone.now.packs.used()[0], high.now.packs.used()[0]);
}

#[test]
fn the_cabin_gets_to_the_chosen_warmth() {
    let cold = |knob: f64| {
        let scene = Scene::parked().with(|inputs| (inputs.outside, inputs.knob) = (-15.0, [knob; 2])).run(1.0);
        near(scene.now.rooms.heat[0], -15.0, 0.1);
        scene.with(|inputs| inputs.speed = [IDLE; 2]).run(1800.0)
    };
    let warm = cold(50.0);
    near(warm.now.rooms.heat[0], 24.0, 1.0);
    near(warm.now.rooms.heat[1], 24.0, 1.0);
    assert!(warm.now.rooms.supply.iter().all(|&heat| heat <= 80.0));
    let cruise = Scene::cruise(31_000.0).with(|inputs| inputs.knob = [0.0; 2]).run(1800.0);
    near(cruise.now.rooms.heat[0], 18.0, 1.0);
    let hot = Scene::cruise(31_000.0).with(|inputs| (inputs.by_hand, inputs.knob) = ([true; 2], [100.0; 2]));
    assert_eq!(hot.run(5.0).now.rooms.supply, [80.0; 2]);
    let dead = Scene::cruise(31_000.0).pull(&["E4"]);
    let before = dead.now.rooms.supply[0];
    assert_eq!(dead.with(|inputs| inputs.knob = [0.0; 2]).run(60.0).now.rooms.supply[0], before);
}

/// MEL, items 21-5 and 21-6: a pulled breaker stops the fan and FAIL comes.
#[test]
fn the_fans_fail_with_their_breakers() {
    let fails = |scene: Scene| {
        let packs = scene.run(1.0).now.packs;
        [packs.cooling_failed[0], packs.cooling_failed[1], packs.mixing_failed[0], packs.mixing_failed[1]]
    };
    assert_eq!(fails(Scene::taxi()), [false; 4]);
    assert_eq!(fails(Scene::taxi().pull(&["L1", "L3"])), [true, false, true, false]);
    assert_eq!(fails(Scene::taxi().pull(&["R3", "R1"])), [false, true, false, true]);
    assert_eq!(fails(Scene::taxi().fail(Fault::FanScreens).fail(Fault::FanAvionics)), [true, true, false, false]);
    let off = |inputs: &mut Inputs| (inputs.efis_fan, inputs.avionic_fan, inputs.recirculation) = (false, false, false);
    assert_eq!(fails(Scene::taxi().pull(&["L1", "R3", "L3"]).with(off)), [false; 4]);
}

#[test]
fn valves_shut_without_power() {
    let mut scene = Scene::cruise(20_000.0);
    scene.electrics.volts[Bus::Bus2 as usize] = 0.0;
    let scene = scene.pull(&["E2"]).run(10.0);
    assert_eq!(scene.now.packs.used(), [0.0; 2]);
    assert!(scene.now.bleed.main[1].failed() && !scene.now.bleed.main[0].failed());
    assert!(scene.now.control.works);
}

/// AOM volume 2, PDF pages 288 to 290: the breakers behind the seat, alone and with their other feed.
#[test]
fn the_breakers_behind_the_seat_reach_the_air() {
    let cruise = |places: &[&'static str]| Scene::cruise(20_000.0).pull(places).run(10.0).now;
    let now = cruise(&["X1", "X5"]);
    assert!(now.bleed.main[1].failed() && !now.bleed.main[0].failed());
    let now = cruise(&["X1"]);
    assert!(now.packs.used()[0] > 0.0 && now.packs.used()[1] == 0.0);
    assert!(cruise(&["X6"]).control.works && cruise(&["D5"]).control.works && !cruise(&["X6", "D5"]).control.works);
    let cross = |places: &[&'static str]| {
        let scene = Scene::cruise(20_000.0).with(|inputs| inputs.cross = true).pull(places);
        scene.run(10.0).now.bleed.cross
    };
    assert!(format!("{:?}", cross(&["X3"])) == format!("{:?}", cross(&["E16"])), "either feed is enough");
    assert_ne!(format!("{:?}", cross(&["X3", "E16"])), format!("{:?}", cross(&["E16"])));
    let flow = |places| cruise(places).packs.used()[0];
    assert!(flow(&["X2"]) == flow(&["E3"]) && flow(&["X2", "E3"]) > flow(&["E3"]) * 1.2, "high without any power");
    let apu = |places: &[&'static str]| {
        let on = |inputs: &mut Inputs| (inputs.apu_bleed, inputs.apu_ready) = (true, true);
        Scene::parked().with(on).pull(places).run(10.0).now.bleed.ducts[1].pressure
    };
    assert!(apu(&[]) > 10.0 && apu(&["Y5"]) < 1.0);
}

#[test]
fn every_failure_is_felt() {
    let (first, last) = (Fault::BleedHigh1 as usize, Fault::Hull as usize);
    for &fault in &Fault::ALL[first..=last] {
        let run = |scene: Scene| {
            let scene = scene.with(|inputs| (inputs.manual_knob, inputs.cross) = (60.0, true)).run(5.0);
            let scene = scene.with(|inputs| inputs.speed = [102.0; 2]).run(30.0);
            format!("{:?} {:?}", scene.now.clone(), scene.with(|inputs| inputs.bleed = [false; 2]).run(1.0).now)
        };
        assert_ne!(run(Scene::cruise(2_000.0)), run(Scene::cruise(2_000.0).fail(fault)), "{}", fault.name());
    }
}

#[test]
fn a_flight_that_begins_in_the_air_has_its_pressure() {
    let mut scene = Scene::parked().with(|inputs| (inputs.on_ground, inputs.speed) = (false, [CLIMB; 2])).at(25_000.0);
    scene = scene.run(STEP);
    near(scene.feet(), 5_300.0, 20.0);
    near(scene.now.rooms.heat[0], 22.0, 0.1);
    assert!(scene.now.cabin.difference < control::MOST && scene.inputs.pressure / PSI > 5.0);
}
