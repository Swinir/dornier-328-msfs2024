//! The guidance in a made-up simulator, whose autopilot obeys its events as the real one should.
use do328_core::guidance::words::{LATERAL, VERTICAL};

use crate::tests::Scene;

/// In cruise, level at 9,000 ft and 200 kt on a heading of 90, with every variable that the guidance looks at.
struct Flight(Scene);

impl Flight {
    /// A flight whose simulator already says `before` when the module wakes.
    fn begun_with(before: &[(&str, f64)]) -> Flight {
        let mut scene = Scene::cruise().give(&[
            ("PLANE PITCH DEGREES", -2.0),
            ("PLANE BANK DEGREES", 0.0),
            ("PLANE HEADING DEGREES MAGNETIC", 90.0),
            ("AIRSPEED INDICATED", 200.0),
            ("AIRSPEED TRUE", 230.0),
            ("AIRSPEED MACH", 0.36),
            ("VERTICAL SPEED", 0.0),
            ("INDICATED ALTITUDE:1", 9000.0),
            ("INDICATED ALTITUDE:2", 9000.0),
            ("AUTOPILOT YAW DAMPER", 0.0),
            ("AUTOPILOT PITCH HOLD REF", 0.0),
            ("AUTOPILOT BANK HOLD REF", 0.0),
            ("AUTOPILOT PITCH HOLD", 0.0),
            ("AUTOPILOT BANK HOLD", 0.0),
            ("AUTOPILOT HEADING LOCK", 0.0),
            ("AUTOPILOT HEADING LOCK DIR", 120.0),
            ("AUTOPILOT ALTITUDE LOCK VAR:1", 12_000.0),
            ("AUTOPILOT ALTITUDE LOCK VAR:2", 12_000.0),
            ("AUTOPILOT ALTITUDE SLOT INDEX", 1.0),
            ("AUTOPILOT AIRSPEED HOLD VAR", 180.0),
            ("GPS DRIVES NAV1", 0.0),
        ]);
        for (name, value) in [
            ("NAV HAS NAV", 1.0),
            ("NAV HAS LOCALIZER", 1.0),
            ("NAV HAS GLIDE SLOPE", 1.0),
            ("NAV GS FLAG", 1.0),
            ("NAV CDI", 0.0),
            ("NAV GSI", 0.0),
            ("NAV OBS", 90.0),
            ("NAV TOFROM", 1.0),
            ("NAV HAS DME", 1.0),
            ("NAV DME", 10.0),
            ("NAV ACTIVE FREQUENCY", 110.3),
        ] {
            scene.sim.given.extend((1..=2).map(|n| (format!("{name}:{n}"), value)));
        }
        scene.sim.given.extend(before.iter().map(|&(name, value)| (name.to_string(), value)));
        Flight(scene.start()).run(5.0)
    }

    fn ours() -> Flight {
        Flight::begun_with(&[])
    }

    /// The simulator does in the next picture what an event asked for.
    fn run(mut self, seconds: f64) -> Flight {
        for _ in 0..(seconds * 20.0).round() as u32 {
            let before = self.0.sim.events.len();
            self.0 = self.0.run(0.05);
            let news = self.0.sim.events[before..].to_vec();
            for (event, values) in news {
                let (name, value) = match event.as_str() {
                    "AUTOPILOT_ON" => ("AUTOPILOT MASTER", 1.0),
                    "AUTOPILOT_OFF" => ("AUTOPILOT MASTER", 0.0),
                    "YAW_DAMPER_SET" => ("AUTOPILOT YAW DAMPER", f64::from(values[0])),
                    "AP_HDG_HOLD_OFF" => ("AUTOPILOT HEADING LOCK", 0.0),
                    "HEADING_BUG_SET" => ("AUTOPILOT HEADING LOCK DIR", f64::from(values[0])),
                    "AP_ALT_VAR_SET_ENGLISH" => {
                        let slot = format!("AUTOPILOT ALTITUDE LOCK VAR:{}", values[1]);
                        self.0 = self.0.give(&[(slot.as_str(), f64::from(values[0]))]);
                        continue;
                    }
                    "ALTITUDE_SLOT_INDEX_SET" => ("AUTOPILOT ALTITUDE SLOT INDEX", f64::from(values[0])),
                    "AP_SPD_VAR_SET" => ("AUTOPILOT AIRSPEED HOLD VAR", f64::from(values[0])),
                    _ => continue,
                };
                self.0 = self.0.give(&[(name, value)]);
            }
        }
        self
    }

    fn press(self, button: &str) -> Flight {
        let name = format!("{button}_PRESSED");
        let count = self.0.own(&name) + 1.0;
        self.set(&name, count)
    }

    fn set(self, name: &str, value: f64) -> Flight {
        Flight(self.0.set(&[(name, value)])).run(0.3)
    }

    fn give(self, name: &str, value: f64) -> Flight {
        Flight(self.0.give(&[(name, value)])).run(0.3)
    }

    fn given(&self, name: &str) -> f64 {
        self.0.sim.given[name]
    }

    /// The autopilot, the yaw damper and how the first went off; then the same two of the simulator's.
    fn engaged(&self) -> [f64; 5] {
        let own = ["FGC_AP", "FGC_YD", "FGC_AP_WARNING"].map(|name| self.0.own(name));
        [own[0], own[1], own[2], self.given("AUTOPILOT MASTER"), self.given("AUTOPILOT YAW DAMPER")]
    }

    /// The four words of the modes: in roll flown and armed, in pitch flown and armed.
    fn words(&self) -> [&'static str; 4] {
        let word = |name: &str, words: &[&'static str]| words[self.0.own(&format!("FGC_{name}")) as usize];
        [
            word("LATERAL", &LATERAL),
            word("LATERAL_ARMED", &LATERAL),
            word("VERTICAL", &VERTICAL),
            word("VERTICAL_ARMED", &VERTICAL),
        ]
    }

    fn sent(&self, event: &str) -> Vec<i32> {
        self.0.sim.events.iter().filter(|(name, _)| name == event).map(|(_, values)| values[0]).collect()
    }

    fn lamps(&self) -> Vec<&'static str> {
        let all = ["HDG", "NAV", "APP", "BC", "FLCH", "VS", "ALT", "VNAV"];
        all.into_iter().filter(|name| self.0.own(&format!("FGC_LAMP_{name}")) > 0.5).collect()
    }
}

#[test]
fn ours_flies_from_the_start_whatever_the_simulator_s_autopilot_did() {
    let flight = Flight::begun_with(&[("AUTOPILOT MASTER", 1.0), ("AUTOPILOT HEADING LOCK", 1.0)]);
    assert_eq!((flight.0.own("FGC_RUNS"), flight.engaged()), (1.0, [0.0; 5]), "nobody is blamed for it");
    assert_eq!(flight.given("AUTOPILOT HEADING LOCK"), 0.0);
    let knobs = ["HDG_BUG_L", "HDG_BUG_R", "ALT_SELECT", "IAS_SELECT"].map(|name| flight.0.own(name));
    assert_eq!(knobs, [120.0, 120.0, 12_000.0, 180.0]);
    assert_eq!(flight.sent("AP_MAX_BANK_SET"), [0], "a localizer may ask for 35 degrees");
    let flight = flight.press("AP_ENGAGE").press("AP_HDG").run(1.0);
    assert_eq!((flight.0.own("FGC_AP"), flight.lamps()), (1.0, vec!["HDG"]));
}

#[test]
fn the_simulator_s_autopilot_that_comes_on_by_itself_on_the_ground_is_put_off_and_ours_stays_off() {
    // the simulator does that some time after it has loaded a flight
    let flight = Flight::ours().give("SIM ON GROUND", 1.0).give("AUTOPILOT MASTER", 1.0).run(3.0);
    assert_eq!((flight.0.own("FGC_AP"), flight.given("AUTOPILOT MASTER")), (0.0, 0.0));
}

#[test]
fn the_button_puts_both_on_and_the_simulator_is_given_pitch_and_bank_with_its_signs() {
    let flight = Flight::ours();
    assert_eq!((flight.0.own("FGC_STANDBY"), flight.words()), (1.0, [""; 4]));
    let flight = flight.press("AP_ENGAGE").run(1.0);
    assert_eq!((flight.engaged(), flight.words()), ([1.0, 1.0, 0.0, 1.0, 1.0], ["ROL", "", "PIT", ""]));
    assert_eq!(["AUTOPILOT PITCH HOLD", "AUTOPILOT BANK HOLD"].map(|name| flight.given(name)), [1.0; 2]);
    // two degrees nose up are -2 for the simulator; the bug is 30 degrees to the right, and right is negative
    assert!((flight.given("AUTOPILOT PITCH HOLD REF") + 2.0).abs() < 0.1);
    let flight = flight.press("AP_HDG").run(10.0);
    assert!((flight.given("AUTOPILOT BANK HOLD REF") + 27.0).abs() < 0.1);
    assert!((flight.0.own("FGC_BANK") - 27.0).abs() < 0.1);
    assert_eq!((flight.0.own("FGC_BARS"), flight.0.own("FGC_LATERAL_AGE") > 5.0), (2.0, true));
    let flight = flight.press("AP_BANK").run(10.0);
    assert!((flight.given("AUTOPILOT BANK HOLD REF") + 17.0).abs() < 0.1);
    assert_eq!(flight.sent("AUTOPILOT_ON").len(), 1);
}

#[test]
fn the_bank_goes_out_again_in_every_picture_also_between_two_steps() {
    let mut flight = Flight::ours().press("AP_ENGAGE").press("AP_HDG").run(10.0);
    flight.0.sim.given.insert("AUTOPILOT BANK HOLD REF".into(), 0.0);
    flight.0 = flight.0.picture(0.01);
    assert!(flight.given("AUTOPILOT BANK HOLD REF") < -26.0);
}

#[test]
fn by_event_the_pitch_is_a_share_of_the_most_and_is_sent_only_when_it_is_new() {
    let flight = Flight::ours().set("AP_BY_EVENT", 1.0).press("AP_ENGAGE").run(3.0);
    assert_eq!(flight.sent("AP_PITCH_REF_SET"), [-1638], "2 of 20 degrees");
    assert_eq!(flight.given("AUTOPILOT PITCH HOLD REF"), 0.0);
    // two clicks of the wheel, nose down: 1 degree
    let flight = flight.set("PITCH_WHEEL", -2.0).run(3.0);
    assert_eq!(flight.sent("AP_PITCH_REF_SET").last(), Some(&-819));
}

#[test]
fn with_tcs_held_it_lets_go_and_then_holds_what_the_pilot_has_set() {
    let flight = Flight::ours().press("AP_ENGAGE").run(1.0).set("TCS_L", 1.0);
    assert_eq!(flight.engaged(), [2.0, 1.0, 0.0, 0.0, 1.0]);
    let flight = flight.give("PLANE BANK DEGREES", 20.0).give("PLANE PITCH DEGREES", -5.0).run(3.0);
    let flight = flight.set("TCS_L", 0.0).run(1.0);
    assert_eq!(flight.engaged(), [1.0, 1.0, 0.0, 1.0, 1.0]);
    assert!((flight.given("AUTOPILOT BANK HOLD REF") - 20.0).abs() < 0.1);
    assert!((flight.given("AUTOPILOT PITCH HOLD REF") + 5.0).abs() < 0.1);
}

#[test]
fn what_the_player_s_keys_do_to_the_simulator_s_autopilot_counts_as_a_press() {
    let flight = Flight::ours().give("AUTOPILOT MASTER", 1.0).run(1.0);
    assert_eq!(flight.engaged(), [1.0, 1.0, 0.0, 1.0, 1.0]);
    let flight = flight.give("AUTOPILOT MASTER", 0.0).run(1.0);
    assert_eq!(flight.engaged(), [0.0, 1.0, 1.0, 0.0, 1.0], "the yaw damper stays");
    let flight = flight.run(3.0).give("AUTOPILOT YAW DAMPER", 0.0).run(1.0);
    assert_eq!(flight.engaged(), [0.0; 5]);
    // the simulator may take the yaw damper off together with the autopilot: that is not the player
    let both = Flight::ours().press("AP_ENGAGE").run(3.0);
    let both = Flight(both.0.give(&[("AUTOPILOT MASTER", 0.0), ("AUTOPILOT YAW DAMPER", 0.0)])).run(3.0);
    assert_eq!(both.engaged(), [0.0, 1.0, 0.0, 0.0, 1.0]);
}

#[test]
fn a_simulator_that_does_not_obey_is_not_asked_for_ever() {
    let mut flight = Flight::ours();
    flight.0 = flight.0.set(&[("AP_ENGAGE_PRESSED", 1.0)]).run(1.0);
    assert_eq!(flight.0.own("FGC_AP"), 1.0);
    flight.0 = flight.0.run(10.0);
    assert_eq!((flight.0.own("FGC_AP"), flight.sent("AUTOPILOT_ON").len()), (0.0, 1));
}

#[test]
fn a_breaker_takes_it_off_as_a_failure_until_the_button_on_the_wheel_is_pressed() {
    let flight = Flight::ours().press("AP_ENGAGE").run(1.0).set("BREAKER_C05", 1.0).run(5.0);
    assert_eq!(flight.engaged(), [0.0, 1.0, 2.0, 0.0, 1.0]);
    assert_eq!(flight.0.own("FGC_NOTE_SERVO_PWR_OFF"), 1.0);
    assert_eq!(flight.press("AP_DISC").0.own("FGC_AP_WARNING"), 0.0);
    let dead = Flight::ours().press("AP_ENGAGE").press("AP_HDG").set("FAIL_FGC", 1.0).run(5.0);
    assert_eq!((dead.engaged(), dead.words(), dead.lamps()), ([0.0, 0.0, 2.0, 0.0, 0.0], [""; 4], vec![]));
    assert_eq!(["FGC_FAIL", "FGC_FD_FAIL", "FGC_BARS"].map(|name| dead.0.own(name)), [1.0, 1.0, 0.0]);
}

#[test]
fn the_trim_switch_and_the_go_around_button_take_it_off() {
    assert_eq!(Flight::ours().press("AP_ENGAGE").set("TRIM_R", 2.0).run(1.0).engaged()[0], 0.0);
    assert_eq!(Flight::ours().press("AP_ENGAGE").set("ELEVATOR_TRIM_RESET", 1.0).run(1.0).engaged()[0], 0.0);
    assert_eq!(Flight::ours().press("AP_ENGAGE").press("GA").run(3.0).engaged(), [0.0; 5]);
}

/// The EICAS menu tells the part of the flight and the speeds: `avionics/src/eicas/refs.ts`.
#[test]
fn take_off_and_go_around_come_from_the_menu_and_the_power_levers() {
    let speeds = Flight::ours().give("SIM ON GROUND", 1.0).set("V1", 105.0).set("VR", 107.0).set("REF_RATING", 1.0);
    assert_eq!(speeds.words(), [""; 4], "V2 is missing");
    let ready = speeds.set("V2", 113.0);
    assert_eq!((ready.words(), ready.0.own("FGC_BARS")), (["ROL", "", "T/O", ""], 2.0));
    assert_eq!(["FGC_PITCH", "FGC_BANK"].map(|name| ready.0.own(name)), [8.0, 0.0]);
    assert_eq!(ready.sent("AUTOPILOT_ON").len(), 0);
    let missed = Flight::ours().press("AP_ENGAGE").press("AP_HDG").press("GA").run(3.0);
    assert_eq!((missed.words(), missed.lamps()), (["ROL", "", "GA", ""], vec![]));
    assert_eq!((missed.0.own("FGC_PITCH"), missed.0.own("FGC_STANDBY")), (8.0, 0.0));
    assert_eq!(missed.press("AP_STBY").run(2.0).words(), [""; 4]);
}

#[test]
fn an_approach_arms_and_captures_with_the_needles_of_the_simulator() {
    // the localizer is to the left, so the needle is too; the glideslope is above, where the simulator has a minus
    let flight = Flight::ours().give("NAV CDI:1", -127.0).give("NAV GSI:1", -119.0);
    let flight = flight.press("AP_ENGAGE").press("AP_APP").run(5.0);
    assert_eq!((flight.words(), flight.lamps()), (["HDG", "LOC", "PIT", "GS"], vec!["HDG", "APP"]));
    let flight = flight.give("NAV CDI:1", -5.0);
    assert_eq!((flight.words()[0], flight.0.own("FGC_LATERAL_AGE") < 1.0), ("LOC", true), "it flashes");
    let flight = flight.run(6.0).give("NAV GSI:1", -10.0).run(5.0);
    assert_eq!((flight.words(), flight.lamps()), (["LOC", "", "GS", ""], vec!["APP"]));
    assert!(flight.0.own("FGC_BANK") < 0.0, "to the left, where the beam is");
    // another frequency ends it
    assert_eq!(flight.give("NAV ACTIVE FREQUENCY:1", 109.5).words()[0], "ROL");
}

/// The simulator's needle is positive below the aircraft, as `avionics/src/pfd/radio.ts` has it.
#[test]
fn a_glideslope_above_asks_for_more_pitch_than_one_below() {
    let pitch = |needle| {
        let flight = Flight::ours().press("AP_ENGAGE").press("AP_APP").run(5.0).give("NAV GSI:1", needle).run(20.0);
        assert_eq!(flight.words()[2], "GS");
        flight.0.own("FGC_PITCH")
    };
    assert!(pitch(-15.0) > pitch(15.0) + 0.1, "{} {}", pitch(-15.0), pitch(15.0));
}

#[test]
fn the_radio_is_the_one_on_the_pfd_of_the_coupled_side() {
    let cross = Flight::ours().give("NAV HAS NAV:1", 0.0).give("NAV ACTIVE FREQUENCY:1", 115.0);
    assert_eq!(cross.press("AP_NAV").words()[1], "VOR");
    let cross = Flight::ours().give("NAV HAS NAV:1", 0.0).give("NAV ACTIVE FREQUENCY:1", 115.0);
    assert_eq!(cross.set("NAV_SOURCE_L", 2.0).press("AP_NAV").words()[1], "LOC");
    let right = Flight::ours().give("NAV HAS NAV:1", 0.0).give("NAV ACTIVE FREQUENCY:1", 115.0).press("CPL");
    assert_eq!((right.0.own("FGC_COUPLED"), right.press("AP_NAV").words()[1]), (1.0, "LOC"));
}

/// 2 in `COUPLED` is both sides: the PFD's couple arrow points both ways and both CPL lamps are lit.
#[test]
fn a_dual_approach_is_told_as_both_sides_coupled() {
    let flight = Flight::ours().set("SOURCE_SG", 1.0).press("AP_APP").run(20.0);
    assert_eq!((flight.words()[0], flight.words()[2], flight.0.own("FGC_COUPLED")), ("LOC", "GS", 2.0));
    // one symbol generator now draws both PFDs
    let flight = flight.set("SOURCE_SG", 2.0).run(1.0);
    assert_eq!(flight.0.own("FGC_COUPLED"), 0.0);
}

/// The unit's three variables: `avionics/src/small/fms_send.ts`. The heading is 90 and the line runs that way, half a
/// mile to the left of the aircraft.
#[test]
fn nav_with_the_fms_as_source_flies_its_route() {
    let line = |flight: Flight| flight.set("FMS_STEER", 1.0).set("FMS_STEER_TRK", 90.0).set("FMS_STEER_XTK", 0.5);
    let flight = line(Flight::ours().set("NAV_SOURCE_L", 3.0)).press("AP_ENGAGE").press("AP_NAV");
    assert_eq!((flight.words(), flight.lamps()), (["HDG", "LNAV", "PIT", ""], vec!["HDG", "NAV"]));
    let flight = flight.run(5.0);
    assert_eq!((flight.words()[0], flight.lamps()), ("LNAV", vec!["NAV"]));
    assert!(flight.0.own("FGC_BANK") < -2.0, "to the left, where the line is: {}", flight.0.own("FGC_BANK"));
    assert_eq!(flight.set("FMS_STEER", 0.0).run(3.0).words()[0], "ROL");
    // without a plan there is nothing to capture
    let none = Flight::ours().set("NAV_SOURCE_L", 3.0).press("AP_ENGAGE").press("AP_NAV").run(40.0);
    assert_eq!((none.words()[1], none.0.own("FGC_NOTE_CPL_INVALID")), ("LNAV", 1.0));
}

#[test]
fn the_armed_path_of_vnav_is_captured_and_flashes() {
    let told = Flight::ours().set("ALT_SELECT", 3000.0).set("FMS_VNAV", 1.0).set("FMS_VNAV_CLIMB", 9000.0);
    let flight = told.set("FMS_VNAV_FALL", 1000.0).set("FMS_VNAV_PATH", 40_000.0).press("AP_ENGAGE").press("AP_VNAV");
    assert_eq!(flight.words()[2..], ["VALT", "VNAV"]);
    let flight = flight.run(10.0).set("FMS_VNAV_PATH", 9000.0);
    assert_eq!(flight.words()[2..], ["VPTH", ""]);
    assert!(flight.0.own("FGC_VERTICAL_AGE") < 1.0, "{}", flight.0.own("FGC_VERTICAL_AGE"));
}

#[test]
fn vnav_flies_the_profile_that_the_fms_tells() {
    let flight = Flight::ours().set("ALT_SELECT", 30_000.0).press("AP_ENGAGE");
    assert_eq!(flight.press("AP_VNAV").words()[2], "PIT", "without a profile nothing happens");
    let told = Flight::ours().set("ALT_SELECT", 30_000.0).set("FMS_VNAV", 1.0).set("FMS_VNAV_CLIMB", 25_000.0);
    let flight = told.set("FMS_VNAV_FALL", 1000.0).set("FMS_VNAV_PATH", 40_000.0).set("FMS_VNAV_SPEED", 220.0);
    let flight = flight.press("AP_ENGAGE").press("AP_VNAV");
    assert_eq!((flight.words()[2], flight.lamps()), ("VFLCH", vec!["VNAV"]));
    assert_eq!(flight.set("FMS_VNAV", 0.0).run(3.0).words()[2], "PIT");
}

#[test]
fn the_knobs_and_the_simulator_s_selectors_follow_each_other() {
    let flight = Flight::ours().set("HDG_BUG_L", 200.0).set("ALT_SELECT", 5000.0).run(1.0);
    assert_eq!(flight.given("AUTOPILOT HEADING LOCK DIR"), 200.0);
    assert_eq!(flight.given("AUTOPILOT ALTITUDE LOCK VAR:1"), 5000.0);
    let flight = flight.give("AUTOPILOT HEADING LOCK DIR", 210.0).give("AUTOPILOT ALTITUDE LOCK VAR:1", 6000.0);
    assert_eq!(["HDG_BUG_L", "HDG_BUG_R", "ALT_SELECT"].map(|name| flight.0.own(name)), [210.0, 120.0, 6000.0]);
    let knob = |(name, values): &&(String, Vec<i32>)| name == "AP_ALT_VAR_SET_ENGLISH" && values[1] == 1;
    let sent = (flight.sent("HEADING_BUG_SET").len(), flight.0.sim.events.iter().filter(knob).count());
    assert_eq!(sent, (1, 1), "no echo");
}

#[test]
fn flch_begins_with_the_speed_of_the_moment_and_the_knob_goes_along() {
    let flight = Flight::ours().press("AP_ENGAGE").press("AP_FLCH").run(1.0);
    assert_eq!((flight.words()[2], flight.0.own("FGC_IAS")), ("FLCH", 200.0));
    assert_eq!(flight.0.own("IAS_SELECT"), 200.0);
    let flight = flight.set("IAS_SELECT", 190.0).run(1.0);
    assert_eq!((flight.0.own("FGC_IAS"), flight.given("AUTOPILOT AIRSPEED HOLD VAR")), (190.0, 190.0));
}

/// The simulator's autopilot catches the altitude of the slot that it tracks, and no order ends that.
#[test]
fn while_ours_flies_the_simulator_tracks_an_altitude_far_away() {
    let slots = |flight: &Flight| {
        let names = ["SLOT INDEX", "LOCK VAR:1", "LOCK VAR:2"];
        names.map(|name| flight.given(&format!("AUTOPILOT ALTITUDE {name}")))
    };
    let flight = Flight::ours().set("ALT_SELECT", 9500.0).run(1.0);
    assert_eq!(slots(&flight), [2.0, 9500.0, 31_000.0]);
    // a key of the player's writes every slot: ours is parked again, and the knob keeps what was turned
    let flight = flight.give("AUTOPILOT ALTITUDE LOCK VAR:1", 9600.0).give("AUTOPILOT ALTITUDE LOCK VAR:2", 9600.0);
    let flight = flight.run(1.0);
    assert_eq!((slots(&flight), flight.0.own("ALT_SELECT")), ([2.0, 9600.0, 31_000.0], 9600.0));
    let high = flight.give("INDICATED ALTITUDE:1", 20_000.0).run(1.0);
    assert_eq!(slots(&high), [2.0, 9600.0, 0.0], "high up it is parked below");
}

#[test]
fn an_aileron_that_is_held_to_one_side_is_out_of_trim() {
    let flight = Flight::ours().press("AP_ENGAGE").give("AILERON POSITION", 0.22).run(8.0);
    assert!(flight.0.own("FGC_NOTE_AIL_MISTRIM") != 0.0);
}

/// What the computer gives up and notices, as the EICAS hears it: `avionics/src/eicas/sources.ts`.
#[test]
fn what_it_gives_up_and_notices_is_told() {
    let note = |flight: &Flight, name: &str| flight.0.own(&format!("FGC_{name}"));
    // both breakers of attitude unit 1: the captain's side has no heading, so HDG goes, and the bars with it
    let flight = Flight::ours().press("AP_ENGAGE").press("AP_HDG").set("BREAKER_WALL_L_F1", 1.0);
    let flight = flight.set("BREAKER_A25", 1.0).run(3.0);
    assert_eq!((flight.words()[0], note(&flight, "BARS"), note(&flight, "AP")), ("ROL", 0.0, 1.0));
    let told = ["NOTE_LAT_MODE_OFF", "NOTE_ATT_DATA", "NOTE_HDG_HLD_OFF"].map(|name| note(&flight, name));
    assert_eq!(told, [1.0, 1.0, 0.0]);
    // a MASTER button answers it, before the warnings take the press back
    let flight = flight.set("MASTER_PRESSED", 1.0).run(1.0);
    assert_eq!((note(&flight, "NOTE_LAT_MODE_OFF"), note(&flight, "NOTE_ATT_DATA")), (0.0, 1.0));
    // the knob gives this side the other unit
    let flight = flight.set("SOURCE_ATT_HDG", 2.0).press("AP_HDG").run(1.0);
    assert_eq!((flight.words()[0], note(&flight, "BARS")), ("HDG", 2.0));
}

#[test]
fn a_computer_that_tells_nothing_shows_no_modes() {
    let flight = Flight::ours().press("AP_ENGAGE").press("AP_HDG").set("FAIL_FGC_DATA", 1.0).run(2.0);
    assert_eq!(flight.words(), [""; 4]);
    assert_eq!((flight.0.own("FGC_DATA_FAIL"), flight.0.own("FGC_AP"), flight.0.own("FGC_BARS")), (1.0, 1.0, 0.0));
}

#[test]
fn a_restart_of_the_computer_takes_a_test() {
    let flight = Flight::ours().set("BREAKER_A14", 1.0).run(1.0);
    assert_eq!((flight.0.own("FGC_FAIL"), flight.0.own("FGC_NOTE_TEST")), (1.0, 0.0));
    let flight = flight.set("BREAKER_A14", 0.0).run(2.0);
    assert_eq!((flight.0.own("FGC_FAIL"), flight.0.own("FGC_NOTE_TEST")), (0.0, 1.0));
    assert_eq!(flight.press("AP_ENGAGE").engaged()[0], 0.0);
}

/// The previewed localizer takes over from the FMS (AOM volume 2, PDF page 166): the captain's source is the
/// simulator's switch, the first officer's is in the screens.
#[test]
fn a_captured_preview_becomes_the_pfd_s_source() {
    let toggled = |flight: &Flight| flight.0.sim.events.iter().filter(|(name, _)| name == TOGGLE).count();
    const TOGGLE: &str = "TOGGLE_GPS_DRIVES_NAV1";
    for (side, source, preview, toggles) in
        [(1.0, "NAV_SOURCE_L", "NAV_PREVIEW_L", 1), (2.0, "NAV_SOURCE_R", "NAV_PREVIEW_R", 0)]
    {
        let mut flight = Flight::ours().give("GPS DRIVES NAV1", 1.0).give("NAV CDI:1", 127.0).give("NAV CDI:2", 127.0);
        if side > 1.0 {
            flight = flight.press("CPL");
        }
        flight = flight.set(source, 3.0).set(preview, 1.0).set("FMS_STEER", 1.0).set("FMS_STEER_TRK", 90.0);
        let flight = flight.press("AP_ENGAGE").press("AP_NAV").run(5.0).press("AP_APP").run(5.0);
        assert_eq!(flight.words()[..2], ["LNAV", "LOC"]);
        assert_eq!((flight.0.own("FGC_NAV_TAKEOVER"), toggled(&flight)), (0.0, 0));
        let flight = flight.give("NAV CDI:1", 0.0).give("NAV CDI:2", 0.0).run(5.0);
        assert_eq!(flight.words()[0], "LOC");
        assert_eq!((flight.0.own("FGC_NAV_TAKEOVER"), toggled(&flight)), (side, toggles));
        let flight = flight.set(source, side).set(preview, 0.0).run(3.0);
        assert_eq!((flight.words()[0], flight.0.own("FGC_NAV_TAKEOVER"), toggled(&flight)), ("LOC", 0.0, toggles));
    }
}
