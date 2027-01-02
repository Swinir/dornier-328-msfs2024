//! The link with a made-up simulator that moves its own gear, as the real one does.
use super::*;
use crate::vars::Fake;

struct Flight {
    sim: Fake,
    link: Link,
    electrics: Electrics,
    inputs: do328_core::electrics::Inputs,
    faults: Faults,
}

impl Flight {
    fn new(on_ground: bool, changes: &[(&str, f64)]) -> Self {
        let mut sim = Fake::default();
        let down = f64::from(u8::from(on_ground));
        for (name, value) in [
            ("GEAR CENTER POSITION", down),
            ("GEAR LEFT POSITION", down),
            ("GEAR RIGHT POSITION", down),
            ("TRAILING EDGE FLAPS LEFT PERCENT", 0.0),
            ("TRAILING EDGE FLAPS RIGHT PERCENT", 0.0),
            ("GEAR HANDLE POSITION", down),
            ("FLAPS HANDLE INDEX", 0.0),
            ("BRAKE LEFT POSITION", 0.0),
            ("BRAKE RIGHT POSITION", 0.0),
            ("BRAKE PARKING POSITION", 0.0),
            ("NOSEWHEEL MAX STEERING ANGLE", 60.0),
            ("STEER INPUT CONTROL", 0.0),
            ("AILERON LEFT DEFLECTION PCT", 0.0),
            ("AILERON RIGHT DEFLECTION PCT", 0.0),
            ("GEAR EMERGENCY HANDLE POSITION", 0.0),
            ("SIM ON GROUND", down),
            ("AIRSPEED INDICATED", 200.0 * (1.0 - down)),
            ("AMBIENT TEMPERATURE", 15.0),
        ] {
            sim.given.insert(name.into(), value);
        }
        sim.own.extend([("DO328_HYD_STBY_PUMP".into(), 1.0), ("DO328_HYD_VALVE".into(), 1.0)]);
        sim.own.extend(changes.iter().map(|&(name, value)| (format!("DO328_{name}"), value)));
        let inputs = do328_core::electrics::Inputs {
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
        (0..100).for_each(|_| electrics.step(&inputs, Faults::default(), STEP));
        let link = Link::new(&mut sim);
        Flight { sim, link, electrics, inputs, faults: Faults::default() }
    }

    /// Sixty pictures a second, of which one in three makes a step. The simulator's gear follows its lever in 6 s.
    fn run(mut self, seconds: f64) -> Self {
        let picture = 1.0 / 60.0;
        for n in 0..(seconds * 60.0).round() as u32 {
            let goal = self.sim.given["GEAR HANDLE POSITION"];
            for leg in ["CENTER", "LEFT", "RIGHT"] {
                let at = self.sim.given.get_mut(&format!("GEAR {leg} POSITION")).expect("it is there");
                *at += (goal - *at).clamp(-picture / 6.0, picture / 6.0);
            }
            if n % 3 == 2 {
                self.link.steps(&mut self.sim, 1, &self.electrics, &self.inputs.pulled, self.faults);
            } else {
                self.link.hold(&mut self.sim, picture);
            }
        }
        self
    }

    fn given(mut self, name: &str, value: f64) -> Self {
        self.sim.given.insert(name.into(), value);
        self
    }

    fn own(mut self, name: &str, value: f64) -> Self {
        self.sim.own.insert(format!("DO328_{name}"), value);
        self
    }

    fn dead(mut self) -> Self {
        self.electrics = Electrics::default();
        self
    }

    fn leg(&self, leg: &str) -> f64 {
        self.sim.given[&format!("GEAR {leg} POSITION")]
    }
}

#[test]
fn a_healthy_aircraft_is_left_alone() {
    let flight = Flight::new(true, &[]).run(20.0);
    assert!(flight.sim.own["DO328_HYD_PSI"] > 2900.0);
    let before = flight.sim.set;
    let flight = flight.run(10.0);
    assert_eq!(flight.sim.set, before);
    let flight = flight.given("SIM ON GROUND", 0.0).given("GEAR HANDLE POSITION", 0.0).run(8.0);
    assert_eq!([flight.leg("CENTER"), flight.leg("LEFT"), flight.leg("RIGHT")], [0.0; 3]);
    // the simulator's gear and ours take the same time: hardly a correction
    assert!(flight.sim.set - before < 40, "{}", flight.sim.set - before);
}

#[test]
fn a_leg_that_the_simulator_leaves_just_short_of_its_lock_is_brought_home() {
    let mut flight = Flight::new(true, &[]).run(2.0);
    flight.sim.given.insert("GEAR LEFT POSITION".into(), 0.9976); // seen after a landing on 2026-12-31
    (0..3).for_each(|_| flight.link.hold(&mut flight.sim, 1.0 / 60.0));
    assert_eq!(flight.sim.given["GEAR LEFT POSITION"], 1.0);
}

#[test]
fn it_takes_over_the_gear_as_it_finds_it() {
    let flight = Flight::new(false, &[]).run(3.0);
    assert_eq!((flight.leg("LEFT"), flight.sim.own["DO328_HYD_MAIN_PMP_INOP"]), (0.0, 0.0));
}

#[test]
fn a_simulator_that_says_nothing_yet_does_not_drop_the_aircraft() {
    let flight = Flight::new(true, &[]);
    let flight = flight.given("GEAR LEFT POSITION", 0.0).given("NOSEWHEEL MAX STEERING ANGLE", 0.0).run(0.1);
    assert!(flight.link.now.as_ref().is_some_and(|now| now.gear.down()));
    assert!((flight.run(20.0).sim.given["NOSEWHEEL MAX STEERING ANGLE"] - 60.0).abs() < 0.1);
}

#[test]
fn a_flight_loaded_anew_is_taken_as_it_is() {
    let flight = Flight::new(false, &[]).run(20.0).dead().given("GEAR HANDLE POSITION", 1.0).run(1.0);
    let flight = ["CENTER", "LEFT", "RIGHT"].iter().fold(flight, |flight, leg| {
        flight.given(&format!("GEAR {leg} POSITION"), 1.0) // on the ramp, without any power
    });
    assert_eq!(flight.given("SIM ON GROUND", 1.0).run(5.0).leg("LEFT"), 1.0);
}

#[test]
fn without_pressure_the_gear_stays_up_until_the_emergency_handle() {
    let flight = Flight::new(false, &[]).run(20.0).dead().given("GEAR HANDLE POSITION", 1.0).run(10.0);
    assert!(flight.leg("LEFT") < 0.01, "{}", flight.leg("LEFT"));
    let flight = flight.given("GEAR EMERGENCY HANDLE POSITION", 1.0).run(60.0);
    assert!(flight.leg("LEFT") > 0.99 && flight.sim.own["DO328_HYD_COVER_OPEN"] > 0.5);
}

#[test]
fn the_pump_s_own_lever_and_cover_work_too() {
    let mut flight = Flight::new(false, &[]).run(20.0).dead().own("HANDPUMP_COVER", 1.0);
    flight = flight.given("GEAR HANDLE POSITION", 1.0);
    for stroke in 0..30 {
        flight = flight.own("HANDPUMP_LEVER", f64::from(1 + stroke % 2)).run(1.0);
    }
    assert!(flight.leg("RIGHT") > 0.99);
}

#[test]
fn the_flaps_go_only_with_pressure() {
    let flight = Flight::new(false, &[("HYD_MAIN", 1.0), ("HYD_STBY_PUMP", 0.0)]).run(5.0);
    let mut flight = flight.given("FLAPS HANDLE INDEX", 3.0);
    flight.sim.given.insert("TRAILING EDGE FLAPS LEFT PERCENT".into(), 0.4);
    let flight = flight.run(2.0);
    assert_eq!(flight.sim.given["TRAILING EDGE FLAPS LEFT PERCENT"], 0.0);
    assert_eq!(flight.sim.own["DO328_FLAP_CTRL_FAIL"], 1.0);
    let flight = flight.own("HYD_MAIN", 0.0).run(40.0);
    assert!(flight.sim.given["TRAILING EDGE FLAPS RIGHT PERCENT"] > 0.99);
}

#[test]
fn empty_accumulators_take_the_brakes_away() {
    let flight = Flight::new(true, &[("HYD_MAIN", 1.0), ("HYD_STBY_PUMP", 0.0)]).run(2.0);
    let flight = flight.given("BRAKE LEFT POSITION", 0.8).run(1.0);
    assert!(flight.sim.given["BRAKE LEFT POSITION"] < 0.05);
    let flight = flight.own("HYD_MAIN", 0.0).run(20.0).given("BRAKE LEFT POSITION", 0.8).run(1.0);
    assert_eq!(flight.sim.given["BRAKE LEFT POSITION"], 0.8);
}

#[test]
fn max_brakes_and_off_lets_go() {
    let flight = Flight::new(true, &[]).run(20.0).own("BRAKE", 1.0).run(1.0);
    assert!(flight.sim.given["BRAKE RIGHT POSITION"] > 0.95);
    let flight = flight.own("BRAKE", 0.0).run(1.0);
    assert_eq!(flight.sim.given["BRAKE RIGHT POSITION"], 0.0);
}

#[test]
fn a_leaking_accumulator_lets_the_parking_brake_go_and_a_full_one_sets_it_again() {
    let mut flight = Flight::new(true, &[("BRAKE", 2.0)]).dead().given("BRAKE PARKING POSITION", 1.0);
    flight.faults.set(do328_core::faults::Fault::ParkLeak, true);
    let mut flight = flight.run(200.0);
    assert_eq!(flight.sim.given["BRAKE PARKING POSITION"], 0.0);
    flight.faults = Faults::default();
    let flight = flight.own("HANDPUMP_COVER", 1.0).own("HANDPUMP_SELECTOR", 1.0);
    let flight = (0..60).fold(flight, |flight, n| flight.own("HANDPUMP_LEVER", f64::from(1 + n % 2)).run(0.5));
    assert_eq!(flight.sim.given["BRAKE PARKING POSITION"], 1.0);
}

/// The simulator takes the number that it is given for this variable as degrees, whatever unit is named, and starts
/// with one of its own: full pedal turned the aircraft in a circle of 108 m, its wheel at 3 degrees.
#[test]
fn the_simulator_is_given_degrees_whatever_it_said_before() {
    let flight = Flight::new(true, &[]).given("NOSEWHEEL MAX STEERING ANGLE", 3.0).run(20.0);
    assert!((flight.sim.given["NOSEWHEEL MAX STEERING ANGLE"] - 60.0).abs() < 0.1);
}

/// QRH, PDF pages 208 and 210. 180 is the simulator's number for a wheel that turns freely: its documentation,
/// "Notes On Free Castering".
#[test]
fn a_nose_wheel_without_steering_turns_freely() {
    let angle = |flight: &Flight| flight.sim.given["NOSEWHEEL MAX STEERING ANGLE"];
    let flight = Flight::new(true, &[]).run(20.0);
    assert!((angle(&flight) - 60.0).abs() < 1.0);
    let flight = flight.own("NWS", 1.0).run(1.0);
    assert_eq!(angle(&flight), 180.0);
    let flight = flight.own("NWS", 0.0).run(3.0);
    assert!((angle(&flight) - 60.0).abs() < 1.0);
    let mut flight = flight;
    flight.faults.set(do328_core::faults::Fault::Steering, true);
    assert_eq!(angle(&flight.run(1.0)), 180.0);
}

/// Steering that works acts half a second after the nose wheel's touchdown: until then the wheel is straight.
#[test]
fn a_nose_wheel_with_steering_is_not_free_while_it_waits() {
    let flight = Flight::new(true, &[]).run(20.0).given("SIM ON GROUND", 0.0).run(1.0);
    let flight = flight.given("SIM ON GROUND", 1.0).run(0.2);
    assert_eq!(flight.sim.given["NOSEWHEEL MAX STEERING ANGLE"], 0.0);
}

/// AOM volume 2, PDF page 727.
#[test]
fn above_high_taxi_only_the_pedals_steer() {
    let angle = |flight: &Flight| flight.sim.given["NOSEWHEEL MAX STEERING ANGLE"];
    let flight = Flight::new(true, &[]).own("CONDITION_L", 76.7).own("CONDITION_R", 39.5).run(20.0);
    assert!((angle(&flight) - 60.0).abs() < 1.0);
    let flight = flight.own("CONDITION_R", 100.0).run(1.0);
    assert!((angle(&flight) - 10.0).abs() < 1.0, "one lever is enough");
    // with the steering off the pedals turn nothing either: the wheel is free
    let flight = flight.own("NWS", 1.0).run(1.0);
    assert_eq!(angle(&flight), 180.0);
}

/// The button on the tiller, same page: the wheel hears the tiller alone.
#[test]
fn the_tillers_button_parts_the_pedals_from_the_wheel() {
    let angle = |flight: &Flight| flight.sim.given["NOSEWHEEL MAX STEERING ANGLE"];
    let flight = Flight::new(true, &[]).own("CONDITION_L", 39.5).own("CONDITION_R", 39.5).run(20.0);
    let flight = flight.own("TILLER_BUTTON", 1.0).run(1.0);
    assert_eq!(angle(&flight), 0.0);
    let flight = flight.given("STEER INPUT CONTROL", -0.5).run(1.0);
    assert!((angle(&flight) - 60.0).abs() < 1.0);
    let flight = flight.own("CONDITION_L", 100.0).run(1.0);
    assert!((angle(&flight) - 10.0).abs() < 1.0, "the tiller is dead above HIGH TAXI, and the pedals are left");
    let flight = flight.own("TILLER_BUTTON", 0.0).run(1.0);
    assert!((angle(&flight) - 10.0).abs() < 1.0);
}

/// The option of the tablet, for those who have a tiller axis: the pedals as on the real aircraft.
#[test]
fn with_the_option_the_pedals_have_ten_degrees() {
    let angle = |flight: &Flight| flight.sim.given["NOSEWHEEL MAX STEERING ANGLE"];
    let flight = Flight::new(true, &[]).own("CONDITION_L", 39.5).own("CONDITION_R", 39.5).run(20.0);
    assert!((angle(&flight) - 60.0).abs() < 1.0, "without it they work the tiller too");
    let flight = flight.own("PEDALS_REAL", 1.0).run(1.0);
    assert!((angle(&flight) - 10.0).abs() < 1.0);
    let flight = flight.given("STEER INPUT CONTROL", -0.5).run(1.0);
    assert!((angle(&flight) - 60.0).abs() < 1.0, "the tiller has its own");
    let flight = flight.own("CONDITION_L", 100.0).run(1.0);
    assert!((angle(&flight) - 10.0).abs() < 1.0);
}

/// Our button is the only one that counts: the SDK names no key that gives an aircraft its anti-skid.
#[test]
fn the_anti_skid_button_switches_it_off() {
    let flight = Flight::new(true, &[]).run(20.0);
    assert_eq!(flight.sim.own["DO328_ANTI_SKID_INOP"], 0.0);
    assert_eq!(flight.own("ANTI_SKID", 1.0).run(1.0).sim.own["DO328_ANTI_SKID_INOP"], 1.0);
}

#[test]
fn a_simulator_that_knows_none_of_the_names_is_no_trouble() {
    let mut flight = Flight::new(true, &[]);
    flight.sim = Fake::default();
    flight.link = Link::new(&mut flight.sim);
    flight.link.steps(&mut flight.sim, 1, &flight.electrics, &flight.inputs.pulled, flight.faults);
    assert_eq!(flight.sim.set, 0);
}

/// AOM volume 2, PDF page 703: the button parts the pedals only with both condition levers at MIN.
#[test]
fn the_tillers_button_does_nothing_away_from_min() {
    let angle = |flight: &Flight| flight.sim.given["NOSEWHEEL MAX STEERING ANGLE"];
    let flight = Flight::new(true, &[]).own("CONDITION_L", 76.7).own("CONDITION_R", 76.7).run(20.0);
    let flight = flight.own("TILLER_BUTTON", 1.0).run(1.0);
    assert!(angle(&flight) > 50.0, "{}", angle(&flight));
}
