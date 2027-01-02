//! Scenes from the manuals: what the crew does or what breaks, and what gear, flaps, brakes and screens then show.
use super::pumps::Reason;
use super::*;
use crate::clock::STEP;
use crate::electrics::{self, Electrics};

#[path = "tests_wheels.rs"]
mod wheels;

struct Scene {
    now: Hydraulics,
    inputs: Inputs,
    supply: Supply,
    faults: Faults,
}

fn powered() -> Supply {
    Supply {
        main: true,
        control: true,
        auto: true,
        manual: true,
        flaps: true,
        extend: true,
        retract: true,
        steering: true,
        skid: [true; 2],
        gauges: [true; 2],
        proxi: [true; 3],
        unit: true,
    }
}

impl Scene {
    /// Parked, cold and dark, buttons in, the parking brake set.
    fn cold() -> Self {
        let inputs = Inputs {
            main: true,
            lever_down: true,
            brake: 2.0,
            skid: true,
            steering: true,
            on_ground: true,
            outside: 15.0,
            ..Default::default()
        };
        let now = Hydraulics::found([1.0; 3], [0.0; 2], &inputs);
        Scene { now, inputs, supply: Supply::default(), faults: Faults::default() }
    }

    /// The same with all power and the brake off.
    fn ready() -> Self {
        let mut scene = Scene::cold();
        scene.supply = powered();
        scene.inputs.brake = 0.0;
        scene.run(30.0)
    }

    /// In the air, clean.
    fn cruise() -> Self {
        let mut scene = Scene::ready();
        scene.inputs.on_ground = false;
        scene.inputs.airspeed = 200.0;
        scene.inputs.lever_down = false;
        scene.run(15.0)
    }

    fn run(mut self, seconds: f64) -> Self {
        for _ in 0..(seconds / STEP).round() as u32 {
            self.now.step(&self.inputs, &self.supply, self.faults, STEP);
        }
        self
    }

    fn with(mut self, change: impl FnOnce(&mut Inputs)) -> Self {
        change(&mut self.inputs);
        self
    }

    fn power(mut self, change: impl FnOnce(&mut Supply)) -> Self {
        change(&mut self.supply);
        self
    }

    fn fail(mut self, fault: Fault) -> Self {
        self.faults.set(fault, true);
        self
    }

    fn mend(mut self, fault: Fault) -> Self {
        self.faults.set(fault, false);
        self
    }

    fn psi(&self) -> f64 {
        self.now.line.psi()
    }

    /// Runs until something is so, and says after how many seconds.
    fn until(mut self, most: f64, there: impl Fn(&Hydraulics) -> bool) -> (Self, f64) {
        let mut time = 0.0;
        while !there(&self.now) {
            assert!(time < most, "not within {most} s: {:?}", self.now);
            self = self.run(STEP);
            time += STEP;
        }
        (self, time)
    }

    /// Pumps by hand, one stroke a second.
    fn strokes(mut self, count: u32) -> Self {
        for _ in 0..count {
            self.inputs.hand = 1.0 - self.inputs.hand;
            self = self.run(1.0);
        }
        self
    }

    fn oil(&self) -> f64 {
        let now = &self.now;
        now.line.oil
            + now.main.oil
            + now.brakes.normal.oil
            + now.brakes.park.oil
            + now.levels.main
            + now.levels.standby
            + now.levels.aux
    }
}

#[test]
fn an_accumulator_follows_boyle() {
    let store = Store::new(1000.0, 1.0, 1e-5).at(2000.0);
    assert!((store.oil - 0.52).abs() < 1e-9 && (store.psi() - 2000.0).abs() < 1e-6);
    let empty = Store::new(1000.0, 1.0, 1e-5).at(500.0);
    assert!((empty.oil - 0.005).abs() < 1e-9 && (empty.psi() - 500.0).abs() < 1e-6);
}

#[test]
fn cold_and_dark_has_no_pressure_but_in_the_parking_brake() {
    let scene = Scene::cold().run(60.0);
    assert!(scene.psi() < 1.0 && scene.now.brakes.normal.psi() < 1.0);
    assert_eq!(scene.now.brakes.lever, 1.0);
    assert_eq!(scene.now.gauges, [0.0; 2]);
    assert!(scene.now.notes.pump_off && scene.now.gear.down());
}

#[test]
fn the_main_pump_brings_the_pressure_into_the_white_range() {
    let scene = Scene::ready();
    assert!((2900.0..3191.0).contains(&scene.psi()), "{}", scene.psi());
    assert!(scene.now.brakes.normal.psi() > 2900.0 && scene.now.main.psi() > 2900.0);
    assert_eq!(scene.now.pumps.standby, Reason::Off);
    let notes = &scene.now.notes;
    assert!(!notes.pump_failed && !notes.pressure_low && !notes.pressure_high && !notes.brakes_low);
}

#[test]
fn auto_starts_the_standby_pump_under_1958_and_stops_it_at_2886() {
    let (scene, _) = Scene::ready().with(|i| i.main = false).until(3600.0, |now| now.pumps.standby == Reason::Demand);
    assert!((1900.0..1960.0).contains(&scene.psi()), "{}", scene.psi());
    let (scene, _) = scene.until(120.0, |now| now.pumps.standby == Reason::Off);
    assert!((2886.0..2960.0).contains(&scene.psi()), "{}", scene.psi());
}

#[test]
fn off_leaves_the_standby_pump_still_and_manual_keeps_it_going() {
    let off = Scene::cold().power(|s| *s = Supply { main: false, ..powered() }).with(|i| i.standby = Standby::Off);
    let off = off.run(60.0);
    assert!(off.psi() < 1.0 && off.now.notes.standby_off);
    let manual = off.with(|i| i.standby = Standby::Manual).run(120.0);
    assert!(manual.psi() > 3191.0 && manual.now.pumps.standby == Reason::Manual);
    assert!(manual.now.notes.pressure_high, "QRH, PDF page 165");
    assert!(!manual.power(|s| s.manual = false).run(1.0).now.pumps.ordered());
}

#[test]
fn a_dead_main_pump_is_told_after_15_seconds_and_a_helped_one_after_20() {
    let alone = Scene::cruise().fail(Fault::HydMainPump).with(|i| i.standby = Standby::Off);
    let (alone, _) = alone.until(3600.0, |now| now.line.psi() < 1740.0);
    let (_, time) = alone.until(30.0, |now| now.notes.pump_failed);
    assert!((14.9..15.3).contains(&time), "{time}");
    let helped = Scene::cruise().fail(Fault::HydMainPump).with(|i| i.lever_down = true);
    let (helped, _) = helped.until(60.0, |now| now.pumps.standby == Reason::Demand);
    let (_, time) = helped.until(30.0, |now| now.notes.pump_failed);
    assert!((19.9..20.3).contains(&time), "{time}");
}

#[test]
fn low_pressure_is_told_after_10_seconds_while_a_pump_should_run() {
    let scene = Scene::cruise().fail(Fault::HydMainPump).fail(Fault::HydStandbyPump);
    let (scene, _) = scene.until(3600.0, |now| now.line.psi() < 1740.0);
    let (scene, time) = scene.until(30.0, |now| now.notes.pressure_low);
    assert!((9.9..10.3).contains(&time), "{time}");
    assert!(scene.run(10.0).now.notes.standby_failed);
}

#[test]
fn a_broken_regulator_gives_high_pressure_and_hot_oil() {
    let scene = Scene::cruise().fail(Fault::HydRegulator).run(15.0);
    assert!(scene.psi() > 3191.0 && scene.now.notes.pressure_high);
    assert!(scene.run(1200.0).now.heat > 100.0);
}

#[test]
fn the_oil_gets_warm() {
    let scene = Scene::ready().run(3000.0);
    assert!((55.0..65.0).contains(&scene.now.heat), "{}", scene.now.heat);
}

#[test]
fn the_gear_takes_six_seconds_and_the_standby_system_none_of_it() {
    let up = Scene::ready().with(|i| (i.on_ground, i.lever_down) = (false, false));
    let (up, time) = up.until(10.0, |now| now.gear.at == [0.0; 3]);
    assert!((5.9..6.4).contains(&time), "{time}");
    let (down, time) = up.with(|i| i.lever_down = true).until(10.0, |now| now.gear.down());
    assert!((5.9..6.4).contains(&time), "{time}");
    assert_eq!(down.now.pumps.standby, Reason::Off);
}

#[test]
fn the_standby_pump_alone_lowers_the_gear_in_stages() {
    let scene = Scene::cruise().fail(Fault::HydMainPump).with(|i| i.lever_down = true);
    let (mut scene, mut stops, mut moved, mut time) = (scene, 0, true, 0.0);
    while !scene.now.gear.down() {
        scene = scene.run(STEP);
        time += STEP;
        let moves = scene.now.sensing;
        stops += u32::from(moved && !moves);
        moved = moves;
        assert!(time < 120.0, "{:?}", scene.now);
        // what the valve is for: the roll spoilers keep their pressure
        assert!(scene.psi() > 1400.0, "{}", scene.psi());
    }
    assert!(stops >= 2 && time > 12.0, "{stops} stops, {time} s");
}

#[test]
fn a_pulled_breaker_or_a_stuck_valve_leaves_the_gear_where_it_is() {
    let down = Scene::cruise().with(|i| i.lever_down = true);
    assert_eq!(down.power(|s| s.extend = false).run(20.0).now.gear.at, [0.0; 3]);
    let stuck = Scene::cruise().fail(Fault::GearValve).with(|i| i.lever_down = true).run(20.0);
    assert_eq!(stuck.now.gear.at, [0.0; 3]);
    let half = Scene::cruise().with(|i| i.lever_down = true).run(3.0).power(|s| s.extend = false).run(20.0);
    assert!((0.3..0.7).contains(&half.now.gear.at[1]));
}

#[test]
fn the_hand_pump_lowers_the_gear_without_any_power() {
    let scene = Scene::cruise().power(|s| *s = Supply::default()).with(|i| i.lever_down = true).run(10.0);
    let open = scene.with(|i| i.cover = true).run(20.0);
    assert_eq!(open.now.gear.at, [0.0; 3], "the uplocks hold until the pump is used");
    assert!(open.now.notes.cover_open);
    let fallen = open.strokes(3).run(15.0);
    assert_eq!(fallen.now.gear.at[0], 1.0, "the wind locks the nose gear");
    assert!(fallen.now.gear.at[1] < 1.0 && fallen.now.gear.at[1] > 0.9);
    let locked = fallen.strokes(12);
    assert!(locked.now.gear.down());
    // closed again with the lever down nothing moves; that is forbidden only while the normal way has failed "up"
    assert!(locked.with(|i| i.cover = false).run(5.0).now.gear.down());
}

#[test]
fn an_uplock_that_still_tells_locked_is_reported_with_the_gear_down() {
    let scene = Scene::cruise().fail(Fault::GearUplock).run(1.0);
    assert!(!scene.now.notes.uplock);
    assert!(scene.with(|i| i.lever_down = true).run(8.0).now.notes.uplock);
}

#[test]
fn the_flaps_go_to_their_places_side_by_side() {
    let (scene, time) = Scene::ready().with(|i| i.flaps = 3).until(30.0, |now| now.flaps.at == [32.0; 2]);
    assert!((19.9..20.5).contains(&time), "{time}");
    let scene = scene.with(|i| i.flaps = 1).run(15.0);
    assert_eq!(scene.now.flaps.at, [12.0; 2]);
    assert!(!scene.now.flaps.failed);
}

#[test]
fn low_pressure_stops_the_flaps_until_it_is_back() {
    let scene = Scene::cruise().fail(Fault::HydMainPump).with(|i| i.standby = Standby::Off);
    let (scene, _) = scene.until(3600.0, |now| now.line.psi() < 2500.0);
    let scene = scene.with(|i| i.flaps = 1).run(3.0);
    assert!(scene.now.flaps.failed && scene.now.flaps.at == [0.0; 2]);
    let scene = scene.mend(Fault::HydMainPump).run(12.0);
    assert!(!scene.now.flaps.failed && scene.now.flaps.at == [12.0; 2]);
}

/// QRH, PDF page 120: they stop under 2,600 psi and go on above 2,900.
#[test]
fn stopped_flaps_wait_for_more_pressure_than_stopped_them() {
    let (mut flaps, inputs) = (Flaps::default(), Inputs { flaps: 3, ..Default::default() });
    let moves = [2700.0, 2500.0, 2700.0, 2890.0, 2910.0, 2700.0].map(|psi| {
        let before = flaps.at;
        flaps.step(&inputs, true, [psi; 2], Faults::default(), 0.1);
        flaps.at != before
    });
    assert_eq!(moves, [true, false, false, false, true, true]);
}

#[test]
fn a_jammed_flap_locks_both_at_3_degrees_until_the_ground() {
    let scene = Scene::cruise().fail(Fault::FlapJam).with(|i| i.flaps = 2).run(20.0);
    let [left, right] = scene.now.flaps.at;
    assert!(right == 0.0 && (3.0..3.3).contains(&left), "{left}");
    assert!(scene.now.flaps.apart && scene.now.flaps.failed);
    let scene = scene.mend(Fault::FlapJam).run(20.0);
    assert!(scene.now.flaps.apart, "not in the air");
    let scene = scene.with(|i| (i.on_ground, i.rolling, i.airspeed) = (true, 0.0, 12.0)).run(20.0);
    assert!(!scene.now.flaps.apart && scene.now.flaps.at == [20.0; 2]);
}

#[test]
fn the_flap_control_unit_needs_its_power() {
    let scene = Scene::cruise().power(|s| s.flaps = false).with(|i| i.flaps = 1).run(15.0);
    assert!(scene.now.flaps.failed && scene.now.flaps.at == [0.0; 2]);
}

/// QRH, PDF page 120.
#[test]
fn a_tripped_flap_control_unit_is_reset_on_the_ground_only() {
    let scene = Scene::cruise().fail(Fault::FlapControl).run(1.0).mend(Fault::FlapControl);
    let scene = scene.with(|i| i.flaps = 1).run(20.0);
    assert!(scene.now.flaps.failed && scene.now.flaps.at == [0.0; 2], "not in the air");
    let scene = scene.with(|i| (i.on_ground, i.rolling) = (true, 60.0)).run(1.0);
    assert!(scene.now.flaps.failed, "nor while it rolls");
    let scene = scene.with(|i| i.rolling = 0.0).run(20.0);
    assert!(!scene.now.flaps.failed && scene.now.flaps.at == [12.0; 2]);
}

/// QRH, PDF page 182.
#[test]
fn a_dead_pressure_sensor_looks_like_two_failed_pumps() {
    let scene = Scene::cruise().fail(Fault::HydSensor).run(30.0);
    assert_eq!(scene.now.gauges[0], 0.0);
    assert!(scene.now.notes.pump_failed && scene.now.notes.standby_failed && !scene.now.notes.pressure_low);
    assert!(scene.psi() > 2800.0, "it is there all the same");
    let scene = scene.with(|i| (i.flaps, i.lever_down) = (2, true)).run(15.0);
    assert!(scene.now.flaps.failed && scene.now.flaps.at == [0.0; 2], "the control unit believes the sensor");
    assert!(scene.now.gear.down());
    let scene = scene.mend(Fault::HydSensor).run(20.0);
    assert!(!scene.now.flaps.failed && scene.now.flaps.at == [20.0; 2]);
}

#[test]
fn the_flaps_of_a_parked_aircraft_sink() {
    let scene = Scene::cold().run(600.0);
    assert!((5.0..20.0).contains(&scene.now.flaps.at[0]));
}

#[test]
fn the_roll_spoilers_open_past_4_degrees_of_aileron() {
    let scene = Scene::cruise().with(|i| i.ailerons = [13.0, -13.0]).run(2.0);
    assert_eq!(scene.now.spoilers, [0.0; 2]);
    let scene = scene.with(|i| i.ailerons = [100.0, -100.0]).run(2.0);
    assert_eq!(scene.now.spoilers, [68.0, 0.0]);
}

#[test]
fn roll_isolates_all_but_the_roll_spoilers() {
    let scene = Scene::cruise().with(|i| (i.valve, i.flaps) = (Priority::Roll, 1)).run(5.0);
    assert!(scene.now.roll_only && scene.now.pumps.standby == Reason::Manual);
    assert!(scene.now.flaps.at == [0.0; 2] && scene.now.flaps.failed);
    let scene = scene.with(|i| i.ailerons = [100.0, -100.0]).run(2.0);
    assert_eq!(scene.now.spoilers, [68.0, 0.0]);
    let scene = scene.with(|i| i.valve = Priority::Auto).run(12.0);
    assert!(!scene.now.roll_only && scene.now.flaps.at == [12.0; 2]);
}

#[test]
fn a_leak_empties_the_main_reservoir_and_the_priority_valve_saves_the_roll_spoilers() {
    let (scene, time) = Scene::cruise().fail(Fault::HydLeak).until(300.0, |now| now.roll_only);
    assert!(time > 20.0, "{time}");
    let scene = scene.run(300.0).with(|i| i.ailerons = [100.0, -100.0]).run(3.0);
    assert_eq!(scene.now.pumps.standby, Reason::Level);
    assert_eq!(scene.now.spoilers, [68.0, 0.0]);
    assert!(scene.now.levels.standby > 1.0 && scene.now.notes.quantity_low[0]);
    // what comes back is more than the standby reservoir holds: the rest runs over into the main one
    let [main, standby] = [scene.now.levels.main, scene.now.levels.standby];
    assert!(standby < levels::FULL[1] + 0.1 && main > 1.0, "{main} {standby}");
    // ALL gives everybody the pressure again, and the leak the rest of the oil
    let all = scene.with(|i| i.valve = Priority::All).run(600.0);
    assert!(!all.now.roll_only && all.psi() < 500.0);
}

#[test]
fn a_priority_valve_that_closes_by_itself_leaves_the_flaps_without_pressure() {
    let scene = Scene::cruise().fail(Fault::PriorityCloses).with(|i| i.flaps = 1).run(10.0);
    assert!(scene.now.roll_only && scene.now.flaps.at == [0.0; 2]);
    assert_ne!(scene.now.pumps.standby, Reason::Manual, "nobody has asked for ROLL");
}

#[test]
fn without_switches_nobody_sees_the_low_level() {
    let blind = Scene::cruise().fail(Fault::HydLeak).fail(Fault::ProxiA).fail(Fault::ProxiB).run(300.0);
    assert!(!blind.now.roll_only && blind.now.notes.quantity_failed[0] && blind.now.notes.switches == 2);
    let one = Scene::cruise().fail(Fault::HydLeak).fail(Fault::ProxiA).run(300.0);
    assert!(one.now.roll_only && !one.now.notes.quantity_low[0] && one.now.notes.switches == 1);
    let stuck = Scene::cruise().fail(Fault::HydLeak).fail(Fault::PriorityValve).run(300.0);
    assert!(!stuck.now.roll_only);
}

#[test]
fn the_auxiliary_reservoir_tells_its_leak() {
    let scene = Scene::cruise().fail(Fault::AuxLeak).run(60.0);
    assert!(scene.now.notes.quantity_low[1]);
    assert!(scene.fail(Fault::ProxiC).run(1.0).now.notes.quantity_failed[1]);
}

#[test]
fn the_brakes_outlive_the_pumps_for_a_few_uses() {
    let mut scene = Scene::ready().power(|s| s.main = false).with(|i| i.standby = Standby::Off);
    let mut uses = 0;
    loop {
        scene = scene.with(|i| i.pedals = [1.0; 2]).run(1.0);
        if scene.now.brakes.pedal[0] < 0.99 {
            break;
        }
        uses += 1;
        scene = scene.with(|i| i.pedals = [0.0; 2]).run(1.0);
    }
    assert!((3..12).contains(&uses), "{uses}");
    assert!(scene.now.notes.brakes_low);
}

#[test]
fn the_wheels_stay_free_until_they_touch() {
    let air = Scene::cruise().with(|i| (i.lever_down, i.pedals) = (true, [1.0; 2])).run(10.0);
    assert_eq!(air.now.brakes.pedal, [0.0; 2]);
    assert_eq!(air.with(|i| i.on_ground = true).run(0.2).now.brakes.pedal, [1.0; 2]);
    let off = Scene::cruise().with(|i| (i.skid, i.pedals) = (false, [1.0; 2])).run(1.0);
    assert!(off.now.brakes.skid_off && off.now.brakes.pedal == [1.0; 2]);
}

#[test]
fn anti_skid_fails_with_its_breaker_and_is_off_without_any_power() {
    let scene = Scene::ready().power(|s| s.skid = [false, true]).run(0.1);
    assert!(scene.now.brakes.skid_failed && !scene.now.brakes.skid_off);
    let scene = scene.power(|s| s.skid = [false; 2]).run(0.1);
    assert!(!scene.now.brakes.skid_failed && scene.now.brakes.skid_off);
    assert!(Scene::ready().fail(Fault::AntiSkid).run(0.1).now.brakes.skid_failed);
}

#[test]
fn the_emergency_brake_works_six_times_from_its_accumulator() {
    let mut scene = Scene::ready().power(|s| *s = Supply::default());
    scene.now.brakes.park = Store::new(798.0, 0.75, 2e-5).at(3000.0);
    // nothing is left that could fill it again
    (scene.now.line.oil, scene.now.main.oil) = (0.0, 0.0);
    for used in 1..=6 {
        scene = scene.with(|i| i.brake = 2.0).run(0.5);
        assert!(scene.now.brakes.lever > 0.99, "use {used}: {}", scene.now.brakes.lever);
        // the first one shows ACCU PRSS LOW, with five left: AOM volume 2, PDF page 723
        assert!(scene.now.notes.accumulator_low, "use {used}");
        scene = scene.with(|i| i.brake = 0.0).run(0.5);
    }
}

#[test]
fn the_emergency_brake_brakes_as_far_as_its_lever_is_pulled() {
    // AOM volume 2, PDF page 723: the braking is in proportion to how far the handle is pulled
    let pulled = |scene: Scene, to: f64| scene.with(|i| i.brake = to).run(1.0);
    let scene = pulled(Scene::ready(), 0.33);
    assert!((scene.now.brakes.lever - 0.33).abs() < 0.01, "{}", scene.now.brakes.lever);
    let scene = pulled(scene, 1.0);
    assert!(scene.now.brakes.lever > 0.99, "{}", scene.now.brakes.lever);
    // eased again, it brakes less
    let scene = pulled(scene, 0.33);
    assert!((scene.now.brakes.lever - 0.33).abs() < 0.01, "{}", scene.now.brakes.lever);
}

#[test]
fn a_hard_pull_of_the_emergency_brake_locks_the_wheels_of_a_rolling_aircraft() {
    // the same page: no anti-skid on this system, so the crew pulls with care
    let braked = |speed: f64, to: f64| Scene::ready().with(|i| (i.rolling, i.brake) = (speed, to)).run(1.0).now.brakes;
    assert_eq!(braked(100.0, 0.33).locked, [false; 2]);
    assert_eq!(braked(100.0, 0.66).locked, [true; 2]);
    assert_eq!(braked(60.0, 0.66).locked, [false; 2]);
    assert_eq!(braked(60.0, 1.0).locked, [true; 2]);
    // a wheel that slides brakes less than was asked
    assert!(braked(60.0, 1.0).lever < 0.6, "{}", braked(60.0, 1.0).lever);
    // parked or nearly standing, nothing slides
    assert_eq!(braked(5.0, 1.0).locked, [false; 2]);
}

#[test]
fn the_accumulator_of_the_parking_brake_fills_slowly_or_quickly() {
    let empty = |brake: f64, psi: f64| {
        let mut scene = Scene::ready();
        scene.now.brakes.park = Store::new(798.0, 0.75, 2e-5).at(psi);
        scene.inputs.brake = brake;
        scene.until(3600.0, |now| now.brakes.park.psi() > 2800.0).1
    };
    let (slow, quick, stuck) = (empty(0.0, 1200.0), empty(1.0, 1200.0), empty(1.0, 700.0));
    assert!((120.0..1800.0).contains(&slow) && quick < 20.0 && stuck > 60.0, "{slow} {quick} {stuck}");
    assert!(empty(2.0, 1200.0) < 60.0, "QRH, PDF page 162: at PARK for 60 s at the most");
}

#[test]
fn a_parking_brake_that_leaks_lets_go_and_the_hand_pump_brings_it_back() {
    let scene = Scene::cold().fail(Fault::ParkLeak).run(300.0);
    assert!(scene.now.brakes.lever < 0.1 && scene.now.notes.accumulator_low);
    let scene = scene.mend(Fault::ParkLeak).with(|i| (i.cover, i.charge) = (true, true)).strokes(60);
    assert!(scene.now.brakes.lever > 0.99, "{:?}", scene.now.brakes);
    assert!(scene.now.gear.down());
}

#[test]
fn the_nose_wheel_steers_half_a_second_after_touchdown() {
    let land = Scene::cruise().with(|i| i.lever_down = true).run(10.0).with(|i| i.on_ground = true);
    let land = land.run(0.4);
    assert_eq!(land.now.gear.steering, 0.0);
    let land = land.run(1.8);
    assert_eq!(land.now.gear.steering, 1.0);
    assert!(!land.now.gear.steering_failed);
    let off = land.with(|i| i.steering = false).run(0.1);
    assert!(off.now.gear.steering == 0.0 && !off.now.gear.steering_failed);
    let failed = off.with(|i| i.steering = true).fail(Fault::Steering).run(3.0);
    assert!(failed.now.gear.steering == 0.0 && failed.now.gear.steering_failed);
}

#[test]
fn every_failure_is_felt() {
    let own = Fault::HydMainPump as u32..=Fault::ParkLeak as u32;
    for &fault in Fault::ALL.iter().filter(|&&fault| own.contains(&(fault as u32))) {
        let scene = || Scene::cruise().with(|i| (i.lever_down, i.flaps, i.valve) = (true, 1, Priority::Roll)).run(1.0);
        let land = |scene: Scene| {
            let scene = scene.with(|i| (i.valve, i.standby) = (Priority::Auto, Standby::Manual)).run(20.0);
            format!("{:?}", scene.with(|i| i.on_ground = true).run(5.0).now)
        };
        assert_ne!(land(scene()), land(scene().fail(fault)), "{}", fault.name());
    }
}

#[test]
fn no_oil_comes_or_goes_by_itself() {
    let scene = Scene::ready();
    let before = scene.oil();
    let scene = scene.with(|i| (i.on_ground, i.lever_down, i.flaps) = (false, false, 2)).run(20.0);
    let scene = scene.with(|i| (i.lever_down, i.flaps, i.ailerons) = (true, 0, [80.0, -80.0])).run(20.0);
    assert!((scene.oil() - before).abs() < 0.02, "{before} {}", scene.oil());
}

#[test]
fn the_electrics_and_their_breakers_reach_the_parts() {
    let mut inputs = electrics::Inputs {
        battery: [true; 2],
        generator: [true; 2],
        extra: [true; 2],
        alternator: [true; 2],
        inverter: [true; 2],
        speed: [95.0; 2],
        propeller: [83.0; 2],
        ..Default::default()
    };
    let mut electrics = Electrics::default();
    (0..200).for_each(|_| electrics.step(&inputs, Faults::default(), STEP));
    assert_eq!(Supply::of(&electrics, &inputs.pulled), powered());
    for place in ["D9", "D7", "B14", "C10", "C11", "C4", "C3", "D11", "C2", "E21", "E22"] {
        inputs.pulled.pull(place);
    }
    let left = Supply {
        main: true,
        control: true,
        skid: [false, true],
        proxi: [false, true, false],
        unit: true,
        ..Default::default()
    };
    assert_eq!(Supply::of(&electrics, &inputs.pulled), left);
    // the other feed of the anti-skid system and of proximity switch B, and the last of the proximity switch unit
    for place in ["W3", "V7", "V8"] {
        inputs.pulled.pull(place);
    }
    assert_eq!(Supply::of(&electrics, &inputs.pulled), Supply { main: true, control: true, ..Default::default() });
    // one alternator is enough for the main pump
    electrics.ac.buses = [0.0, 115.0];
    assert!(Supply::of(&electrics, &inputs.pulled).main);
    electrics.ac.buses = [0.0; 2];
    assert!(!Supply::of(&electrics, &inputs.pulled).main);
}
