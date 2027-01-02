//! What the computer does when something is gone: itself, a sensor, a beam, the trim. Issue #16, task 8.
use super::*;
use crate::guidance::computer::Computer;
use crate::guidance::watch::Notes;

const NONE: Notes = Notes { heading_hold: false, lateral: false, vertical: false, source: false };

/// Both radios receive a localizer and a glideslope in the middle, 20 miles out at 2,000 ft.
fn tuned(mut scene: Scene) -> Scene {
    let radio = Radio {
        source: Source::Localizer,
        frequency: 110.3,
        received: true,
        course: 350.0,
        glide: Some(0.0),
        distance: Some(20.0),
        ..Default::default()
    };
    (scene.inputs.radios, scene.inputs.altitude) = ([radio; 2], 2000.0);
    scene
}

fn approach() -> Scene {
    let scene = tuned(Scene::on()).press(Button::Approach).run(10.0);
    assert_eq!(scene.now.words(), ["LOC", "GS"]);
    scene
}

fn forget(scene: Scene) -> Scene {
    scene.with(|inputs| inputs.acknowledged = true).with(|inputs| inputs.acknowledged = false)
}

#[test]
fn it_tests_itself_when_power_comes_longer_on_the_ground() {
    for (on_ground, seconds) in [(true, 60.0), (false, 20.0)] {
        let mut scene = Scene::flying(2.0, 0.0).with(|inputs| inputs.on_ground = on_ground).pull("A14");
        assert!(scene.now.computer.failed());
        scene.pulled = Pulled::default();
        let scene = scene.run(seconds - 0.5).press(Button::Autopilot).press(Button::Heading);
        assert!(matches!(scene.now.computer, Computer::Tests(_)) && !scene.now.computer.failed());
        assert_eq!((scene.now.alive, scene.engaged().0, scene.now.words()), (false, Autopilot::Off, ["", ""]));
        assert!(scene.run(1.0).now.alive);
    }
    assert!(!Scene::flying(2.0, 0.0).fail(Fault::Computer1).now.alive, "it lives in the first avionics computer");
}

#[test]
fn hdg_is_given_up_two_seconds_after_the_heading_is_gone() {
    let lost = |scene: Scene| scene.with(|inputs| inputs.sensors.no_attitude[0] = true);
    let scene = lost(Scene::on().press(Button::Heading)).run(1.5);
    assert_eq!((scene.now.words()[0], scene.now.modes.invalid(), scene.now.modes.notes), ("HDG", true, NONE));
    let scene = scene.run(1.0);
    assert_eq!((scene.now.words()[0], scene.now.modes.invalid()), ("ROL", false));
    assert_eq!(scene.now.modes.notes, Notes { lateral: true, ..NONE });
    // the autopilot flies on with the other unit, without bars
    assert_eq!((scene.engaged().0, scene.now.bars(&scene.inputs)), (Autopilot::On, Bars::Hidden));
    assert!(!scene.now.director(&scene.inputs));
    let scene = scene.run(5.0);
    assert_eq!(scene.attitude()[1], 0);
    // the knob of the reversionary panel gives the other unit to this side
    let scene = scene.with(|inputs| inputs.sensors.attitude = [1, 1]).press(Button::Heading).run(5.0);
    assert_eq!((scene.now.words()[0], scene.now.modes.notes), ("HDG", NONE));
    // the other side's unit is no matter for it
    let other = Scene::on().press(Button::Heading).with(|inputs| inputs.sensors.no_attitude[1] = true).run(5.0);
    assert_eq!((other.now.words()[0], other.now.modes.notes), ("HDG", NONE));
}

#[test]
fn a_heading_that_was_held_becomes_level_wings() {
    let scene = Scene::on().run(12.0);
    assert!(matches!(scene.now.modes.lateral.basic, Basic::Heading(_)));
    let scene = scene.with(|inputs| inputs.sensors.no_attitude[0] = true).run(20.0);
    assert_eq!(scene.now.modes.notes, Notes { heading_hold: true, ..NONE });
    assert!(matches!(scene.now.modes.lateral.basic, Basic::Level(_)));
    let scene = forget(scene);
    assert_eq!(scene.now.modes.notes, NONE);
    let scene = scene.with(|inputs| inputs.sensors.no_attitude[0] = false).run(12.0);
    assert!(matches!(scene.now.modes.lateral.basic, Basic::Heading(_)));
}

#[test]
fn without_any_attitude_autopilot_and_yaw_damper_go_off() {
    let scene = Scene::on().with(|inputs| inputs.sensors.no_attitude = [true; 2]);
    assert_eq!(scene.engaged(), (Autopilot::Off, false, Warning::Abnormal));
    assert!(scene.now.engage.dropped);
    assert_eq!(scene.press(Button::Autopilot).engaged().0, Autopilot::Off);
}

#[test]
fn the_modes_in_pitch_need_the_air_data_of_their_side() {
    for button in [Button::Altitude, Button::VerticalSpeed, Button::LevelChange] {
        let scene = Scene::on().press(button).with(|inputs| inputs.sensors.no_air[0] = true);
        assert!(scene.now.modes.invalid(), "{button:?}");
        let scene = scene.run(2.5);
        assert_eq!((scene.now.words()[1], scene.now.modes.notes), ("PIT", Notes { vertical: true, ..NONE }));
        assert_eq!(scene.engaged().0, Autopilot::On);
        // chosen again it is given up again, after the same time
        let scene = scene.press(button).run(1.0);
        assert_eq!((scene.now.words()[1] == "PIT", scene.now.modes.notes), (false, NONE));
        assert_eq!(scene.run(1.5).now.words()[1], "PIT");
    }
    // nothing is armed or captured either, and a go-around only holds its pitch
    let blind = |inputs: &mut Inputs| (inputs.sensors.no_air[0], inputs.climb, inputs.selected) = (true, 2000.0, 100.0);
    assert_eq!(Scene::on().with(blind).run(5.0).now.armed(), "");
    let around = Scene::on().press(Button::GoAround).with(blind).run(5.0);
    assert_eq!((around.now.words()[1], around.now.modes.wanted.pitch), ("GA", 8.0));
}

#[test]
fn a_beam_may_be_gone_for_half_a_minute() {
    let silent = |inputs: &mut Inputs| {
        inputs.radios.iter_mut().for_each(|radio| (radio.received, radio.glide) = (false, None));
    };
    let scene = approach().with(silent).run(28.0);
    assert_eq!((scene.now.words(), scene.now.modes.invalid()), (["LOC", "GS"], true));
    let scene = scene.run(3.0);
    assert_eq!(scene.now.words(), ["ROL", "PIT"]);
    assert_eq!(scene.now.modes.notes, Notes { lateral: true, vertical: true, ..NONE });
    // the glideslope alone leaves the localizer
    let slope = approach().with(|inputs| inputs.radios[0].glide = None).run(31.0);
    assert_eq!(slope.now.words(), ["LOC", "PIT"]);
    assert_eq!(slope.now.modes.notes, Notes { vertical: true, ..NONE });
    // it may come back in time, and an armed mode waits for ever
    let back = approach().with(silent).run(28.0);
    assert_eq!(tuned(back).run(31.0).now.words(), ["LOC", "GS"]);
    let armed = tuned(Scene::on()).with(silent).press(Button::Navigation).run(60.0);
    assert_eq!((armed.now.words()[0], armed.now.armed_roll(), armed.now.modes.invalid()), ("HDG", "LOC", true));
}

#[test]
fn a_source_that_does_not_fit_is_told() {
    let source = Notes { source: true, ..NONE };
    let other = |inputs: &mut Inputs| inputs.radios[0].frequency = 109.5;
    let scene = approach().with(other);
    assert_eq!(scene.now.words(), ["ROL", "PIT"]);
    assert_eq!(scene.now.modes.notes, Notes { lateral: true, vertical: true, ..source });
    let armed = tuned(Scene::on()).press(Button::Navigation).with(other);
    assert_eq!((armed.now.words()[0], armed.now.modes.notes), ("HDG", source));
    let wrong = Scene::on().press(Button::Navigation);
    assert_eq!((wrong.now.words()[0], wrong.now.modes.notes), ("ROL", source));
    assert_eq!(wrong.press(Button::Heading).now.modes.notes, NONE);
}

#[test]
fn what_the_crew_ends_itself_is_no_message() {
    for button in [Button::Heading, Button::Approach, Button::Standby, Button::Couple, Button::GoAround] {
        assert_eq!(approach().press(button).run(1.0).now.modes.notes, NONE, "{button:?}");
    }
    assert_eq!(approach().press(Button::Altitude).run(1.0).now.modes.notes, NONE);
}

#[test]
fn a_yaw_damper_that_drops_out_is_told_until_it_is_on_again() {
    let mut scene = Scene::on().pull("C6");
    assert_eq!((scene.engaged().1, scene.now.engage.dropped), (false, true));
    scene.pulled = Pulled::default();
    assert!(scene.now.engage.dropped);
    assert!(!scene.press(Button::YawDamper).now.engage.dropped);
    assert!(!forget(Scene::on().pull("C6")).now.engage.dropped);
    assert!(!Scene::on().press(Button::YawDamper).now.engage.dropped, "by the crew");
}

#[test]
fn a_steady_pull_is_a_mistrim_toward_the_other_side() {
    let after = |efforts, seconds| Scene::on().with(|inputs| inputs.efforts = efforts).run(seconds).now.surfaces;
    let told = |efforts, seconds| (after(efforts, seconds).roll, after(efforts, seconds).pitch);
    assert_eq!(told([0.5, 0.0], 4.0), (0, 0));
    assert_eq!(told([0.5, 0.0], 6.0), (1, 0), "trim to the right");
    assert_eq!(told([-0.5, 0.5], 6.0), (-1, -1), "held up: it is out of trim nose down");
    assert_eq!(told([0.15, -0.3], 6.0), (0, 0));
    assert_eq!(told([0.25, 0.0], 6.0), (1, 0), "the aileron is told sooner: the servo cannot hold more");
    let by_hand = Scene::flying(2.0, 0.0).with(|inputs| inputs.efforts = [0.5; 2]).run(6.0).now.surfaces;
    assert_eq!((by_hand.roll, by_hand.pitch), (0, 0));
}

#[test]
fn a_trim_that_stands_still_is_told_and_the_computer_begins_again_after_it() {
    let pulled = |inputs: &mut Inputs| inputs.efforts[1] = 0.1;
    let mut trims = Scene::on().with(pulled);
    for _ in 0..20 {
        trims = trims.with(|inputs| inputs.trim += 0.01).run(0.5);
    }
    assert!(!trims.now.surfaces.no_trim);
    let stuck = Scene::on().with(pulled).run(6.0);
    assert!(stuck.now.surfaces.no_trim && stuck.now.alive);
    let scene = stuck.press(Button::Disconnect);
    assert_eq!((scene.now.alive, scene.now.computer.failed(), scene.now.engage.dropped), (false, true, false));
    let scene = scene.run(21.0).press(Button::Autopilot);
    assert_eq!(scene.engaged().0, Autopilot::On);
}

#[test]
fn a_jammed_elevator_loads_its_unit_and_a_jammed_aileron_takes_the_autopilot_off() {
    let scene = Scene::on().with(|inputs| (inputs.jammed[1], inputs.efforts[1]) = (true, 0.1)).run(6.0);
    assert!(!scene.now.surfaces.load && !scene.now.surfaces.no_trim, "nothing pulls yet");
    let mut scene = scene.with(|inputs| inputs.wheel += 8);
    for _ in 0..60 {
        scene = scene.with(|inputs| inputs.pitch = 2.0);
    }
    assert!(scene.now.surfaces.load);
    let off = scene.press(Button::Disconnect).run(1.0);
    assert!(off.now.surfaces.load && off.now.alive);
    assert!(!off.with(|inputs| inputs.jammed[1] = false).now.surfaces.load, "the unit has opened");
    let roll = Scene::on().with(|inputs| inputs.jammed[0] = true);
    assert_eq!(roll.engaged(), (Autopilot::Off, true, Warning::Abnormal));
}

#[test]
fn a_computer_that_tells_nothing_flies_on() {
    let scene = Scene::on().press(Button::Heading).fail(Fault::GuidanceData).run(1.0);
    assert!(scene.now.mute && scene.now.alive);
    assert_eq!((scene.engaged().0, scene.now.words()[0]), (Autopilot::On, "HDG"));
}

#[test]
fn a_dual_approach_takes_both_receivers() {
    let dual = |scene: &Scene| scene.now.modes.dual(&scene.inputs);
    assert!(dual(&approach()));
    let apart = approach().with(|inputs| (inputs.radios[0].deviation, inputs.radios[1].deviation) = (30.0, -10.0));
    assert_eq!(apart.now.modes.flown(&apart.inputs, lateral::Mode::Ils).deviation, 10.0);
    let lost: [fn(&mut Inputs); 5] = [
        |inputs| inputs.radios[1].frequency = 109.5,
        |inputs| inputs.radios[1].received = false,
        |inputs| inputs.radios[1].glide = None,
        |inputs| inputs.radios[1].source = Source::Fms,
        |inputs| inputs.one_generator = true,
    ];
    for change in lost {
        assert!(!dual(&approach().with(change)));
    }
    // the localizer alone is no approach
    assert!(!dual(&tuned(Scene::on()).press(Button::Navigation).run(10.0)));
}
