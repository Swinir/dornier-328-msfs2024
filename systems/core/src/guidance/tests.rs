//! Scenes from the tables of issue #16: what the crew presses or what breaks, and what the autopilot then does.
use super::lateral::{Basic, Lateral};
use super::*;
use crate::clock::STEP;
use crate::electrics::Electrics;
use crate::electrics::breakers::Pulled;

#[path = "tests/aircraft.rs"]
mod aircraft;
#[path = "tests/beacons.rs"]
mod beacons;
#[path = "tests/flights.rs"]
mod flights;
#[path = "tests/launches.rs"]
mod launches;
#[path = "tests/losses.rs"]
mod losses;
#[path = "tests/radio.rs"]
mod radio;
#[path = "tests/route.rs"]
mod route;
#[path = "tests/vnav.rs"]
mod vnav;

/// An aircraft that takes the attitude it is told, as fast as `FOLLOWS` degrees a second, and turns with its bank.
struct Scene {
    now: Guidance,
    inputs: Inputs,
    electrics: Electrics,
    pulled: Pulled,
    faults: Faults,
}

const FOLLOWS: f64 = 10.0;

impl Scene {
    /// In flight at this pitch and bank, flown by hand.
    fn flying(pitch: f64, bank: f64) -> Self {
        let mut electrics = Electrics::default();
        electrics.volts = electrics.volts.map(|_| 28.0);
        let inputs = Inputs {
            pitch,
            bank,
            heading: 350.0,
            true_speed: 200.0,
            airspeed: 180.0,
            selected: 9e3,
            ..Default::default()
        };
        let scene =
            Scene { now: Guidance::default(), inputs, electrics, pulled: Pulled::default(), faults: Faults::default() };
        scene.run(1.0)
    }

    /// The same, level, with the autopilot on.
    fn on() -> Self {
        Scene::flying(2.0, 0.0).press(Button::Autopilot)
    }

    fn step(&mut self) {
        let power = Power { electrics: &self.electrics, pulled: &self.pulled };
        self.now.step(&self.inputs, power, self.faults, STEP);
        if let Some(order) = self.now.orders(&self.inputs) {
            self.inputs.pitch = limits::toward(self.inputs.pitch, order.pitch, FOLLOWS * STEP);
            self.inputs.bank = limits::toward(self.inputs.bank, order.bank, FOLLOWS * STEP);
        }
        // at 200 kt: degrees a second = g tan(bank) / speed
        let turns = (9.81 * self.inputs.bank.to_radians().tan() / 102.9).to_degrees();
        self.inputs.heading = (self.inputs.heading + turns * STEP).rem_euclid(360.0);
    }

    fn run(mut self, seconds: f64) -> Self {
        (0..(seconds / STEP).round() as u32).for_each(|_| self.step());
        self
    }

    fn press(mut self, button: Button) -> Self {
        self.inputs.pressed[button as usize] += 1;
        self.run(STEP)
    }

    fn with(mut self, change: impl FnOnce(&mut Inputs)) -> Self {
        change(&mut self.inputs);
        self.run(STEP)
    }

    /// A pilot holds TCS and flies to this pitch and bank, then lets go of it.
    fn steer(self, pitch: f64, bank: f64) -> Self {
        let scene = self.with(|inputs| (inputs.tcs[1], inputs.pitch, inputs.bank) = (true, pitch, bank)).run(1.0);
        scene.with(|inputs| inputs.tcs[1] = false)
    }

    fn pull(mut self, place: &'static str) -> Self {
        self.pulled.pull(place);
        self.run(STEP)
    }

    fn fail(mut self, fault: Fault) -> Self {
        self.faults.set(fault, true);
        self.run(STEP)
    }

    /// Autopilot, yaw damper, and how the first went off.
    fn engaged(&self) -> (Autopilot, bool, Warning) {
        (self.now.autopilot(&self.inputs), self.now.engage.yaw_damper, self.now.engage.warning)
    }

    fn attitude(&self) -> [i32; 2] {
        [self.inputs.pitch, self.inputs.bank].map(|degrees| degrees.round() as i32)
    }
}

#[test]
fn a_small_bank_is_levelled_and_after_ten_seconds_the_heading_is_held() {
    let scene = Scene::flying(3.0, 4.0).press(Button::Autopilot);
    assert_eq!(scene.now.words(), ["ROL", "PIT"]);
    let scene = scene.run(5.0);
    assert_eq!(scene.attitude(), [3, 0]);
    assert!(matches!(scene.now.modes.lateral.basic, Basic::Level(_)));
    let mut scene = scene.run(6.0);
    let Basic::Heading(held) = scene.now.modes.lateral.basic else { panic!("no heading is held") };
    // a gust turns the aircraft across north: it goes back the short way
    scene.inputs.heading = (held + 15.0).rem_euclid(360.0);
    let scene = scene.run(1.0);
    assert!(scene.inputs.bank < -2.0, "{}", scene.inputs.bank);
    let scene = scene.run(90.0);
    assert!(limits::turn(scene.inputs.heading, held).abs() < 0.5, "{} {held}", scene.inputs.heading);
}

#[test]
fn a_bank_stays_only_if_tcs_has_set_it() {
    assert_eq!(Scene::flying(2.0, 20.0).press(Button::Autopilot).run(20.0).attitude(), [2, 0]);
    assert_eq!(Scene::on().steer(5.0, 20.0).run(60.0).attitude(), [5, 20]);
    assert_eq!(Scene::on().steer(5.0, -20.0).run(60.0).attitude(), [5, -20]);
    assert_eq!(Scene::on().steer(5.0, 5.0).run(60.0).attitude(), [5, 0]);
    // too steep a bank goes back faster than HDG rolls
    let steep = Scene::on().steer(5.0, 50.0).run(2.5);
    assert_eq!(steep.attitude(), [5, 35]);
    assert_eq!(steep.run(60.0).attitude(), [5, 35]);
}

#[test]
fn the_heading_is_held_only_once_the_wings_are_level() {
    let flown = |bank: f64, seconds: f64| {
        let (mut roll, inputs) = (Lateral::default(), Inputs { bank, heading: 90.0, ..Default::default() });
        (0..(seconds / STEP).round() as u32).for_each(|_| _ = roll.step(&inputs, 0.0, false, STEP));
        roll.basic
    };
    assert!(matches!(flown(3.5, 60.0), Basic::Level(_)));
    assert!(matches!(flown(2.5, 9.5), Basic::Level(_)));
    assert_eq!(flown(-2.5, 10.5), Basic::Heading(90.0));
}

#[test]
fn the_servos_let_go_while_tcs_is_held() {
    let scene = Scene::on().with(|inputs| inputs.tcs[0] = true);
    assert_eq!(scene.engaged(), (Autopilot::Steered, true, Warning::None));
    assert_eq!(scene.now.orders(&scene.inputs), None);
    let scene = scene.with(|inputs| inputs.pitch = -4.0).with(|inputs| inputs.tcs[0] = false);
    assert_eq!(scene.engaged().0, Autopilot::On);
    assert_eq!(scene.now.orders(&scene.inputs).map(|order| order.pitch), Some(-4.0));
}

#[test]
fn the_pitch_has_its_limits() {
    assert_eq!(Scene::flying(28.0, 0.0).press(Button::Autopilot).run(10.0).attitude(), [20, 0]);
    let steep = Scene::on().steer(28.0, 0.0).run(10.0);
    assert_eq!(steep.attitude(), [28, 0]);
    let steep = steep.with(|inputs| inputs.wheel += 9).run(10.0);
    assert_eq!(steep.attitude(), [28, 0]);
    assert_eq!(steep.press(Button::Standby).run(10.0).attitude(), [20, 0]);
    assert_eq!(Scene::on().steer(-40.0, 0.0).run(10.0).attitude(), [-30, 0]);
}

#[test]
fn the_wheel_moves_the_held_pitch() {
    let scene = Scene::on().with(|inputs| inputs.wheel += 6).run(5.0);
    assert_eq!(scene.attitude(), [5, 0]);
    let scene = scene.with(|inputs| inputs.wheel -= 12).run(5.0);
    assert_eq!(scene.attitude(), [-1, 0]);
    assert_eq!(scene.with(|inputs| inputs.wheel += 500).run(20.0).attitude(), [20, 0]);
}

#[test]
fn it_never_moves_faster_than_allowed() {
    let mut scene = Scene::on().steer(15.0, 30.0).press(Button::Standby);
    scene.inputs.wheel -= 60;
    let mut last = scene.now.modes.wanted;
    // 30 degrees with 0.3 times gravity take 18 seconds at 200 kt
    for _ in 0..400 {
        scene.step();
        let now = scene.now.modes.wanted;
        assert!(
            (now.bank - last.bank).abs() <= 4.0 * STEP + 1e-9 && (now.pitch - last.pitch).abs() <= 3.0 * STEP + 1e-9
        );
        last = now;
    }
    assert_eq!(scene.attitude(), [-15, 0]);
}

#[test]
fn nothing_jumps_when_the_autopilot_comes_on() {
    for (pitch, bank) in [(8.0, 25.0), (-6.0, -12.0), (0.0, 50.0)] {
        let mut scene = Scene::flying(pitch, bank);
        scene.inputs.pressed[Button::Autopilot as usize] += 1;
        scene.step();
        let order = scene.now.modes.wanted;
        assert!((order.pitch - pitch).abs() < 0.2 && (order.bank - bank).abs() < 0.4, "{order:?}");
    }
}

#[test]
fn the_buttons_of_autopilot_and_yaw_damper() {
    let scene = Scene::flying(2.0, 0.0).press(Button::Autopilot);
    assert_eq!(scene.engaged(), (Autopilot::On, true, Warning::None));
    let scene = scene.press(Button::Autopilot);
    assert_eq!(scene.engaged(), (Autopilot::Off, true, Warning::Normal));
    let scene = scene.press(Button::Autopilot).press(Button::YawDamper);
    assert_eq!(scene.engaged(), (Autopilot::Off, false, Warning::Normal));
    let scene = scene.press(Button::YawDamper).run(3.0);
    assert_eq!(scene.engaged(), (Autopilot::Off, true, Warning::None));
}

#[test]
fn on_the_ground_only_the_yaw_damper_comes_on() {
    let scene = Scene::flying(0.0, 0.0).with(|inputs| inputs.on_ground = true).press(Button::Autopilot);
    assert_eq!(scene.engaged(), (Autopilot::Off, false, Warning::None));
    assert_eq!(scene.press(Button::YawDamper).engaged(), (Autopilot::Off, true, Warning::None));
}

#[test]
fn standby_and_couple_drop_every_mode_and_keep_the_autopilot() {
    for button in [Button::Standby, Button::Couple] {
        let scene = Scene::on().press(Button::Heading).press(Button::Altitude);
        assert_eq!((scene.now.words(), scene.now.modes.standby()), (["HDG", "ALT"], false));
        let scene = scene.press(button);
        assert_eq!((scene.now.words(), scene.now.modes.standby()), (["ROL", "PIT"], true));
        assert_eq!(scene.engaged(), (Autopilot::On, true, Warning::None));
        assert_eq!(scene.now.modes.right, button == Button::Couple);
    }
}

#[test]
fn a_mode_s_button_takes_it_off_and_another_one_replaces_it() {
    let scene = Scene::on().press(Button::Heading).press(Button::VerticalSpeed);
    assert_eq!(scene.now.words(), ["HDG", "VS"]);
    let scene = scene.press(Button::LevelChange).press(Button::Heading);
    assert_eq!(scene.now.words(), ["ROL", "FLCH"]);
    // the wheel does nothing to FLCH, but takes ALT to VS
    let scene = scene.with(|inputs| inputs.wheel += 1);
    assert_eq!(scene.now.words(), ["ROL", "FLCH"]);
    let scene = scene.press(Button::Altitude).with(|inputs| inputs.wheel += 1);
    assert_eq!(scene.now.words(), ["ROL", "VS"]);
}

#[test]
fn the_bars_show_what_is_chosen() {
    let bars = |buttons: &[Button]| {
        let scene = buttons.iter().fold(Scene::flying(2.0, 0.0), |scene, &button| scene.press(button));
        scene.now.bars(&scene.inputs)
    };
    assert_eq!(bars(&[]), Bars::Hidden);
    assert_eq!(bars(&[Button::Autopilot]), Bars::Hidden);
    assert_eq!(bars(&[Button::Heading]), Bars::Both);
    assert_eq!(bars(&[Button::Altitude]), Bars::Pitch);
    assert_eq!(bars(&[Button::Altitude, Button::Heading]), Bars::Both);
    // no word on the PFD until something is used
    assert_eq!(Scene::flying(2.0, 0.0).now.words(), ["", ""]);
    assert_eq!(Scene::flying(2.0, 0.0).press(Button::Heading).now.words(), ["HDG", "PIT"]);
}

#[test]
fn a_breaker_takes_off_what_hangs_on_it() {
    let scene = || Scene::on().press(Button::Heading);
    let after = |scene: Scene| (scene.engaged(), scene.now.bars(&scene.inputs));
    // the autopilot's servos: yaw damper and flight director stay
    assert_eq!(after(scene().pull("C5")), ((Autopilot::Off, true, Warning::Abnormal), Bars::Both));
    // the yaw damper's: the autopilot does not fly without it
    assert_eq!(after(scene().pull("C6")), ((Autopilot::Off, false, Warning::Abnormal), Bars::Both));
    // the computer: everything
    assert_eq!(after(scene().pull("A14")), ((Autopilot::Off, false, Warning::Abnormal), Bars::Hidden));
    // the panel: it flies on, but hears no button
    let dead = scene().pull("A16").press(Button::Standby).press(Button::Autopilot).with(|inputs| inputs.wheel += 9);
    assert_eq!(after(dead), ((Autopilot::On, true, Warning::None), Bars::Both));
    // but for the one on the wheels
    let off = scene().pull("A16").press(Button::Disconnect);
    assert_eq!(after(off), ((Autopilot::Off, true, Warning::Normal), Bars::Both));
}

#[test]
fn a_failure_does_what_the_breaker_does() {
    let after = |fault| Scene::on().press(Button::Heading).fail(fault).press(Button::Autopilot);
    for fault in [Fault::ServoAileron, Fault::ServoElevator] {
        assert_eq!(after(fault).engaged(), (Autopilot::Off, true, Warning::Abnormal), "{fault:?}");
    }
    assert_eq!(after(Fault::ServoRudder).engaged(), (Autopilot::Off, false, Warning::Abnormal));
    let computer = after(Fault::Guidance);
    assert_eq!((computer.engaged(), computer.now.words()), ((Autopilot::Off, false, Warning::Abnormal), ["", ""]));
}

#[test]
fn an_abnormal_disconnect_warns_until_the_button_on_the_wheel_is_pressed() {
    for place in ["C5", "A14"] {
        let scene = Scene::on().pull(place).run(60.0);
        assert_eq!(scene.engaged().2, Warning::Abnormal);
        assert_eq!(scene.press(Button::Disconnect).engaged().2, Warning::None);
    }
    let scene = Scene::on().press(Button::Disconnect);
    assert_eq!(scene.engaged(), (Autopilot::Off, true, Warning::Normal));
    let scene = scene.run(1.5);
    assert_eq!(scene.engaged().2, Warning::Normal);
    assert_eq!(scene.run(1.0).engaged().2, Warning::None);
}

#[test]
fn without_power_the_computer_forgets() {
    let mut scene = Scene::on().press(Button::Bank).press(Button::Couple).press(Button::Heading);
    assert!(scene.now.modes.low_bank && scene.now.modes.right);
    scene = scene.pull("A14").press(Button::Altitude).run(1.0);
    scene.pulled = Pulled::default();
    let scene = scene.run(21.0);
    assert!(scene.now.alive && scene.now.modes.standby() && !scene.now.modes.low_bank && !scene.now.modes.right);
    assert_eq!(scene.engaged().0, Autopilot::Off);
}

#[test]
fn presses_count_once_each_and_old_ones_not_at_all() {
    // a flight begins with counts that are left from before
    let mut scene = Scene::flying(2.0, 0.0);
    scene.now = Guidance::default();
    scene.inputs.pressed[Button::Autopilot as usize] = 7;
    scene.inputs.pressed[Button::Heading as usize] = 7;
    scene.inputs.wheel = -40;
    let scene = scene.run(2.0);
    assert_eq!((scene.engaged().0, scene.now.words()), (Autopilot::Off, ["", ""]));
    // two presses while a picture hangs, then counts that start again
    let scene = scene.with(|inputs| inputs.pressed[Button::Heading as usize] += 2);
    assert_eq!(scene.now.words(), ["", ""]);
    let scene = scene.with(|inputs| inputs.pressed = [0; Button::ALL.len()]);
    assert_eq!((scene.engaged().0, scene.now.words()), (Autopilot::Off, ["", ""]));
    assert_eq!(scene.press(Button::Heading).now.words(), ["HDG", "PIT"]);
}

#[test]
fn every_mode_has_its_number_and_every_button_its_place() {
    for mode in [lateral::Mode::Basic, lateral::Mode::Heading] {
        assert!(words::number(&words::LATERAL, mode.word()).is_some());
    }
    for mode in [
        vertical::Mode::Pitch,
        vertical::Mode::Speed,
        vertical::Mode::LevelChange,
        vertical::Mode::Capture,
        vertical::Mode::Altitude,
        vertical::Mode::TakeOff,
        vertical::Mode::GoAround,
        vertical::Mode::Path,
    ] {
        assert!(words::number(&words::VERTICAL, mode.word()).is_some());
    }
    for (place, button) in Button::ALL.into_iter().enumerate() {
        assert_eq!(button as usize, place);
        assert_eq!(Button::ALL.iter().filter(|other| other.name() == button.name()).count(), 1);
    }
}

#[test]
fn the_short_way_round() {
    let turns = [(350.0, 10.0), (10.0, 350.0), (90.0, 90.0), (0.0, 179.0)].map(|(from, to)| limits::turn(from, to));
    assert_eq!(turns, [20.0, -20.0, 0.0, 179.0]);
}

/// PDF page 158 lists what takes it off beside its own buttons; page 171 has the go-around take the yaw damper too.
#[test]
fn go_around_a_trim_switch_and_the_stick_shaker_take_it_off() {
    let off = |damper, warning| (Autopilot::Off, damper, warning);
    assert_eq!(Scene::on().press(Button::GoAround).engaged(), off(false, Warning::Normal));
    let trims = Scene::on().with(|inputs| inputs.trimmed = true);
    assert_eq!(trims.engaged(), off(true, Warning::Normal));
    let shakes = Scene::on().with(|inputs| inputs.shaker = true);
    assert_eq!(shakes.engaged(), off(true, Warning::Abnormal));
    // not before the shaker has stopped; then the press counts
    let shakes = shakes.press(Button::Autopilot);
    assert_eq!(shakes.engaged(), off(true, Warning::Abnormal));
    let calm = shakes.with(|inputs| inputs.shaker = false).press(Button::Autopilot);
    assert_eq!(calm.engaged(), (Autopilot::On, true, Warning::None));
}

/// Quick reference handbook, PDF page 153: 225 kt and Mach 0.49 while the fuel system asks for less.
#[test]
fn the_guidance_holds_to_the_lower_speeds_that_the_fuel_system_asks_for() {
    let fastest = crate::guidance::limits::fastest;
    assert_eq!(fastest(230.0, 0.4, false, false), 270.0);
    assert_eq!(fastest(230.0, 0.4, false, true), 225.0);
    assert!((fastest(220.0, 0.55, false, true) - 196.0).abs() < 0.1);
    assert_eq!(fastest(180.0, 0.3, true, true), 200.0);
}
