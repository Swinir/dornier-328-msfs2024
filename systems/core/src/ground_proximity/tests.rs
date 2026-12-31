//! Each corner of the curves from both sides, and flights that are told or not.
use super::curves::*;
use super::voice::Voice::{self, *};
use super::{GroundProximity, Inputs};
use crate::clock::STEP;

/// Level at 2,000 ft in the approach, everything set for landing: nothing is wrong.
const FINE: Situation = Situation {
    height: 2000.0,
    airspeed: 130.0,
    sink: 0.0,
    closure: 0.0,
    gear: true,
    flaps: true,
    climb: None,
    below: None,
};

/// The alerts that are there.
fn there(now: Situation) -> Vec<Alert> {
    let found = alerts(&now);
    ALL.into_iter().filter(|&alert| found[alert as usize] > 0.0).collect()
}

#[test]
fn the_corners_of_mode_1_from_both_sides() {
    let at = |height, sink| there(Situation { height, sink, ..FINE });
    for (height, sink) in OUTER {
        assert_eq!((at(height, sink * 0.99), at(height, sink * 1.01)), (vec![], vec![Alert::Sinks]), "{height} ft");
    }
    for (height, sink) in INNER {
        assert_eq!(at(height, sink * 0.99), [Alert::Sinks], "{height} ft");
        assert_eq!(at(height, sink * 1.01), [Alert::PullUp], "{height} ft");
    }
    assert_eq!((at(9.0, 9000.0), at(2460.0, 9000.0)), (vec![], vec![]), "below and above the chart");
}

#[test]
fn the_corners_of_mode_2_from_both_sides() {
    let at = |height, airspeed, closure| there(Situation { height, airspeed, closure, flaps: false, ..FINE });
    for (height, closure) in CLOSURE {
        // fast enough for the whole chart; low down mode 4 speaks too, so only mode 2 is asked for
        let rising = |closure| at(height, 310.0, closure).contains(&Alert::Rising);
        assert!(!rising(closure * 0.99) && rising(closure * 1.01), "{height} ft");
    }
    for (airspeed, top) in CLOSURE_TOP {
        assert_eq!((at(top + 5.0, airspeed, 12e3), at(top - 5.0, airspeed, 12e3)), (vec![], vec![Alert::Rising]));
    }
    assert_eq!(at(1700.0, 200.0, 12e3), []);
    let middle = 1650.0 + 8.9 * 45.0;
    assert_eq!((at(middle + 5.0, 265.0, 12e3), at(middle - 5.0, 265.0, 12e3)), (vec![], vec![Alert::Rising]));
    assert!(!at(29.0, 130.0, 12e3).contains(&Alert::Rising));

    let landing = |height, closure| there(Situation { height, closure, ..FINE });
    for (height, closure) in CLOSURE_FLAPS {
        let told = (landing(height, closure * 0.99), landing(height, closure * 1.01));
        assert_eq!(told, (vec![], vec![Alert::RisingFlaps]), "{height} ft");
    }
    assert_eq!((landing(199.0, 9000.0), landing(790.0, 9000.0)), (vec![], vec![]));
}

#[test]
fn the_corners_of_mode_3_from_both_sides() {
    let at = |height, lost| there(Situation { height, climb: Some(Climb { reached: height, lost }), ..FINE });
    for (height, lost) in LOSS {
        assert_eq!((at(height, lost * 0.99), at(height, lost * 1.01)), (vec![], vec![Alert::Loses]), "{height} ft");
    }
    assert_eq!((at(9.0, 200.0), at(1510.0, 200.0)), (vec![], vec![]));
}

#[test]
fn the_corners_of_mode_4_from_both_sides() {
    let up = |height, airspeed| there(Situation { height, airspeed, gear: false, flaps: false, ..FINE });
    let down = |height, airspeed| there(Situation { height, airspeed, flaps: false, ..FINE });
    for (at, curve, slow) in [(&up as &dyn Fn(f64, f64) -> _, GEAR, Alert::Gear), (&down, FLAPS, Alert::Flaps)] {
        for (airspeed, least) in curve {
            assert_eq!(at(least * 1.01, airspeed), [], "{airspeed} kt");
            assert!(!at(least * 0.99, airspeed).is_empty(), "{airspeed} kt");
        }
        let (corner, least) = curve[0];
        assert_eq!((at(least - 1.0, corner - 1.0), at(least - 1.0, corner + 1.0)), (vec![slow], vec![Alert::Terrain]));
        assert_eq!((at(29.0, corner), at(31.0, corner), at(999.0, 280.0)), (vec![], vec![slow], vec![Alert::Terrain]));
        assert_eq!(at(1001.0, 280.0), []);
    }
    assert_eq!(there(Situation { height: 100.0, ..FINE }), []);
}

#[test]
fn the_corners_of_mode_4c_from_both_sides() {
    let at = |reached, airspeed, height| {
        there(Situation { height, airspeed, climb: Some(Climb { reached, lost: 0.0 }), gear: false, ..FINE })
    };
    for (reached, least) in CLIMB {
        assert_eq!(at(reached, 250.0, least * 1.01), [], "{reached} ft");
        assert_eq!(at(reached, 250.0, least * 0.99), [Alert::Terrain], "{reached} ft");
    }
    assert_eq!((at(1333.0, 190.0, 505.0), at(1333.0, 190.0, 495.0)), (vec![], vec![Alert::Terrain]), "slower");
    assert_eq!((at(140.0, 150.0, 60.0), at(700.0, 150.0, 29.0)), (vec![], vec![]));
}

#[test]
fn the_corners_of_mode_5_from_both_sides() {
    let at = |below, height| there(Situation { height, below: Some(below), ..FINE });
    let (soft, hard) = (vec![Alert::GlideSoft], vec![Alert::GlideHard]);
    assert_eq!((at(1.29, 500.0), at(1.31, 500.0)), (vec![], soft.clone()));
    assert_eq!((at(1.99, 250.0), at(2.01, 250.0)), (soft.clone(), hard.clone()));
    assert_eq!((at(1.5, 1001.0), at(1.5, 999.0)), (vec![], soft.clone()));
    assert_eq!((at(2.5, 301.0), at(2.5, 299.0)), (soft.clone(), hard.clone()));
    for (below, least) in SOFT {
        assert_eq!((at(below + 0.001, least - 1.0), at(below + 0.001, least + 1.0)), (vec![], soft.clone()));
    }
    for (below, least) in HARD {
        assert!(at(below + 0.001, least - 1.0) != hard && at(below + 0.001, least + 1.0) == hard, "{below} dots");
    }
    assert_eq!(there(Situation { height: 500.0, below: Some(2.5), gear: false, airspeed: 100.0, ..FINE }).len(), 1);
    assert_eq!(at(-2.5, 500.0), [], "above it");
}

/// A flight that goes on, with the voices that began.
struct Scene {
    now: GroundProximity,
    inputs: Inputs,
    said: Vec<Voice>,
    warned: bool,
    amber: bool,
}

/// The gear, the flaps for landing, knots, feet a minute up, and feet over flat ground.
fn scene(gear: bool, flaps: bool, airspeed: f64, height: f64) -> Scene {
    let inputs = Inputs {
        powered: true,
        sensors: true,
        buttons: true,
        height: Some(height),
        altitude: height + 400.0,
        airspeed,
        gear,
        flaps,
        ..Default::default()
    };
    Scene { now: GroundProximity::default(), inputs, said: vec![], warned: false, amber: false }
}

impl Scene {
    /// Flies on, the aircraft and the ground at these feet a minute, up is plus. Gives what was said.
    fn over(&mut self, seconds: f64, climbs: f64, ground: f64) -> Vec<Voice> {
        (self.said, self.warned, self.amber) = (vec![], false, false);
        for _ in 0..(seconds / STEP).round() as usize {
            let before = self.now.voice;
            self.inputs.sink = -climbs;
            self.inputs.altitude += climbs / 60.0 * STEP;
            self.inputs.height = self.inputs.height.map(|height| height + (climbs - ground) / 60.0 * STEP);
            self.now.step(&self.inputs, STEP);
            self.inputs.cancel = false;
            self.said.extend(self.now.voice.filter(|_| before != self.now.voice));
            self.warned |= self.now.warns;
            self.amber |= self.now.below_glide;
        }
        self.said.clone()
    }

    fn fly(&mut self, seconds: f64, climbs: f64) -> Vec<Voice> {
        self.over(seconds, climbs, 0.0)
    }

    fn set(&mut self, change: impl Fn(&mut Inputs)) -> &mut Self {
        change(&mut self.inputs);
        self
    }

    fn silent(&self) -> bool {
        self.said.is_empty() && !self.warned && !self.amber && !self.now.fail
    }
}

#[test]
fn a_normal_flight_from_take_off_to_landing_has_only_the_calls() {
    let mut flight = scene(true, false, 0.0, 0.0);
    flight.inputs.on_ground = true;
    flight.fly(20.0, 0.0);
    assert!(flight.silent());
    flight.set(|it| (it.on_ground, it.airspeed) = (false, 115.0)).fly(5.0, 1200.0);
    assert!(flight.silent());
    flight.set(|it| (it.gear, it.airspeed) = (false, 130.0)).fly(60.0, 1600.0);
    assert!(flight.silent());
    flight.set(|it| it.airspeed = 180.0).fly(300.0, 1800.0);
    assert!(flight.silent());
    // down again; 3 degrees at 125 kt are 660 ft a minute
    flight.set(|it| it.airspeed = 220.0).fly(270.0, -1800.0);
    assert!(flight.silent(), "{:?}", flight.said);
    let height = flight.inputs.height.unwrap();
    flight.set(|it| (it.gear, it.airspeed, it.below) = (true, 150.0, Some(0.2)));
    assert_eq!(flight.fly((height - 1300.0) / 700.0 * 60.0, -700.0), []);
    flight.set(|it| (it.flaps, it.airspeed, it.decision) = (true, 125.0, Some(200.0)));
    assert_eq!(flight.fly(1270.0 / 660.0 * 60.0, -660.0), [OneThousand, FiveHundred, Minimum]);
    assert!(!flight.warned && !flight.amber);
    // the flare, a hop, and the roll
    assert_eq!(flight.fly(5.0, -150.0), []);
    flight.fly(2.0, 300.0);
    flight.fly(3.0, -200.0);
    flight.set(|it| it.on_ground = true).fly(20.0, 0.0);
    assert!(flight.silent());
}

#[test]
fn a_normal_approach_at_three_degrees_is_silent_with_either_landing_flap() {
    for airspeed in [105.0, 125.0, 140.0] {
        let mut flight = scene(true, true, airspeed, 950.0);
        flight.set(|it| it.below = Some(0.0));
        let sink = airspeed * 6076.0 / 60.0 * 3f64.to_radians().tan();
        assert_eq!(flight.fly(935.0 / sink * 60.0, -sink), [FiveHundred]);
        assert!(!flight.warned && !flight.amber, "{airspeed} kt");
    }
}

#[test]
fn a_voice_comes_twice_and_again_when_it_is_a_fifth_worse_while_the_word_stays() {
    let mut flight = scene(false, false, 160.0, 480.0);
    assert_eq!(flight.fly(20.0, 0.0), [TooLowGear; 2]);
    assert!(flight.now.warns);
    flight.inputs.height = Some(420.0);
    assert_eq!(flight.fly(10.0, 0.0), []);
    flight.inputs.height = Some(390.0);
    assert_eq!(flight.fly(10.0, 0.0), [TooLowGear; 2]);
    flight.set(|it| (it.gear, it.flaps) = (true, true)).fly(5.0, 0.0);
    assert!(!flight.now.warns);
    assert_eq!(flight.fly(5.0, 0.0), []);
}

#[test]
fn sinking_too_fast_is_told_and_then_pull_up_cuts_in() {
    let mut flight = scene(true, true, 130.0, 2300.0);
    assert_eq!(flight.fly(4.0, -5200.0), [SinkRate; 2]);
    let mut flight = scene(true, true, 130.0, 2300.0);
    flight.fly(1.0, -5200.0);
    assert_eq!(flight.now.voice, Some(SinkRate));
    flight.fly(0.7, -7600.0);
    assert_eq!(flight.now.voice, Some(PullUp));
    assert!(flight.now.warns);
}

#[test]
fn rising_ground_says_terrain_twice_then_pull_up_and_terrain_until_300_ft_are_gained() {
    let mut flight = scene(false, false, 215.0, 1600.0);
    let said = flight.over(11.0, 0.0, 6000.0);
    assert_eq!(said[..4], [Terrain, Terrain, PullUp, PullUp]);
    assert!(flight.now.warns);
    // the ground is flat again and the aircraft climbs
    flight.over(4.0, 1500.0, 0.0);
    let said = flight.over(6.0, 1500.0, 0.0);
    assert!(said.contains(&Terrain) && flight.now.warns, "{said:?}");
    flight.over(6.0, 1500.0, 0.0);
    assert!(!flight.now.warns);
    // with landing flaps it is "terrain" alone
    let mut flight = scene(true, true, 125.0, 900.0);
    let said = flight.over(6.0, 0.0, 3300.0);
    assert!(flight.warned && said.len() >= 2 && said.iter().all(|&one| one == Terrain), "{said:?}");
}

#[test]
fn a_roof_or_a_wall_is_no_rising_ground() {
    let mut flight = scene(false, false, 200.0, 1500.0);
    flight.fly(5.0, 0.0);
    flight.set(|it| it.height = Some(1440.0)).fly(0.3, 0.0);
    flight.set(|it| it.height = Some(1500.0)).fly(5.0, 0.0);
    assert!(flight.silent());
}

#[test]
fn an_aircraft_that_is_put_elsewhere_has_not_flown_there() {
    let mut flight = scene(false, false, 200.0, 9000.0);
    flight.fly(5.0, 0.0);
    flight.set(|it| it.height = Some(1500.0)).fly(5.0, 0.0);
    assert!(flight.silent());
}

/// In the air at this height after a take-off.
fn off(height: f64) -> Scene {
    let mut flight = scene(true, false, 120.0, 0.0);
    flight.set(|it| it.on_ground = true).fly(5.0, 0.0);
    flight.set(|it| it.on_ground = false).fly(height / 1500.0 * 60.0, 1500.0);
    flight.set(|it| it.gear = false);
    assert!(flight.silent());
    flight
}

#[test]
fn a_loss_of_height_after_the_take_off_and_after_a_go_around() {
    let mut flight = off(300.0);
    assert_eq!(flight.fly(2.0, -600.0), [], "20 ft are not much yet");
    assert_eq!(flight.fly(4.0, -600.0), [DontSink; 2]);
    flight.fly(10.0, 1500.0);
    assert!(!flight.now.warns);
    // an approach that is broken off at 150 ft; higher up it is none
    for (height, said) in [(150.0, vec![DontSink; 2]), (260.0, vec![])] {
        let mut flight = scene(true, true, 120.0, height + 55.0);
        flight.fly(5.0, -660.0);
        flight.set(|it| it.flaps = false).fly(2.0, 900.0);
        flight.set(|it| it.gear = false);
        // for the second one only mode 4 is left, which has its own words
        let heard = flight.fly(5.0, -500.0);
        assert_eq!(heard.iter().filter(|&&one| one == DontSink).count(), said.len(), "{height} ft: {heard:?}");
    }
    // long after the take-off it is the business of the other modes
    let mut flight = off(1000.0);
    flight.fly(70.0, 0.0);
    assert_eq!(flight.fly(20.0, -600.0), []);
}

#[test]
fn ground_that_rises_slowly_below_the_climb() {
    let mut flight = off(800.0);
    let said = flight.over(27.0, 0.0, 800.0);
    assert_eq!(said, [TooLowTerrain; 2]);
}

#[test]
fn the_flaps_button_stops_too_low_flaps() {
    let mut flight = scene(true, false, 130.0, 140.0);
    assert_eq!(flight.fly(5.0, 0.0), [TooLowFlaps; 2]);
    let mut flight = scene(true, false, 130.0, 140.0);
    assert_eq!(flight.set(|it| it.flaps_button = true).fly(5.0, 0.0), []);
    assert_eq!(flight.set(|it| it.buttons = false).fly(5.0, 0.0), [TooLowFlaps; 2], "it has no power");
}

/// Far below the glide slope at this height.
fn sagging(height: f64, below: f64) -> Scene {
    let mut flight = scene(true, true, 125.0, height);
    flight.set(|it| it.below = Some(below));
    flight
}

#[test]
fn below_the_glide_slope_the_voice_is_soft_and_then_loud() {
    let mut flight = sagging(600.0, 1.5);
    assert_eq!(flight.fly(10.0, 0.0), [Glideslope; 2]);
    assert!(flight.amber && !flight.warned);
    assert_eq!(sagging(250.0, 2.3).fly(10.0, 0.0), [GlideslopeLoud; 2]);
    assert_eq!(flight.set(|it| it.below = Some(1.9)).fly(10.0, 0.0), [Glideslope; 2], "a fifth worse");
}

#[test]
fn gs_cncl_silences_the_glide_slope_until_the_next_approach() {
    let mut flight = sagging(600.0, 1.5);
    flight.fly(3.0, 0.0);
    flight.set(|it| it.cancel = true).fly(10.0, 0.0);
    assert!(flight.said.len() < 2 && flight.now.cancelled && !flight.now.below_glide && flight.now.voice.is_none());
    // a climb through 1,000 ft, a landing and a go-around let go; a second push does too
    let after = |change: &dyn Fn(&mut Scene)| {
        let mut flight = sagging(200.0, 1.5);
        flight.set(|it| it.cancel = true).fly(1.0, 0.0);
        assert!(flight.now.cancelled);
        change(&mut flight);
        flight.fly(1.0, 0.0);
        flight.now.cancelled
    };
    assert!(after(&|_| ()));
    assert!(!after(&|it| drop(it.fly(40.0, 1500.0))));
    assert!(!after(&|it| it.inputs.on_ground = true));
    assert!(!after(&|it| it.inputs.flaps = false));
    assert!(!after(&|it| it.inputs.cancel = true));
    assert!(!after(&|it| it.inputs.buttons = false));
    // it may be pressed before 1,000 ft are reached
    let mut flight = sagging(1100.0, 1.5);
    flight.set(|it| it.cancel = true).fly(20.0, -700.0);
    assert!(flight.now.cancelled && !flight.amber);
}

#[test]
fn the_heights_are_called_once_on_each_approach() {
    let mut flight = scene(true, true, 125.0, 1050.0);
    assert_eq!(flight.fly(10.0, -700.0), [OneThousand]);
    flight.fly(10.0, 700.0);
    assert_eq!(flight.fly(10.0, -700.0), []);
    assert_eq!(flight.fly(65.0, -600.0), [FiveHundred], "no decision height is chosen");
    let mut flight = scene(false, true, 125.0, 700.0);
    let said = flight.set(|it| it.decision = Some(550.0)).fly(16.0, -650.0);
    assert!(!said.contains(&Minimum), "the gear is up");
}

#[test]
fn without_radio_height_power_or_sensors_it_is_silent_and_says_that_it_has_failed() {
    let changes: [fn(&mut Inputs); 4] =
        [|it| it.height = None, |it| it.powered = false, |it| it.broken = true, |it| it.sensors = false];
    for change in changes {
        let mut flight = scene(false, false, 160.0, 300.0);
        flight.fly(2.0, 0.0);
        assert!(flight.now.warns && !flight.now.fail);
        assert_eq!(flight.set(change).fly(5.0, 0.0), []);
        assert!(flight.now.fail && !flight.now.warns && flight.now.voice.is_none());
        flight.set(|it| (it.on_ground, it.test) = (true, true)).fly(5.0, 0.0);
        assert!(flight.said.is_empty() && flight.now.fail, "nor does it test itself");
    }
}

#[test]
fn a_voice_that_was_not_heard_is_said_again() {
    let mut flight = scene(false, false, 160.0, 480.0);
    for _ in 0..200 {
        flight.now.step(&flight.inputs, STEP);
        flight.now.unheard();
    }
    assert_eq!(flight.fly(20.0, 0.0), [TooLowGear; 2]);
}

#[test]
fn a_short_push_of_the_test_has_two_voices_and_a_long_one_all_of_them() {
    let parked = || {
        let mut flight = scene(true, false, 0.0, 0.0);
        flight.set(|it| it.on_ground = true).fly(1.0, 0.0);
        flight
    };
    let mut flight = parked();
    let mut said = flight.set(|it| it.test = true).fly(0.5, 0.0);
    assert!(flight.now.fail && flight.now.below_glide && !flight.now.warns);
    said.extend(flight.set(|it| it.test = false).fly(3.0, 0.0));
    assert!(flight.now.fail && flight.now.warns && !flight.now.below_glide);
    said.extend(flight.fly(10.0, 0.0));
    assert_eq!(said, [Glideslope, PullUp]);
    assert!(!flight.now.fail && !flight.now.warns && !flight.now.below_glide);

    let mut flight = parked();
    let said = flight.set(|it| it.test = true).fly(60.0, 0.0);
    assert_eq!((said.len(), said[2], said[14], flight.now.fail), (15, SinkRate, Minimum, false));
    let mut flight = scene(true, true, 125.0, 1500.0);
    assert_eq!(flight.set(|it| it.test = true).fly(5.0, 0.0), [], "not in the air");
}
