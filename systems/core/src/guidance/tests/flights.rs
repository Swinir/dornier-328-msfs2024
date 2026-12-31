//! The laws, flown with the made-up aircraft. The bounds are our own targets, from the plan in issue #16.
use super::aircraft::Aircraft;
use super::*;
use crate::guidance::lateral::Mode as Roll;
use crate::guidance::vertical::Mode;

struct Flight {
    now: Guidance,
    inputs: Inputs,
    electrics: Electrics,
    aircraft: Aircraft,
    /// Steps for one picture of the simulator: the sensors tell something new only then.
    burst: u32,
    /// Feet a minute of the gusts.
    gusts: f64,
    clock: u32,
}

/// What a while of flying showed: least and most of altitude, speed and bank.
#[derive(Debug)]
struct Seen {
    altitude: [f64; 2],
    airspeed: [f64; 2],
    bank: [f64; 2],
}

impl Flight {
    /// Level at this weight, height and speed, with the autopilot on and the height selected.
    fn on(mass: f64, altitude: f64, airspeed: f64) -> Self {
        let mut electrics = Electrics::default();
        electrics.volts = electrics.volts.map(|_| 28.0);
        let aircraft = Aircraft::level(mass, altitude, airspeed);
        let inputs = Inputs { selected: altitude, ..Default::default() };
        let mut flight =
            Flight { now: Guidance::default(), inputs, electrics, aircraft, burst: 1, gusts: 0.0, clock: 0 };
        flight.run(1.0);
        flight.press(Button::Autopilot);
        flight
    }

    fn run(&mut self, seconds: f64) -> Seen {
        let nothing = [f64::INFINITY, f64::NEG_INFINITY];
        let mut seen = Seen { altitude: nothing, airspeed: nothing, bank: nothing };
        let pulled = Pulled::default();
        for _ in 0..(seconds / STEP).round() as u32 {
            self.clock += 1;
            if self.clock.is_multiple_of(self.burst) {
                self.aircraft.tell(&mut self.inputs);
                // up and down in 3 and in 11 seconds, and a little noise on the airspeed
                let time = f64::from(self.clock) * STEP;
                self.inputs.climb += self.gusts * ((time * 2.1).sin() + (time * 0.57).sin()) / 2.0;
                self.inputs.true_speed += self.gusts * 0.005 * (time * 3.3).sin();
            }
            let power = Power { electrics: &self.electrics, pulled: &pulled };
            self.now.step(&self.inputs, power, Faults::default(), STEP);
            self.aircraft.step(self.now.orders(&self.inputs), STEP);
            let now = [self.aircraft.altitude, self.aircraft.airspeed(), self.aircraft.bank];
            for (range, value) in [&mut seen.altitude, &mut seen.airspeed, &mut seen.bank].into_iter().zip(now) {
                *range = [range[0].min(value), range[1].max(value)];
            }
        }
        seen
    }

    fn press(&mut self, button: Button) {
        self.inputs.pressed[button as usize] += 1;
        self.run(STEP);
    }

    /// The crew moves the power levers to another power within so many seconds, and flies on for the rest.
    fn power(&mut self, to: f64, within: f64, seconds: f64) -> Seen {
        let more = (to - self.aircraft.power) / within * STEP;
        (0..(within / STEP).round() as u32).for_each(|_| {
            self.aircraft.power += more;
            self.run(STEP);
        });
        self.run(seconds - within)
    }

    fn mode(&self) -> Mode {
        self.now.modes.vertical.mode
    }

    /// Flies until a mode comes, for no longer than this, and says how many seconds it took.
    fn until(&mut self, mode: Mode, most: f64) -> f64 {
        let steps = (most / STEP) as u32;
        let took = (0..steps).find(|_| {
            self.run(STEP);
            self.mode() == mode
        });
        f64::from(took.unwrap_or_else(|| panic!("no {mode:?} within {most} s, but {:?}", self.now.modes.vertical)))
            * STEP
    }
}

/// Light and low and slow, usual, heavy and high; and each with an aircraft that follows quickly or slowly.
fn cases() -> impl Iterator<Item = Flight> {
    let places = [(9_500.0, 2_000.0, 140.0), (12_500.0, 8_000.0, 200.0), (13_900.0, 24_000.0, 200.0)];
    places.into_iter().flat_map(|(mass, altitude, airspeed)| {
        [0.4, 0.7, 1.4].into_iter().map(move |lag| {
            let mut flight = Flight::on(mass, altitude, airspeed);
            flight.aircraft.lag = lag;
            flight
        })
    })
}

#[test]
fn hdg_turns_to_the_bug_by_the_short_way() {
    for (low, most) in [(false, 27.0), (true, 17.0)] {
        for (bug, side) in [(90.0, 1.0), (270.0, -1.0), (170.0, 1.0)] {
            for mut flight in cases() {
                flight.inputs.bugs = [bug, 0.0];
                if low {
                    flight.press(Button::Bank);
                }
                flight.press(Button::Heading);
                let seen = flight.run(20.0);
                let (inner, outer) =
                    if side > 0.0 { (seen.bank[0], seen.bank[1]) } else { (-seen.bank[1], -seen.bank[0]) };
                assert!((most - 0.5..most + 0.5).contains(&outer) && inner > -0.5, "{bug}: {seen:?}");
                // to the bug and not much beyond it
                let mut beyond: f64 = 0.0;
                for _ in 0..260 {
                    flight.run(1.0);
                    beyond = beyond.max(limits::turn(bug, flight.aircraft.heading) * side);
                }
                assert!(beyond < 3.0, "{bug} {low}: {beyond} beyond");
                assert!(limits::turn(bug, flight.aircraft.heading).abs() < 0.5);
            }
        }
    }
}

#[test]
fn the_aircraft_climbs_as_published() {
    // the data sheet's performance.*: kg, ft, kt and ft/min; the weights up there and the speed at sea level as in
    // data/performance-targets.json
    let climbs =
        [(13_990.0, 0.0, 155.0, 2_060.0), (11_500.0, 15_000.0, 200.0, 1_750.0), (11_400.0, 22_000.0, 200.0, 1_550.0)];
    for (mass, altitude, airspeed, published) in climbs {
        let level = Aircraft::level(mass, altitude, airspeed);
        let climb = (1.0 - level.power) * aircraft::POWER / (mass * feel::GRAVITY) / feel::FOOT_MINUTE;
        assert!((climb / published - 1.0).abs() < 0.05, "{climb}, not {published}");
    }
}

#[test]
fn it_knows_the_angle_of_attack_of_another_speed() {
    let sensed = |airspeed: f64| {
        let mut inputs = Inputs::default();
        Aircraft::level(12_500.0, 8_000.0, airspeed).tell(&mut inputs);
        inputs
    };
    let mut feel = feel::Feel::default();
    feel.step(&sensed(200.0), STEP);
    for airspeed in [140.0, 200.0, 250.0] {
        let slower = sensed(airspeed);
        assert!((feel.attack(&slower) - slower.pitch).abs() < 0.1, "{airspeed}: {}", feel.attack(&slower));
    }
}

#[test]
fn each_side_has_its_bug() {
    let mut flight = Flight::on(12_500.0, 8_000.0, 200.0);
    flight.inputs.bugs = [30.0, 330.0];
    flight.press(Button::Couple);
    flight.press(Button::Heading);
    flight.run(60.0);
    assert!(limits::turn(330.0, flight.aircraft.heading).abs() < 0.5);
}

#[test]
fn alt_holds_in_a_turn_and_while_the_speed_changes() {
    for mut flight in cases() {
        let height = flight.aircraft.altitude;
        flight.press(Button::Altitude);
        flight.inputs.bugs = [180.0; 2];
        flight.press(Button::Heading);
        let seen = flight.run(60.0);
        // without the more lift that a turn needs it would lose up to 19 ft
        assert!(height - seen.altitude[0] < 8.0 && seen.altitude[1] - height < 8.0, "{height}: {seen:?}");
        flight.run(200.0);
        flight.aircraft.power *= 0.8;
        let seen = flight.run(60.0);
        assert!(height - seen.altitude[0] < 25.0 && seen.altitude[1] - height < 25.0, "{height}: {seen:?}");
    }
}

#[test]
fn alt_pressed_in_a_climb_comes_back_to_that_altitude() {
    for mut flight in cases() {
        flight.inputs.selected += 9_000.0;
        flight.press(Button::VerticalSpeed);
        flight.inputs.wheel += 15;
        flight.aircraft.power += 0.35;
        flight.run(40.0);
        assert!((flight.aircraft.climb() - 1500.0).abs() < 60.0, "{}", flight.aircraft.climb());
        let height = flight.aircraft.altitude;
        flight.press(Button::Altitude);
        assert_eq!(flight.now.words()[1], "ALT");
        let seen = flight.run(60.0);
        assert!(seen.altitude[1] - height < 250.0, "{height}: {seen:?}");
        let seen = flight.run(20.0);
        assert!((height - 25.0..height + 25.0).contains(&seen.altitude[0]) && seen.altitude[1] < height + 25.0);
    }
}

#[test]
fn vs_goes_to_the_selected_altitude_and_stays_there() {
    for way in [1.0, -1.0] {
        for mut flight in cases() {
            let goal = flight.aircraft.altitude + 1_500.0 * way;
            flight.inputs.selected = goal;
            flight.press(Button::VerticalSpeed);
            assert_eq!((flight.now.words(), flight.now.armed()), (["ROL", "VS"], ""));
            flight.inputs.wheel += 10 * way as i32;
            let level = flight.aircraft.power;
            flight.aircraft.power = (level + 0.2 * way).max(0.02);
            flight.run(15.0);
            assert_eq!(flight.now.armed(), "ASEL");
            flight.until(Mode::Capture, 120.0);
            assert_eq!((flight.now.words()[1], flight.now.armed()), ("ASEL", ""));
            flight.aircraft.power = level;
            // 25 ft before the goal it is over: ALT
            flight.until(Mode::Altitude, 90.0);
            assert!((flight.aircraft.altitude - goal).abs() < 25.0);
            let seen = flight.run(60.0);
            assert!(
                (seen.altitude[0] - goal).abs() < 50.0 && (seen.altitude[1] - goal).abs() < 50.0,
                "{goal}: {seen:?}"
            );
            assert!((flight.aircraft.altitude - goal).abs() < 5.0, "{goal}: {}", flight.aircraft.altitude);
        }
    }
}

#[test]
fn a_fast_climb_begins_to_level_off_early() {
    let height_to_go = |clicks: i32| {
        let mut flight = Flight::on(10_500.0, 5_000.0, 200.0);
        flight.inputs.selected = 12_000.0;
        flight.press(Button::VerticalSpeed);
        flight.inputs.wheel += clicks;
        flight.aircraft.power = 0.95;
        flight.until(Mode::Capture, 400.0);
        let left = 12_000.0 - flight.aircraft.altitude;
        let seen = flight.run(90.0);
        assert!(flight.mode() == Mode::Altitude && seen.altitude[1] < 12_050.0, "{seen:?}");
        left
    };
    // the estimate in issue #16: the climb squared by twice a twentieth of gravity, 194 ft and 437 ft
    let (slow, fast) = (height_to_go(15), height_to_go(22));
    assert!((180.0..280.0).contains(&slow) && (400.0..520.0).contains(&fast), "{slow} {fast}");
}

#[test]
fn flch_climbs_at_its_speed_and_levels_off() {
    for lag in [0.4, 0.7, 1.4] {
        let mut flight = Flight::on(12_500.0, 5_000.0, 180.0);
        flight.aircraft.lag = lag;
        flight.inputs.selected = 10_000.0;
        flight.press(Button::LevelChange);
        // quicker, and it gets about 7 kt too fast for a while: the nose may only rise 0.644 degrees a second
        flight.power(1.0, 12.0, 12.0);
        assert!((flight.aircraft.airspeed() - 180.0).abs() < 5.0, "{}", flight.aircraft.airspeed());
        let seen = flight.run(100.0);
        assert!(seen.airspeed[0] > 175.0 && seen.airspeed[1] < 185.0, "{seen:?}");
        // the same indicated speed is more and more true speed on the way up: that costs no knot
        assert!((flight.aircraft.airspeed() - 180.0).abs() < 0.7, "{}", flight.aircraft.airspeed());
        assert!(flight.aircraft.climb() > 1_000.0 && !flight.now.modes.vertical.mismanaged);
        flight.until(Mode::Altitude, 600.0);
        let seen = flight.run(60.0);
        assert!(seen.altitude[0] > 9_970.0 && seen.altitude[1] < 10_050.0, "{seen:?}");
    }
}

#[test]
fn flch_descends_and_follows_the_speed_knob() {
    let mut flight = Flight::on(12_500.0, 15_000.0, 200.0);
    flight.inputs.selected = 5_000.0;
    flight.press(Button::LevelChange);
    flight.aircraft.power = 0.1;
    let seen = flight.run(100.0);
    assert!(seen.airspeed[0] > 195.0 && seen.airspeed[1] < 205.0 && flight.aircraft.climb() < -500.0, "{seen:?}");
    // the knob holds some old number: its turn counts
    flight.inputs.speed_knob += 30.0;
    let first = flight.run(15.0);
    assert!(first.airspeed[1] < 216.0, "no faster than a knot a second: {first:?}");
    let seen = flight.run(75.0);
    assert!((flight.aircraft.airspeed() - 230.0).abs() < 1.5 && seen.airspeed[1] < 235.0, "{seen:?}");
    assert!((flight.now.modes.vertical.airspeed - 230.0).abs() < 1.0);
}

#[test]
fn flch_speeds_up_by_a_knot_a_second_at_most() {
    let mut inputs = Inputs::default();
    Aircraft::level(12_500.0, 8_000.0, 200.0).tell(&mut inputs);
    let mut feel = feel::Feel::default();
    feel.step(&inputs, STEP);
    let path = |wanted: f64| laws::speed::path(&inputs, &feel, wanted, 1.0);
    // twelve seconds for an error: 12 kt already ask for the most
    assert_eq!((path(300.0), path(100.0)), (path(212.0), path(188.0)));
    assert!(path(212.0) < path(206.0) && path(206.0) < path(200.0) && path(200.0).abs() < 0.01);
}

#[test]
fn flch_never_leaves_the_selected_altitude() {
    let mut flight = Flight::on(12_500.0, 5_000.0, 180.0);
    flight.inputs.selected = 10_000.0;
    flight.press(Button::LevelChange);
    flight.aircraft.power = 1.0;
    flight.run(60.0);
    flight.power(0.0, 3.0, 12.0);
    let (height, speed) = (flight.aircraft.altitude, flight.aircraft.airspeed());
    let seen = flight.run(25.0);
    assert!(seen.altitude[0] > height - 15.0 && flight.aircraft.airspeed() < speed - 20.0, "{height}: {seen:?}");
    assert!(flight.now.modes.vertical.mismanaged && flight.mode() == Mode::LevelChange);
    // power again: it climbs on
    flight.power(1.0, 5.0, 60.0);
    assert!(flight.aircraft.climb() > 300.0 && !flight.now.modes.vertical.mismanaged);

    // nor on the way down, when the power would take it up
    let mut flight = Flight::on(12_500.0, 15_000.0, 200.0);
    flight.inputs.selected = 5_000.0;
    flight.press(Button::LevelChange);
    flight.power(0.1, 5.0, 60.0);
    flight.power(1.0, 5.0, 12.0);
    let (height, speed) = (flight.aircraft.altitude, flight.aircraft.airspeed());
    let seen = flight.run(20.0);
    assert!(seen.altitude[1] < height + 15.0 && flight.aircraft.airspeed() > speed + 10.0, "{height}: {seen:?}");
}

#[test]
fn flch_at_the_selected_altitude_stays_there() {
    let mut flight = Flight::on(12_500.0, 8_000.0, 200.0);
    flight.press(Button::Altitude);
    flight.run(5.0);
    flight.press(Button::LevelChange);
    assert_eq!(flight.mode(), Mode::Capture);
    flight.aircraft.power += 0.2;
    let seen = flight.run(60.0);
    assert!(flight.mode() == Mode::Altitude && seen.altitude[1] < 8_025.0, "{seen:?}");
}

#[test]
fn the_wheel_sets_round_figures() {
    let mut flight = Flight::on(12_500.0, 8_000.0, 200.0);
    flight.inputs.selected = 20_000.0;
    flight.inputs.tcs[0] = true;
    flight.aircraft.path = 3.0;
    flight.aircraft.pitch += 3.0;
    flight.press(Button::VerticalSpeed);
    flight.inputs.tcs[0] = false;
    flight.run(STEP);
    let held = flight.now.modes.vertical.climb;
    assert!(held > 900.0 && held % 100.0 != 0.0, "{held}");
    flight.inputs.wheel += 1;
    flight.run(STEP);
    assert_eq!(flight.now.modes.vertical.climb, (held / 100.0).round() * 100.0 + 100.0);
}

#[test]
fn the_wheel_pulls_gently_in_pitch_hold() {
    // 0.3 times gravity at most, which is slower than 3 degrees a second when it is fast: jet, page 25
    let mut flight = Flight::on(12_500.0, 8_000.0, 240.0);
    flight.inputs.wheel += 16;
    let mut most: f64 = 0.0;
    for _ in 0..60 {
        let last = flight.now.modes.wanted.pitch;
        flight.run(STEP);
        most = most.max((flight.now.modes.wanted.pitch - last) / STEP);
    }
    let load = most.to_radians() * flight.inputs.true_speed * feel::KNOT / feel::GRAVITY;
    assert!((load - 0.3).abs() < 0.01, "{load}");
    assert_eq!((limits::pitch_rate(true, 80.0), limits::pitch_rate(false, 80.0)), (3.0, 0.644));
}

#[test]
fn each_mode_tilts_no_faster_than_it_may() {
    let fastest = |flight: &mut Flight| {
        let mut most = [0.0_f64; 2];
        for _ in 0..200 {
            let last = flight.now.modes.wanted;
            flight.run(STEP);
            let now = flight.now.modes.wanted;
            most = [most[0].max((now.pitch - last.pitch).abs()), most[1].max((now.bank - last.bank).abs())];
        }
        most.map(|most| most / STEP)
    };
    let near = |[pitch, bank]: [f64; 2], wanted: [f64; 2]| {
        assert!((pitch - wanted[0]).abs() < 0.01 && (bank - wanted[1]).abs() < 0.01, "{pitch} {bank}, not {wanted:?}");
    };
    // jet, pages 25 and 43: VS and HDG; HDG with BANK; and BANK counts for HDG alone
    for (low, heading, rates) in [(false, true, [0.644, 4.0]), (true, true, [0.644, 2.0]), (true, false, [0.644, 4.0])]
    {
        let mut flight = Flight::on(12_500.0, 8_000.0, 200.0);
        flight.inputs.bugs = [120.0; 2];
        flight.inputs.selected = 20_000.0;
        if low {
            flight.press(Button::Bank);
        }
        if heading {
            flight.press(Button::Heading);
        } else {
            flight.inputs.tcs[0] = true;
            flight.aircraft.bank = 25.0;
            flight.run(STEP);
            flight.inputs.tcs[0] = false;
            flight.run(STEP);
            flight.press(Button::Standby);
        }
        flight.press(Button::VerticalSpeed);
        flight.inputs.wheel += 25;
        near(fastest(&mut flight), rates);
    }
}

#[test]
fn the_altitude_knob_in_a_capture_arms_it_again() {
    let mut flight = Flight::on(12_500.0, 8_000.0, 200.0);
    flight.inputs.selected = 10_000.0;
    flight.press(Button::VerticalSpeed);
    flight.inputs.wheel += 10;
    flight.aircraft.power += 0.25;
    flight.until(Mode::Capture, 200.0);
    flight.run(3.0);
    flight.inputs.selected = 11_000.0;
    flight.run(STEP);
    assert_eq!((flight.now.words()[1], flight.now.armed()), ("VS", "ASEL"));
    flight.run(15.0);
    assert!((flight.aircraft.climb() - 1_000.0).abs() < 50.0, "{}", flight.aircraft.climb());
    flight.until(Mode::Altitude, 200.0);
    assert!((flight.aircraft.altitude - 11_000.0).abs() < 25.0);
}

#[test]
fn an_altitude_just_passed_is_captured_at_once_and_one_that_was_left_is_not() {
    let climbing = |to: f64| {
        let mut flight = Flight::on(12_500.0, 8_000.0, 200.0);
        flight.inputs.selected = 20_000.0;
        flight.press(Button::VerticalSpeed);
        flight.inputs.wheel += 10;
        flight.aircraft.power += 0.25;
        flight.run(60.0);
        flight.inputs.selected = (flight.aircraft.altitude - to).round();
        flight.run(STEP);
        flight
    };
    assert_eq!(climbing(200.0).mode(), Mode::Capture);
    assert_eq!(climbing(300.0).mode(), Mode::Speed);
    let mut late = climbing(200.0);
    let seen = late.run(60.0);
    assert!(late.mode() == Mode::Altitude && (late.aircraft.altitude - late.inputs.selected).abs() < 5.0, "{seen:?}");

    // from the selected altitude itself the crew may leave: VS and the wheel, without a new selection
    let mut flight = Flight::on(12_500.0, 8_000.0, 200.0);
    flight.press(Button::Altitude);
    flight.run(5.0);
    flight.inputs.wheel += 5;
    flight.aircraft.power += 0.15;
    let seen = flight.run(60.0);
    assert_eq!((flight.mode(), flight.now.armed()), (Mode::Speed, ""));
    assert!(flight.aircraft.altitude > 8_350.0, "{seen:?}");
    // and back to it
    flight.inputs.wheel -= 10;
    flight.run(10.0);
    assert_eq!(flight.now.armed(), "ASEL");
    flight.until(Mode::Altitude, 100.0);

    // VS on that altitude, in air that is not quite still, is not taken for coming back to it
    let mut flight = Flight::on(12_500.0, 8_000.0, 200.0);
    flight.press(Button::Altitude);
    flight.run(5.0);
    flight.gusts = 80.0;
    flight.press(Button::VerticalSpeed);
    flight.run(10.0);
    assert_eq!(flight.mode(), Mode::Speed);
    // but a new turn of the knob to the same altitude means it
    flight.gusts = 0.0;
    flight.inputs.wheel += 5;
    flight.aircraft.power += 0.15;
    flight.run(25.0);
    let above = flight.aircraft.altitude - 8_000.0;
    assert!((60.0..240.0).contains(&above) && flight.mode() == Mode::Speed, "{above}");
    flight.inputs.selected = 9_000.0;
    flight.run(1.0);
    flight.inputs.selected = 8_000.0;
    flight.run(STEP);
    assert_eq!(flight.mode(), Mode::Capture);
}

/// A climb of about 2,000 ft a minute towards 10,000 ft, a second into the capture.
fn capturing() -> Flight {
    let mut flight = Flight::on(12_500.0, 8_000.0, 200.0);
    flight.inputs.selected = 10_000.0;
    flight.press(Button::VerticalSpeed);
    flight.inputs.wheel += 20;
    flight.aircraft.power += 0.45;
    flight.until(Mode::Capture, 200.0);
    flight.run(1.0);
    flight
}

/// A way out of a capture: its name, what the crew does, and the mode that follows.
type Way = (&'static str, fn(&mut Flight), Mode);

#[test]
fn the_crew_can_leave_a_capture_and_the_altitude_is_still_not_passed() {
    let ways: [Way; 4] = [
        ("wheel", |flight| flight.inputs.wheel += 1, Mode::Speed),
        ("VS", |flight| flight.press(Button::VerticalSpeed), Mode::Speed),
        ("STBY", |flight| flight.press(Button::Standby), Mode::Pitch),
        ("CPL", |flight| flight.press(Button::Couple), Mode::Pitch),
    ];
    for (name, leave, mode) in ways {
        let mut flight = capturing();
        leave(&mut flight);
        flight.run(2.0);
        assert_eq!((flight.mode(), flight.now.armed()), (mode, "ASEL"), "{name}");
        // nothing more is touched: nearer to the altitude it is caught again
        flight.until(Mode::Altitude, 200.0);
        let seen = flight.run(60.0);
        assert!(seen.altitude[1] < 10_150.0, "{name}: {seen:?}");
        assert!((flight.aircraft.altitude - 10_000.0).abs() < 25.0, "{name}: {}", flight.aircraft.altitude);
    }
}

#[test]
fn a_slower_climb_chosen_in_a_capture_is_captured_as_usual() {
    let mut flight = capturing();
    flight.inputs.wheel -= 10;
    flight.run(4.0);
    assert_eq!((flight.mode(), flight.now.armed()), (Mode::Speed, "ASEL"));
    flight.until(Mode::Capture, 200.0);
    let to_go = 10_000.0 - flight.aircraft.altitude;
    // about where a climb of 1,000 ft a minute begins to level off, not at half of that
    assert!((90.0..160.0).contains(&to_go), "{to_go}");
}

#[test]
fn the_altitude_knob_turned_with_tcs_held_in_a_capture_is_not_lost() {
    let mut flight = capturing();
    flight.inputs.tcs[0] = true;
    flight.run(1.0);
    flight.inputs.selected = 11_000.0;
    flight.run(1.0);
    flight.inputs.tcs[0] = false;
    flight.run(STEP);
    assert_eq!((flight.mode(), flight.now.armed()), (Mode::Speed, "ASEL"));
    flight.until(Mode::Altitude, 200.0);
    assert!((flight.aircraft.altitude - 11_000.0).abs() < 25.0, "{}", flight.aircraft.altitude);
}

#[test]
fn the_speed_protection_holds_the_speed() {
    let mut flight = Flight::on(12_500.0, 18_000.0, 240.0);
    flight.inputs.selected = 2_000.0;
    flight.press(Button::VerticalSpeed);
    flight.inputs.wheel -= 30;
    let seen = flight.run(150.0);
    assert!(seen.airspeed[1] < 270.0 && flight.aircraft.airspeed() > 260.0, "{seen:?}");
    assert!(flight.now.modes.vertical.limiting && flight.mode() == Mode::Speed);
    // the Mach number's limit counts up high, that of the gear with the gear out
    for (height, speed, gear, most) in [(30_000.0, 190.0, false, 0.59), (10_000.0, 180.0, true, 200.0)] {
        let mut flight = Flight::on(12_500.0, height, speed);
        flight.inputs.gear = gear;
        flight.inputs.selected = 2_000.0;
        flight.press(Button::VerticalSpeed);
        flight.inputs.wheel -= 40;
        flight.run(60.0);
        let reached = if gear { flight.aircraft.airspeed() } else { flight.inputs.mach };
        assert!(flight.now.modes.vertical.limiting && reached < most && reached > 0.95 * most, "{reached} of {most}");
    }
    // far below it a steep descent without power is not disturbed
    let mut flight = Flight::on(12_500.0, 18_000.0, 180.0);
    flight.inputs.selected = 2_000.0;
    flight.press(Button::VerticalSpeed);
    flight.inputs.wheel -= 20;
    flight.aircraft.power = 0.05;
    flight.run(20.0);
    assert!(!flight.now.modes.vertical.limiting && (flight.aircraft.climb() + 2_000.0).abs() < 60.0);
}

#[test]
fn tcs_sets_what_the_mode_holds() {
    let steered = |button: Button, climb: f64| {
        let mut flight = Flight::on(12_500.0, 8_000.0, 200.0);
        flight.inputs.selected = 20_000.0;
        flight.press(button);
        flight.inputs.tcs[0] = true;
        let speed = flight.aircraft.speed;
        flight.aircraft.path = (climb * 0.3048 / 60.0 / speed).asin().to_degrees();
        flight.aircraft.pitch += flight.aircraft.path;
        flight.aircraft.altitude += 700.0;
        flight.run(1.0);
        flight.inputs.tcs[0] = false;
        flight.run(STEP);
        flight
    };
    let held = steered(Button::VerticalSpeed, 800.0).now.modes.vertical.climb;
    assert!((held - 800.0).abs() < 100.0, "{held}");
    let mut flight = steered(Button::Altitude, 0.0);
    flight.run(30.0);
    assert!(flight.mode() == Mode::Altitude && (flight.aircraft.altitude - 8_700.0).abs() < 40.0);
    assert!((steered(Button::LevelChange, 0.0).now.modes.vertical.airspeed - 200.0).abs() < 5.0);
}

#[test]
fn it_holds_what_it_should_for_a_long_time() {
    for mut flight in cases() {
        let height = flight.aircraft.altitude;
        flight.press(Button::Altitude);
        flight.press(Button::Heading);
        flight.run(300.0);
        let seen = flight.run(300.0);
        assert!(seen.altitude[1] - seen.altitude[0] < 2.0 && (seen.altitude[0] - height).abs() < 5.0, "{seen:?}");
        assert!(seen.bank[1] - seen.bank[0] < 0.2, "{seen:?}");
        assert_eq!((flight.now.modes.lateral.mode, flight.mode()), (Roll::Heading, Mode::Altitude));
    }
}

#[test]
fn rough_air_and_few_pictures_do_not_make_it_swing() {
    for mut flight in cases() {
        (flight.burst, flight.gusts) = (3, 400.0);
        let height = flight.aircraft.altitude;
        flight.press(Button::Altitude);
        flight.run(100.0);
        let calm = flight.run(100.0);
        let later = flight.run(100.0);
        for seen in [calm, later] {
            assert!((seen.altitude[0] - height).abs() < 40.0 && (seen.altitude[1] - height).abs() < 40.0, "{seen:?}");
        }
        let (speed, power) = (flight.aircraft.airspeed(), flight.aircraft.power);
        flight.inputs.selected = height + 4_000.0;
        flight.run(STEP);
        flight.press(Button::LevelChange);
        flight.power((power + 0.3).min(1.0), 12.0, 40.0);
        let seen = flight.run(60.0);
        assert!(seen.airspeed[0] > speed - 6.0 && seen.airspeed[1] < speed + 6.0, "{speed}: {seen:?}");
    }
}
