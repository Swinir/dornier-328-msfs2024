//! Take-off and go-around: what begins and ends them, and a flight with each.
use super::aircraft::Aircraft;
use super::*;

/// On the runway, with the take-off chosen in the menu.
fn runway() -> Scene {
    Scene::flying(0.0, 0.0).with(|inputs| (inputs.on_ground, inputs.airspeed, inputs.true_speed) = (true, 0.0, 0.0))
}

fn chosen() -> Scene {
    runway().with(|inputs| inputs.takeoff = true)
}

#[test]
fn choosing_the_take_off_shows_wings_level_and_eight_degrees_at_once() {
    assert_eq!(runway().now.words(), ["", ""]);
    let scene = chosen();
    assert_eq!((scene.now.words(), scene.now.bars(&scene.inputs)), (["ROL", "T/O"], Bars::Both));
    assert_eq!(scene.now.modes.wanted, Attitude { pitch: 8.0, bank: 0.0 });
    assert!(!scene.now.modes.standby());
    // it drops what was chosen before, and HDG can be flown with it
    let scene = runway().press(Button::Heading).with(|inputs| inputs.takeoff = true);
    assert_eq!(scene.now.words(), ["ROL", "T/O"]);
    assert_eq!(scene.press(Button::Heading).now.words(), ["HDG", "T/O"]);
}

#[test]
fn what_ends_the_take_off() {
    for button in [Button::Standby, Button::LevelChange, Button::VerticalSpeed, Button::Altitude, Button::Couple] {
        assert_ne!(chosen().press(button).run(1.0).now.words()[1], "T/O", "{button:?}");
    }
    // the menu on the ground, but not in the air, where the crew goes on to the climb
    assert_eq!(chosen().with(|inputs| inputs.takeoff = false).now.words(), ["", ""]);
    let climbing = chosen().with(|inputs| inputs.on_ground = false).with(|inputs| inputs.takeoff = false);
    assert_eq!(climbing.now.words(), ["ROL", "T/O"]);
    // in the air it does not come
    assert_eq!(Scene::flying(5.0, 0.0).with(|inputs| inputs.takeoff = true).now.words(), ["", ""]);
    // the computer finds it again after it was without power
    let mut scene = chosen().pull("A14");
    assert_eq!(scene.now.words(), ["", ""]);
    scene.pulled = Pulled::default();
    assert_eq!(scene.run(61.0).now.words()[1], "T/O", "after its test");
}

#[test]
fn go_around_takes_everything_off_and_levels_the_wings() {
    let scene = Scene::on().press(Button::Heading).press(Button::Altitude).press(Button::GoAround);
    assert_eq!(scene.engaged(), (Autopilot::Off, false, Warning::Normal));
    assert_eq!((scene.now.words(), scene.now.bars(&scene.inputs)), (["ROL", "GA"], Bars::Both));
    assert_eq!(scene.now.modes.wanted, Attitude { pitch: 8.0, bank: 0.0 });
    // level wings also after a while, whatever the heading does
    let turned = scene.run(15.0).with(|inputs| inputs.heading += 20.0).run(5.0);
    assert_eq!(turned.now.modes.wanted.bank, 0.0);
    assert_eq!(turned.press(Button::Heading).now.words(), ["HDG", "GA"]);
}

#[test]
fn what_ends_the_go_around() {
    let around = || Scene::on().press(Button::GoAround);
    for button in [Button::Standby, Button::LevelChange, Button::VerticalSpeed, Button::Altitude] {
        assert_ne!(around().press(button).run(1.0).now.words()[1], "GA", "{button:?}");
    }
    let held = around().with(|inputs| inputs.tcs[0] = true);
    assert_eq!(held.with(|inputs| inputs.tcs[0] = false).now.words(), ["", ""]);
    // on the runway the button does not turn a take-off into one
    assert_eq!(chosen().press(Button::GoAround).now.words()[1], "T/O");
}

/// The bars stand at 8 degrees while the aircraft is somewhere else: the servos must not jump there.
#[test]
fn an_autopilot_that_comes_on_in_it_begins_where_the_aircraft_is() {
    let mut scene = Scene::on().press(Button::GoAround).with(|inputs| (inputs.pitch, inputs.bank) = (-2.0, 10.0));
    scene.inputs.pressed[Button::Autopilot as usize] += 1;
    scene.step();
    let order = scene.now.orders(&scene.inputs).unwrap();
    assert!((order.pitch + 2.0).abs() < 0.2 && (order.bank - 10.0).abs() < 0.4, "{order:?}");
    assert_eq!(scene.run(30.0).attitude(), [8, 0]);
}

/// No altitude under the aircraft is captured on the way up, not even one that it has just come down to.
#[test]
fn a_selected_altitude_below_is_left_alone_and_one_above_is_captured() {
    let words = |selected: f64, climb: f64| {
        let scene = Scene::on().with(|inputs| (inputs.altitude, inputs.selected) = (800.0, selected));
        let scene = scene.with(|inputs| inputs.climb = -700.0).press(Button::GoAround);
        let scene = scene.with(|inputs| inputs.climb = climb).run(1.0);
        (scene.now.words()[1], scene.now.armed())
    };
    assert_eq!(words(700.0, -700.0), ("GA", ""));
    assert_eq!(words(700.0, 500.0), ("GA", ""));
    assert_eq!(words(3000.0, 1500.0), ("GA", "ASEL"));
    assert_eq!(words(900.0, 1500.0).0, "ASEL");
}

/// A missed approach with the autopilot put on again, and FLCH at the height where the crew speeds up.
#[test]
fn a_missed_approach_climbs_and_levels_off() {
    let (mut now, mut inputs, mut electrics) = (Guidance::default(), Inputs::default(), Electrics::default());
    electrics.volts = electrics.volts.map(|_| 28.0);
    let (pulled, mut aircraft) = (Pulled::default(), Aircraft::level(12_000.0, 1500.0, 120.0));
    (inputs.selected, aircraft.path, aircraft.pitch) = (4000.0, -3.0, aircraft.pitch - 3.0);
    let mut fly = |presses: &[Button], power: f64, seconds: f64| {
        presses.iter().for_each(|&button| inputs.pressed[button as usize] += 1);
        aircraft.power = power;
        for _ in 0..(seconds / STEP).round() as u32 {
            aircraft.tell(&mut inputs);
            let order = now.orders(&inputs).unwrap_or(now.modes.wanted); // a pilot follows the bars
            aircraft.step(Some(order), STEP);
            now.step(&inputs, Power { electrics: &electrics, pulled: &pulled }, Faults::default(), STEP);
        }
        (now.words()[1], aircraft.altitude, aircraft.climb(), aircraft.airspeed())
    };
    fly(&[], 0.3, 1.0);
    let (word, _, climb, airspeed) = fly(&[Button::GoAround], 0.9, 20.0);
    assert!(word == "GA" && climb > 500.0 && airspeed > 105.0, "{word} {climb} {airspeed}");
    fly(&[Button::Autopilot], 0.9, 5.0);
    fly(&[Button::LevelChange], 0.9, 5.0);
    let (word, altitude, climb, _) = {
        fly(&[], 0.9, 60.0);
        fly(&[], 0.35, 180.0) // the crew takes the power back for level flight
    };
    assert!(word == "ALT" && (altitude - 4000.0).abs() < 30.0 && climb.abs() < 100.0, "{word} {altitude} {climb}");
}
