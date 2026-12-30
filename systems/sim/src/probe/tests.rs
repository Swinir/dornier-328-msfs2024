//! The probe with a made-up autopilot, which follows the references as the simulator's is said to.
use super::*;
use crate::vars::Fake;

/// A simulator in level flight, with an autopilot.
struct Flight {
    sim: Fake,
    probe: Probe,
    /// It comes on when told, and follows.
    willing: bool,
    /// How often the bank's reference was found written.
    written: u32,
    heard: usize,
}

const PICTURE: f64 = 0.05;

impl Flight {
    fn new() -> Self {
        let mut sim = Fake::default();
        sim.given.extend(GIVEN.map(|(name, _)| (name.into(), 0.0)));
        // 2 degrees nose up, 3 degrees of left bank
        sim.given.extend([("PLANE PITCH DEGREES".into(), -2.0), ("PLANE BANK DEGREES".into(), 3.0)]);
        let probe = Probe::new(&mut sim);
        Flight { sim, probe, willing: true, written: 0, heard: 0 }
    }

    fn order(&mut self, name: &str, value: f64) {
        self.sim.own.insert(format!("DO328_PROBE_{name}"), value);
    }
    fn told(&self, name: &str) -> f64 {
        self.sim.own[&format!("DO328_PROBE_{name}")]
    }
    fn is(&self, name: &str) -> f64 {
        self.sim.given[name]
    }
    fn events(&self, name: &str) -> Vec<Vec<i32>> {
        self.sim.events.iter().filter(|(event, _)| event == name).map(|(_, values)| values.clone()).collect()
    }

    fn picture(&mut self) {
        self.sim.given.insert("AUTOPILOT BANK HOLD REF".into(), 99.0); // the simulator writes over it
        self.probe.picture(&mut self.sim, PICTURE);
        self.written += u32::from(self.is("AUTOPILOT BANK HOLD REF") != 99.0);
        let news: Vec<_> = self.sim.events[self.heard..].to_vec();
        for (event, values) in news {
            match event.as_str() {
                "AUTOPILOT_ON" if self.willing => self.sim.given.insert("AUTOPILOT MASTER".into(), 1.0),
                "AUTOPILOT_OFF" => self.sim.given.insert("AUTOPILOT MASTER".into(), 0.0),
                "AP_PITCH_REF_SET" => {
                    let pitch = f64::from(values[0]) / 16384.0 * 20.0;
                    self.sim.given.insert("AUTOPILOT PITCH HOLD REF".into(), pitch)
                }
                _ => None,
            };
        }
        self.heard = self.sim.events.len();
        if self.is("AUTOPILOT MASTER") > 0.5 {
            for (plane, asked) in
                [("PLANE PITCH DEGREES", "AUTOPILOT PITCH HOLD REF"), ("PLANE BANK DEGREES", "AUTOPILOT BANK HOLD REF")]
            {
                let (now, asked) = (self.is(plane), self.is(asked));
                if asked != 99.0 {
                    self.sim.given.insert(plane.into(), now + (asked - now) * 0.1);
                }
            }
        }
    }

    fn fly(&mut self, seconds: f64) {
        (0..(seconds / PICTURE).round() as u32).for_each(|_| self.picture());
    }
}

/// A flight in which the probe steers this way.
fn steered(way: u8) -> Flight {
    let mut flight = Flight::new();
    flight.fly(1.0);
    flight.order("WAY", f64::from(way));
    flight.fly(1.0);
    flight
}

#[test]
fn nothing_is_touched_until_it_is_asked() {
    let mut flight = Flight::new();
    flight.fly(5.0);
    assert_eq!((flight.sim.events.len(), flight.sim.set, flight.written), (0, 0, 0));
}

#[test]
fn it_starts_with_the_attitude_it_finds_and_writes_the_bank_in_every_picture() {
    let mut flight = steered(VARIABLES);
    assert_eq!(flight.events("AUTOPILOT_ON").len(), 1);
    assert_eq!((flight.told("PITCH"), flight.told("BANK")), (2.0, -3.0));
    assert!(
        (flight.is("PLANE PITCH DEGREES") + 2.0).abs() < 0.01 && (flight.is("PLANE BANK DEGREES") - 3.0).abs() < 0.01
    );
    let before = flight.written;
    flight.fly(2.0);
    assert_eq!(flight.written - before, 40);
}

#[test]
fn the_references_are_there_before_the_autopilot_comes_on() {
    for way in [VARIABLES, EVENT] {
        let mut flight = Flight::new();
        flight.willing = false;
        flight.order("WAY", f64::from(way));
        flight.picture();
        assert!((flight.is("AUTOPILOT PITCH HOLD REF") + 2.0).abs() < 0.001, "{way}");
        assert_eq!(flight.is("AUTOPILOT BANK HOLD REF"), 3.0);
        let events: Vec<_> = flight.sim.events.iter().map(|(name, _)| name.as_str()).collect();
        assert_eq!(events.last(), Some(&"AUTOPILOT_ON"));
    }
}

#[test]
fn nose_up_and_right_bank_go_out_with_the_simulators_signs() {
    for way in [VARIABLES, EVENT, HOLDS, MANAGED] {
        let mut flight = steered(way);
        flight.order("PITCH", 5.0);
        flight.order("BANK", 20.0);
        flight.fly(20.0);
        assert!((flight.is("PLANE PITCH DEGREES") + 5.0).abs() < 0.1, "{way}");
        assert!((flight.is("PLANE BANK DEGREES") + 20.0).abs() < 0.1, "{way}");
        // from 2 degrees at 3 a second, from -3 at 4 a second, each until a tenth of the change is left
        let (pitch, bank) = (flight.told("PITCH_REACHED"), flight.told("BANK_REACHED"));
        assert!(pitch > 0.8 && pitch < 2.5 && bank > 5.0 && bank < 7.0, "{way}: {pitch} {bank}");
        assert!(flight.told("PITCH_OVER") < 0.1 && flight.told("BANK_SWING") < 1.0);
    }
}

#[test]
fn each_way_uses_its_own_means() {
    let seen = |way: u8| {
        let mut flight = steered(way);
        flight.order("PITCH", 5.0);
        flight.fly(3.0);
        let holds = [flight.is("AUTOPILOT PITCH HOLD"), flight.is("AUTOPILOT BANK HOLD")];
        let events = ["AP_PITCH_REF_SET", "AP_ATT_HOLD_ON", "AP_BANK_HOLD_ON", "AP_AVIONICS_MANAGED_ON"];
        (holds, events.map(|name| !flight.events(name).is_empty()))
    };
    assert_eq!(seen(VARIABLES), ([1.0, 1.0], [false; 4]));
    assert_eq!(seen(EVENT), ([0.0, 0.0], [true, false, false, false]));
    assert_eq!(seen(HOLDS), ([0.0, 0.0], [false, true, true, false]));
    assert_eq!(seen(MANAGED), ([1.0, 1.0], [false, false, false, true]));
}

#[test]
fn the_event_is_a_share_of_the_most_pitch_and_goes_only_when_it_changes() {
    let mut flight = steered(EVENT);
    flight.order("PITCH", 5.0);
    flight.fly(3.0);
    let sent = flight.events("AP_PITCH_REF_SET");
    assert_eq!(sent.last(), Some(&vec![-4096]));
    flight.fly(3.0);
    assert_eq!(flight.events("AP_PITCH_REF_SET").len(), sent.len());
}

#[test]
fn a_sign_can_be_turned_round() {
    let mut flight = steered(VARIABLES);
    flight.order("TURN_PITCH", 1.0);
    flight.order("PITCH", 5.0);
    flight.order("BANK", 10.0);
    flight.fly(1.5);
    assert!(flight.is("AUTOPILOT PITCH HOLD REF") > 4.9 && flight.is("PLANE BANK DEGREES") < 3.0);
}

#[test]
fn it_tells_when_the_autopilot_does_not_come_on() {
    let mut flight = Flight::new();
    flight.willing = false;
    flight.order("WAY", 1.0);
    flight.fly(1.5);
    assert_eq!((flight.told("WAY"), flight.told("END")), (1.0, 0.0));
    flight.fly(1.0);
    assert_eq!(
        (flight.told("WAY"), flight.told("END"), flight.told("OTHERS")),
        (0.0, f64::from(End::Refused as u8), 0.0)
    );
}

#[test]
fn it_sees_when_somebody_else_switches_the_autopilot() {
    let mut flight = steered(VARIABLES);
    assert_eq!(flight.told("OTHERS"), 0.0);
    flight.sim.given.insert("AUTOPILOT MASTER".into(), 0.0);
    flight.fly(5.0);
    assert_eq!(
        (flight.told("WAY"), flight.told("END"), flight.told("OTHERS")),
        (0.0, f64::from(End::Others as u8), 1.0)
    );
    assert_eq!(flight.events("AUTOPILOT_ON").len(), 1, "it does not switch it on again");
    flight.sim.given.insert("AUTOPILOT MASTER".into(), 1.0);
    flight.fly(1.0);
    assert_eq!((flight.told("WAY"), flight.told("OTHERS")), (0.0, 2.0));
}

#[test]
fn it_lets_go_when_asked_and_when_it_went_too_far() {
    let mut flight = steered(MANAGED);
    flight.order("WAY", 0.0);
    flight.fly(1.0);
    assert_eq!((flight.told("END"), flight.told("OTHERS"), flight.is("AUTOPILOT MASTER")), (0.0, 0.0, 0.0));
    assert_eq!(flight.events("AP_AVIONICS_MANAGED_OFF").len(), 1);
    for (name, value) in [("PLANE PITCH DEGREES", 26.0), ("PLANE BANK DEGREES", -46.0)] {
        let mut flight = steered(VARIABLES);
        flight.sim.given.insert(name.into(), value);
        flight.fly(0.1);
        assert_eq!((flight.told("WAY"), flight.told("END")), (0.0, f64::from(End::TooFar as u8)), "{name}");
        assert_eq!(flight.events("AUTOPILOT_OFF").len(), 1);
    }
}

#[test]
fn it_does_not_start_on_the_ground() {
    let mut flight = Flight::new();
    flight.sim.given.insert("SIM ON GROUND".into(), 1.0);
    flight.order("WAY", 1.0);
    flight.fly(1.0);
    assert_eq!((flight.told("WAY"), flight.told("END")), (0.0, f64::from(End::Ground as u8)));
    assert!(flight.sim.events.is_empty());
}

#[test]
fn no_more_than_the_limits_is_asked_for() {
    let mut flight = steered(VARIABLES);
    flight.order("PITCH", -60.0);
    flight.order("BANK", 60.0);
    flight.fly(20.0);
    assert_eq!((flight.told("PITCH_ORDER"), flight.told("BANK_ORDER")), (-20.0, 35.0));
}

#[test]
fn the_trim_is_moved_once_and_watched() {
    let mut flight = Flight::new();
    flight.sim.given.insert("ELEVATOR TRIM POSITION".into(), 1.5);
    flight.order("WAY", 1.0);
    flight.fly(1.0);
    assert_eq!((flight.is("ELEVATOR TRIM POSITION"), flight.told("TRIM_AWAY")), (1.5, 0.0));
    flight.order("TRIM", -1.0);
    flight.fly(1.0);
    assert_eq!((flight.is("ELEVATOR TRIM POSITION"), flight.told("TRIM_AWAY")), (0.5, 0.0));
    flight.sim.given.insert("ELEVATOR TRIM POSITION".into(), 0.0); // the simulator puts it to neutral
    flight.fly(1.0);
    assert_eq!((flight.is("ELEVATOR TRIM POSITION"), flight.told("TRIM_AWAY")), (0.0, -0.5));
}

#[test]
fn the_pictures_are_counted_and_the_slowest_second_kept() {
    let mut flight = steered(VARIABLES);
    flight.fly(2.0);
    assert!((flight.told("PICTURES") - 20.0).abs() < 1.0);
    (0..20).for_each(|_| flight.probe.picture(&mut flight.sim, 0.1));
    flight.fly(3.0);
    assert!((flight.told("PICTURES") - 20.0).abs() < 1.0 && (flight.told("SLOWEST") - 10.0).abs() < 1.0);
}

#[test]
fn a_swing_and_an_overshoot_are_measured() {
    let mut watch = Watch::default();
    watch.ask(0.0, 10.0);
    let angle = |time: f64| 10.0 - 10.0 * (-time / 4.0).exp() * time.cos();
    (1..=100).for_each(|i| watch.see(angle(f64::from(i) * PICTURE), PICTURE));
    let [gone, reached, over, _] = watch.results();
    assert!(
        (gone - 5.0).abs() < 1e-6 && reached > 1.0 && reached < 1.6 && over > 4.0 && over < 6.0,
        "{reached} {over}"
    );
    (0..400).for_each(|i| watch.see(10.0 + 2.0 * (f64::from(i) * PICTURE).sin(), PICTURE));
    assert!((watch.results()[3] - 4.0).abs() < 0.05);
    watch.ask(10.0, 0.0);
    assert_eq!(watch.results()[..3], [0.0, -1.0, 0.0]);
}
