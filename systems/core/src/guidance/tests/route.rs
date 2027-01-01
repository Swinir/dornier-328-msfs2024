//! LNAV: the made-up aircraft flies a made-up route as the FMS unit steers it. The bounds are our own targets; how
//! closely the real one follows is for the flights in the sim.
use super::aircraft::Aircraft;
use super::beacons::{Route, place};
use super::*;
use crate::guidance::lateral::Mode as Roll;
use crate::guidance::watch::Notes;

const MILE: f64 = 6076.12;

struct Flight {
    now: Guidance,
    inputs: Inputs,
    electrics: Electrics,
    aircraft: Aircraft,
    route: Route,
}

impl Flight {
    /// Level at 8,000 ft and 200 kt, the autopilot on. The route goes 20 miles east, then north.
    fn at(at: [f64; 2], heading: f64) -> Self {
        let mut electrics = Electrics::default();
        electrics.volts = electrics.volts.map(|_| 28.0);
        let mut aircraft = Aircraft::level(12_500.0, 8000.0, 200.0);
        (aircraft.at, aircraft.heading) = (at, heading);
        let inputs = Inputs { selected: 8000.0, bugs: [heading; 2], ..Default::default() };
        let corner = place([0.0; 2], 90.0, 20.0 * MILE);
        let route = Route::new(vec![[0.0; 2], corner, place(corner, 0.0, 30.0 * MILE)]);
        let mut flight = Flight { now: Guidance::default(), inputs, electrics, aircraft, route };
        flight.run(1.0);
        flight.press(Button::Autopilot);
        flight
    }

    fn step(&mut self) {
        self.aircraft.tell(&mut self.inputs);
        self.route.tell(&self.aircraft, &mut self.inputs);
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

    /// Miles beside the leg that is flown.
    fn aside(&self) -> f64 {
        self.inputs.radios[0].aside
    }

    fn until(&mut self, what: &str, most: f64, holds: impl Fn(&Flight) -> bool) {
        for _ in 0..(most / STEP) as u32 {
            self.step();
            if holds(self) {
                return;
            }
        }
        panic!("no {what} within {most} s: {} miles beside, {:?}", self.aside(), self.now.modes.lateral);
    }

    /// The farthest from the leg over so many seconds, and the most bank.
    fn stays(&mut self, seconds: f64) -> (f64, f64) {
        (0..seconds as u32).fold((0.0, 0.0), |(aside, bank): (f64, f64), _| {
            self.run(1.0);
            (aside.max(self.aside().abs()), bank.max(self.aircraft.bank.abs()))
        })
    }
}

#[test]
fn nav_arms_lnav_which_is_captured_and_follows_the_route_round_its_corner() {
    for wind in [[0.0, 0.0], [0.0, 30.0], [0.0, -30.0], [25.0, 0.0]] {
        // 3 miles south of the first leg, heading northeast toward it
        let mut flight = Flight::at(place([0.0; 2], 135.0, 3.0 * MILE * 2_f64.sqrt()), 45.0);
        flight.aircraft.wind = wind;
        flight.press(Button::Navigation);
        assert_eq!((flight.now.words()[0], flight.now.armed_roll()), ("HDG", "LNAV"));
        flight.until("capture", 100.0, |flight| flight.now.modes.lateral.mode == Roll::Lnav);
        assert!(flight.aside() < 3.0 && flight.aside() > 0.3, "{wind:?}: too late at {}", flight.aside());
        flight.run(70.0);
        let (aside, bank) = flight.stays(60.0);
        assert!(aside < 0.05 && bank < 8.0, "{wind:?}: {aside} miles, {bank} degrees on the first leg");
        flight.until("the corner", 300.0, |flight| flight.route.leg == 2);
        // a left turn begins west of the new leg, as far out as the turn needs; beyond it lies to the east
        let (mut beyond, mut bank): (f64, f64) = (0.0, 0.0);
        for _ in 0..90 {
            flight.run(1.0);
            (beyond, bank) = (beyond.max(flight.aside()), bank.max(flight.aircraft.bank.abs()));
        }
        assert!(beyond < 0.5 && bank <= 27.5, "{wind:?}: {beyond} miles beyond, {bank} degrees in the turn");
        let (aside, _) = flight.stays(100.0);
        assert!(aside < 0.05, "{wind:?}: {aside} miles on the second leg");
        assert_eq!((flight.now.words()[0], flight.now.modes.notes), ("LNAV", Notes::default()));
    }
}

#[test]
fn near_the_route_it_captures_at_once_and_away_from_it_it_waits() {
    let mut near = Flight::at(place([0.0; 2], 90.0, 2.0 * MILE), 90.0);
    near.press(Button::Navigation);
    near.run(4.0);
    assert_eq!(near.now.words()[0], "LNAV");
    // 6 miles south and flying along: it waits for the crew to turn toward it
    let mut far = Flight::at(place([0.0; 2], 180.0, 6.0 * MILE), 90.0);
    far.press(Button::Navigation);
    far.run(60.0);
    assert_eq!((far.now.words()[0], far.now.armed_roll()), ("HDG", "LNAV"));
    far.inputs.bugs = [30.0; 2];
    far.until("capture", 200.0, |flight| flight.now.modes.lateral.mode == Roll::Lnav);
}

#[test]
fn nav_takes_it_off_and_without_steering_it_is_given_up_at_once() {
    let on = || {
        let mut flight = Flight::at(place([0.0; 2], 90.0, 2.0 * MILE), 90.0);
        flight.press(Button::Navigation);
        flight.run(20.0);
        flight
    };
    let mut off = on();
    off.press(Button::Navigation);
    assert_eq!((off.now.words()[0], off.now.modes.notes), ("ROL", Notes::default()));
    // a holding pattern, or no plan: the unit gives no steering
    let mut gone = on();
    gone.route.silent = true;
    gone.run(1.0);
    assert_eq!((gone.now.words()[0], gone.now.modes.invalid()), ("LNAV", true));
    gone.run(2.0);
    assert_eq!(gone.now.words()[0], "ROL");
    assert!(gone.now.modes.notes.lateral);
}
