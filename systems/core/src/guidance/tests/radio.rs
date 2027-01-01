//! The radios' modes, flown with the made-up aircraft to the made-up beacons. The bounds are our own targets, from task 9
//! of issue #16; how the real one flies its beams is for the flights in the sim.
use super::aircraft::Aircraft;
use super::beacons::{Ils, Vor, place};
use super::*;
use crate::guidance::lateral::Mode as Roll;
use crate::guidance::vertical::Mode;
use crate::guidance::{Radio, Source};

enum Beacon {
    Vor(Vor),
    Ils(Ils),
}

struct Flight {
    now: Guidance,
    inputs: Inputs,
    electrics: Electrics,
    aircraft: Aircraft,
    beacon: Beacon,
}

impl Flight {
    /// Level at this height and speed at a place, with this heading, the autopilot on.
    fn at(at: [f64; 2], heading: f64, altitude: f64, airspeed: f64, beacon: Beacon) -> Self {
        let mut electrics = Electrics::default();
        electrics.volts = electrics.volts.map(|_| 28.0);
        let mut aircraft = Aircraft::level(12_500.0, altitude, airspeed);
        (aircraft.at, aircraft.heading) = (at, heading);
        let inputs = Inputs { selected: altitude, bugs: [heading; 2], ..Default::default() };
        let mut flight = Flight { now: Guidance::default(), inputs, electrics, aircraft, beacon };
        flight.run(1.0);
        flight.press(Button::Autopilot);
        flight
    }

    fn step(&mut self) {
        self.aircraft.tell(&mut self.inputs);
        match &self.beacon {
            Beacon::Vor(vor) => vor.tell(&self.aircraft, &mut self.inputs),
            Beacon::Ils(ils) => ils.tell(&self.aircraft, &mut self.inputs),
        }
        let pulled = Pulled::default();
        let power = Power { electrics: &self.electrics, pulled: &pulled };
        self.now.step(&self.inputs, power, Faults::default(), STEP);
        self.aircraft.step(self.now.orders(&self.inputs), STEP);
    }

    fn run(&mut self, seconds: f64) {
        (0..(seconds / STEP).round() as u32).for_each(|_| self.step());
    }

    fn press(&mut self, button: Button) {
        self.inputs.pressed[button as usize] += 1;
        self.run(STEP);
    }

    fn radio(&self) -> Radio {
        self.inputs.radios[0]
    }

    fn roll(&self) -> Roll {
        self.now.modes.lateral.mode
    }

    /// Flies until this holds, for no longer than so many seconds, and says how many it took.
    fn until(&mut self, what: &str, most: f64, holds: impl Fn(&Flight) -> bool) -> f64 {
        for step in 0..(most / STEP) as u32 {
            self.step();
            if holds(self) {
                return f64::from(step) * STEP;
            }
        }
        panic!("no {what} within {most} s: {:?} {:?}", self.radio(), self.now.modes.lateral)
    }
}

/// Feet of a mile.
const MILE: f64 = 6076.12;
/// The runway of the tests: its threshold at the middle of the made-up land, flown toward the east.
const RUNWAY: f64 = 90.0;

fn ils(dme: bool) -> Beacon {
    Beacon::Ils(Ils { threshold: [0.0; 2], course: RUNWAY, dme })
}

/// So many miles before the threshold and beside the extended centre line (positive: to the south).
fn before(miles: f64, south: f64) -> [f64; 2] {
    place(place([0.0; 2], RUNWAY + 180.0, miles * MILE), 180.0, south * MILE)
}

#[test]
fn the_localizer_is_caught_from_any_side_and_across_a_wind() {
    for angle in [30.0, 45.0, 90.0] {
        for side in [1.0, -1.0] {
            for (wind, dme) in [(-20.0, true), (20.0, false)] {
                // from the south it goes north of east, and the other way round
                let at = before(14.0, side * 2.5);
                let mut flight = Flight::at(at, RUNWAY - side * angle, 3000.0, 150.0, ils(dme));
                flight.aircraft.wind = [0.0, wind];
                flight.press(Button::Navigation);
                assert_eq!(flight.now.words()[0], "HDG");
                assert_eq!(flight.now.armed_roll(), "LOC");
                flight.until("capture", 300.0, |flight| flight.roll() == Roll::Localizer);
                flight.run(75.0);
                for _ in 0..30 {
                    flight.run(1.0);
                    let off = flight.radio().deviation;
                    assert!(off.abs() < 18.75, "{angle} from {side}, wind {wind}: {off} mV");
                }
                assert_eq!(flight.now.words()[0], "LOC");
                assert!(flight.now.modes.glide.is_none(), "NAV brings no glideslope");
            }
        }
    }
}

#[test]
fn down_the_approach_the_glideslope_waits_for_the_localizer() {
    // from below, and from above: the slope 10 miles out is 3,200 ft up
    for (altitude, dme) in [(2000.0, true), (2000.0, false), (3800.0, true)] {
        let mut flight = Flight::at(before(11.0, 1.0), RUNWAY - 30.0, altitude, 140.0, ils(dme));
        flight.press(Button::Approach);
        assert_eq!(flight.now.armed_roll(), "LOC");
        assert_eq!(flight.now.armed(), "GS");
        if altitude > 3000.0 {
            // above the slope: a lower altitude, and a vertical speed takes it down through the slope
            flight.inputs.selected = 1000.0;
            flight.press(Button::VerticalSpeed);
            flight.inputs.wheel -= 12;
            flight.aircraft.power *= 0.6;
        } else {
            flight.press(Button::Altitude);
        }
        flight.until("glideslope", 400.0, |flight| {
            let glide = flight.now.modes.vertical.mode == Mode::Glide;
            assert!(!glide || flight.roll() == Roll::Ils, "the glideslope before the localizer");
            glide
        });
        assert_eq!(flight.now.words(), ["LOC", "GS"]);
        assert_eq!(flight.now.armed(), "");
        // the power for the descent: the crew sets it
        flight.aircraft.power *= if altitude > 3000.0 { 1.0 } else { 0.55 };
        flight.run(40.0);
        while flight.aircraft.altitude > 200.0 {
            flight.run(1.0);
            let radio = flight.radio();
            let glide = radio.glide.unwrap_or(f64::NAN);
            assert!(glide.abs() < 37.5, "{altitude} {dme} at {} ft: {glide} mV", flight.aircraft.altitude);
            assert!(radio.deviation.abs() < 18.75, "{} mV across", radio.deviation);
        }
    }
}

#[test]
fn a_vor_is_tracked_over_the_station_and_onto_a_new_course() {
    let start = place([0.0; 2], 280.0, 15.0 * MILE);
    let vor = Vor { at: [0.0; 2], course: 90.0 };
    let mut flight = Flight::at(start, 120.0, 8000.0, 200.0, Beacon::Vor(vor));
    flight.aircraft.wind = [0.0, -20.0];
    flight.press(Button::Navigation);
    assert_eq!(flight.now.armed_roll(), "VOR");
    flight.until("capture", 200.0, |flight| flight.roll() == Roll::Vor);
    flight.until("OS", 400.0, |flight| flight.now.words()[0] == "OS");
    // the needle has no meaning here; a new course is set on the way through
    let Beacon::Vor(vor) = &mut flight.beacon else { unreachable!() };
    vor.course = 150.0;
    let mut most: f64 = 0.0;
    flight.until("the end of OS", 120.0, |flight| {
        assert!(flight.aircraft.bank.abs() < 14.5, "{} degrees of bank over the station", flight.aircraft.bank);
        flight.now.words()[0] == "VOR"
    });
    flight.run(120.0);
    for _ in 0..240 {
        flight.run(1.0);
        most = most.max(flight.aircraft.bank.abs());
        assert_eq!(flight.now.words()[0], "VOR");
    }
    let off = flight.radio().deviation;
    assert!(off.abs() < 37.5 && most < 25.0, "{off} mV, {most} degrees of bank");
    assert!((flight.aircraft.heading - 150.0).abs() < 12.0, "{}", flight.aircraft.heading);
}

#[test]
fn the_back_course_turns_the_right_way_and_has_no_glideslope() {
    // east of the runway, coming back west, and south of the centre line: that is on the left of the pilot
    let at = place(before(-14.0, 0.0), 180.0, 1.5 * MILE);
    let mut flight = Flight::at(at, 300.0, 3000.0, 150.0, ils(true));
    flight.press(Button::BackCourse);
    assert_eq!(flight.now.armed_roll(), "BC");
    flight.until("capture", 300.0, |flight| flight.roll() == Roll::BackCourse);
    flight.run(120.0);
    assert!(flight.radio().deviation.abs() < 18.75, "{} mV", flight.radio().deviation);
    assert!((flight.aircraft.heading - 270.0).abs() < 5.0, "{}", flight.aircraft.heading);
    assert_eq!((flight.now.words()[0], flight.now.armed()), ("BC", ""));
    assert!(flight.now.modes.glide.is_none());
}

#[test]
fn what_takes_a_radio_mode_off() {
    let armed = || {
        let mut flight = Flight::at(before(20.0, 3.0), RUNWAY, 3000.0, 180.0, ils(true));
        flight.press(Button::Approach);
        flight.run(5.0);
        assert_eq!((flight.roll(), flight.now.armed_roll(), flight.now.armed()), (Roll::Heading, "LOC", "GS"));
        flight
    };
    let off = |flight: &Flight, roll: Roll| {
        assert_eq!((flight.roll(), flight.now.armed_roll(), flight.now.armed()), (roll, "", ""));
    };
    for button in [Button::Approach, Button::Heading] {
        let mut flight = armed();
        flight.press(button);
        off(&flight, Roll::Heading);
    }
    for button in [Button::Standby, Button::Couple] {
        let mut flight = armed();
        flight.press(button);
        off(&flight, Roll::Basic);
    }
    // NAV instead: the localizer alone
    let mut flight = armed();
    flight.press(Button::Navigation);
    assert_eq!((flight.now.armed_roll(), flight.now.armed()), ("LOC", ""));
    // another frequency, and another kind of source
    for change in [|ils: &mut Radio| ils.frequency += 0.2, |ils: &mut Radio| ils.source = Source::Vor] {
        let mut flight = armed();
        let pulled = Pulled::default();
        let power = Power { electrics: &flight.electrics, pulled: &pulled };
        change(&mut flight.inputs.radios[0]);
        flight.now.step(&flight.inputs, power, Faults::default(), STEP);
        off(&flight, Roll::Heading);
    }
    // with no station that a mode can fly the button does nothing
    let mut flight = armed();
    flight.press(Button::Approach);
    flight.inputs.radios = Default::default();
    let pulled = Pulled::default();
    for pressed in [Button::Navigation, Button::Approach, Button::BackCourse] {
        flight.inputs.pressed[pressed as usize] += 1;
        let power = Power { electrics: &flight.electrics, pulled: &pulled };
        flight.now.step(&flight.inputs, power, Faults::default(), STEP);
    }
    off(&flight, Roll::Heading);
}

#[test]
fn a_vertical_mode_over_the_glideslope_takes_it_off_and_the_wheel_does_not() {
    let mut flight = Flight::at(before(10.0, 0.5), RUNWAY - 20.0, 2000.0, 140.0, ils(true));
    flight.press(Button::Approach);
    flight.press(Button::Altitude);
    flight.until("glideslope", 300.0, |flight| flight.now.modes.vertical.mode == Mode::Glide);
    flight.inputs.wheel += 6;
    flight.run(1.0);
    assert_eq!(flight.now.words(), ["LOC", "GS"]);
    flight.press(Button::VerticalSpeed);
    assert_eq!((flight.now.words(), flight.now.armed()), (["LOC", "VS"], ""));
}

#[test]
fn a_vor_approach_has_its_own_words() {
    let start = place([0.0; 2], 280.0, 12.0 * MILE);
    let mut flight = Flight::at(start, 125.0, 3000.0, 160.0, Beacon::Vor(Vor { at: [0.0; 2], course: 90.0 }));
    flight.press(Button::Approach);
    assert_eq!(flight.now.armed_roll(), "VOR");
    flight.until("capture", 200.0, |flight| flight.roll() == Roll::VorApproach);
    assert_eq!(flight.now.words()[0], "*VOR");
    flight.until("*OS", 600.0, |flight| flight.now.words()[0] == "*OS");
}

/// The FMS flies a straight line, and a localizer is previewed beside it, `deviation` millivolts off.
fn previewing(deviation: f64) -> (Radio, Radio) {
    let fms = Radio { source: Source::Fms, received: true, course: 350.0, ..Default::default() };
    let localizer = Radio {
        source: Source::Localizer,
        frequency: 110.3,
        received: true,
        course: 350.0,
        deviation,
        glide: Some(100.0),
        ..Default::default()
    };
    (fms, localizer)
}

/// PDF page 166.
#[test]
fn app_arms_the_previewed_approach_which_takes_over_from_the_fms() {
    let ((fms, far), (_, near)) = (previewing(140.0), previewing(0.0));
    let scene = super::Scene::on().with(|inputs| inputs.radios[0] = fms).press(Button::Navigation).run(5.0);
    assert_eq!(scene.now.words()[0], "LNAV");
    let scene = scene.with(|inputs| inputs.previews[0] = Some(far)).press(Button::Approach).run(20.0);
    let shown = (scene.now.words()[0], scene.now.armed_roll(), scene.now.armed());
    assert_eq!((shown, scene.now.modes.notes.source), (("LNAV", "LOC", "GS"), false));
    assert!(!scene.now.modes.takes_over());
    let scene = scene.with(|inputs| inputs.previews[0] = Some(near)).run(5.0);
    assert_eq!((scene.now.modes.lateral.mode, scene.now.armed_roll()), (Roll::Ils, ""));
    assert!(scene.now.modes.takes_over(), "the PFD is to show the localizer");
    // it does
    let scene = scene.with(|inputs| (inputs.radios[0], inputs.previews[0]) = (near, None)).run(5.0);
    assert_eq!((scene.now.modes.lateral.mode, scene.now.modes.takes_over()), (Roll::Ils, false));
    // the FMS chosen again ends the approach, also with the localizer beside it
    let scene = scene.with(|inputs| (inputs.radios[0], inputs.previews[0]) = (fms, Some(near))).run(1.0);
    assert_eq!((scene.now.modes.lateral.mode, scene.now.modes.takes_over()), (Roll::Basic, false));
    assert!(scene.now.modes.notes.source);
}

#[test]
fn a_preview_is_armed_beside_hdg_too_and_goes_with_its_button_or_its_source() {
    let (fms, far) = previewing(140.0);
    let armed = || {
        super::Scene::on()
            .with(|inputs| (inputs.radios[0], inputs.previews[0]) = (fms, Some(far)))
            .press(Button::Approach)
    };
    assert_eq!((armed().now.words()[0], armed().now.armed_roll()), ("HDG", "LOC"));
    let off = armed().press(Button::Approach);
    assert_eq!((off.now.words()[0], off.now.armed_roll()), ("HDG", ""));
    // the preview is taken away
    let gone = armed().with(|inputs| inputs.previews[0] = None).run(1.0);
    assert_eq!((gone.now.armed_roll(), gone.now.modes.notes.source), ("", true));
    // without a preview the FMS has no approach of its own
    let none = super::Scene::on().with(|inputs| inputs.radios[0] = fms).press(Button::Approach);
    assert_eq!((none.now.armed_roll(), none.now.modes.notes.source), ("", true));
    // HDG pressed while LNAV flies with an approach armed flies HDG
    let lnav = super::Scene::on().with(|inputs| inputs.radios[0] = fms).press(Button::Navigation).run(5.0);
    let lnav = lnav.with(|inputs| inputs.previews[0] = Some(far)).press(Button::Approach).press(Button::Heading);
    assert_eq!((lnav.now.words()[0], lnav.now.armed_roll()), ("HDG", ""));
}
