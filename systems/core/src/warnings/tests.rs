//! What the crew sees and hears.
use super::*;
use crate::clock::STEP;

/// Parked, or lined up, in cruise: a scene that goes on.
struct Scene {
    inputs: Inputs,
    now: Warnings,
    heard: Vec<Sound>,
}

fn still() -> Inputs {
    let flight = Flight {
        on_ground: true,
        height: Some(0.0),
        altitude: 350.0,
        weight: 13_000.0,
        load: 1.0,
        flaps: [12.0; 2],
        ..Default::default()
    };
    let configuration =
        Configuration { trim: 7.5, condition: [100.0; 2], parked: false, autofeather: true, test: false };
    let gear = gear::Gear { down: true, ..Default::default() };
    let stall =
        stall::Inputs { powered: [true; 2], shakers: [true; 2], button: true, pusher: true, ..Default::default() };
    Inputs { flight, panel: true, tones: true, configuration, gear, stall, ..Default::default() }
}

fn cruise() -> Inputs {
    let mut inputs = still();
    inputs.flight = Flight {
        on_ground: false,
        airspeed: 210.0,
        mach: 0.5,
        altitude: 25_000.0,
        height: Some(20_000.0),
        flaps: [0.0; 2],
        power: [78.0; 2],
        torque: [80.0; 2],
        ..inputs.flight
    };
    inputs.gear.down = false;
    inputs
}

impl Scene {
    fn new(inputs: Inputs) -> Scene {
        Scene { inputs, now: Warnings::default(), heard: Vec::new() }
    }

    /// Goes on for some seconds after a change; gives the sounds that began.
    fn run(&mut self, seconds: f64, change: impl Fn(&mut Inputs)) -> Vec<Sound> {
        change(&mut self.inputs);
        self.heard.clear();
        for _ in 0..(seconds / STEP).round() as usize {
            let before = self.now.player.heard;
            self.now.step(&self.inputs, STEP);
            (self.inputs.pressed, self.inputs.caution) = (false, false);
            self.heard.extend(self.now.player.heard.filter(|_| before != self.now.player.heard));
        }
        self.heard.clone()
    }

    fn word(&mut self, word: Word, lit: bool, seconds: f64) -> Vec<Sound> {
        self.run(seconds, |inputs| inputs.causes[word as usize] = lit)
    }

    fn press(&mut self) -> Vec<Sound> {
        self.run(STEP, |inputs| inputs.pressed = true)
    }
}

#[test]
fn a_healthy_aircraft_is_silent() {
    for inputs in [still(), cruise(), Inputs::default()] {
        let mut scene = Scene::new(inputs);
        assert_eq!(scene.run(60.0, |_| ()), []);
        assert!(!scene.now.master.flashes && !scene.now.gear && scene.now.words == [false; WORDS]);
    }
}

#[test]
fn nothing_flashes_or_sounds_without_power() {
    let mut scene = Scene::new(Inputs { panel: false, tones: false, lamp_test: true, ..still() });
    scene.inputs.causes = [true; WORDS];
    scene.inputs.gear.test = true;
    assert_eq!(scene.run(10.0, |inputs| inputs.caution = true), []);
    assert!(!scene.now.master.flashes);
    // what is there when the power comes is new
    scene.run(0.1, |inputs| (inputs.panel, inputs.tones) = (true, true));
    assert!(scene.now.master.flashes);
}

#[test]
fn a_red_word_chimes_once_and_flashes_until_it_is_answered() {
    let mut scene = Scene::new(cruise());
    assert_eq!(scene.word(Word::OilLeft, true, 30.0), [Sound::Triple]);
    assert!(scene.now.master.flashes);
    assert_eq!(scene.press(), []);
    assert!(!scene.now.master.flashes && scene.now.words[Word::OilLeft as usize], "the word stays");
    assert_eq!(scene.run(10.0, |_| ()), []);
    assert_eq!(scene.word(Word::Cabin, true, 5.0), [Sound::Triple], "a second word is new again");
    assert!(scene.now.master.flashes);
    scene.press();
    scene.word(Word::OilLeft, false, 1.0);
    assert!(!scene.now.master.flashes && !scene.now.words[Word::OilLeft as usize]);
    assert_eq!(scene.word(Word::OilLeft, true, 5.0), [Sound::Triple], "and so is one that comes back");
}

#[test]
fn a_fire_has_the_bell_until_it_is_answered_or_out() {
    for word in [Word::FireLeft, Word::FireRight, Word::FireApu] {
        let mut scene = Scene::new(cruise());
        assert_eq!(scene.word(word, true, 20.0), [Sound::Bell]);
        assert_eq!(scene.now.player.heard, Some(Sound::Bell));
        scene.press();
        assert_eq!((scene.now.player.heard, scene.now.master.flashes), (None, false));
        assert!(scene.now.words[word as usize]);
        let mut scene = Scene::new(cruise());
        scene.word(word, true, 5.0);
        scene.word(word, false, 0.1);
        assert_eq!(scene.now.player.heard, None);
    }
}

/// On the take-off run, with the phase on.
fn rolling() -> Scene {
    let mut scene = Scene::new(still());
    scene.run(5.0, |inputs| {
        (inputs.flight.torque, inputs.flight.power, inputs.flight.airspeed) = ([99.0; 2], [95.0; 2], 80.0);
    });
    assert!(scene.now.phase.takeoff && scene.now.words == [false; WORDS]);
    scene
}

#[test]
fn the_take_off_holds_the_chime_back_and_not_the_word() {
    for word in [Word::Oxygen, Word::Cabin, Word::Doors, Word::OilRight, Word::Battery1] {
        let mut scene = rolling();
        assert_eq!(scene.word(word, true, 5.0), [], "{word:?}");
        assert!(scene.now.words[word as usize] && scene.now.master.flashes);
        // 20 seconds after the wheels have left the ground
        assert_eq!(scene.run(19.0, |inputs| inputs.flight.on_ground = false), []);
        assert_eq!(scene.run(5.0, |_| ()), [Sound::Triple], "{word:?}");
    }
    assert_eq!(rolling().word(Word::FireLeft, true, 2.0), [Sound::Bell]);
    let mut answered = rolling();
    answered.word(Word::Doors, true, 1.0);
    answered.press();
    assert_eq!(answered.run(30.0, |inputs| inputs.flight.on_ground = false), []);
}

#[test]
fn the_take_off_phase_ends_when_it_is_aborted_or_high_enough() {
    let on = |change: fn(&mut Inputs)| {
        let mut scene = rolling();
        scene.run(0.5, change);
        scene.now.phase.takeoff
    };
    assert!(on(|_| ()) && on(|inputs| (inputs.flight.on_ground, inputs.flight.altitude) = (false, 700.0)));
    assert!(!on(|inputs| (inputs.flight.on_ground, inputs.flight.altitude) = (false, 760.0)));
    assert!(!on(|inputs| inputs.flight.torque[1] = 40.0) && !on(|inputs| inputs.flight.airspeed = 65.0));
}

#[test]
fn each_item_of_the_take_off_configuration_alone_has_the_horn_and_its_message() {
    type Change = fn(&mut Inputs);
    let items: [(Change, Wrong); 6] = [
        (|it| it.flight.flaps = [0.0; 2], Wrong { flaps: true, ..Default::default() }),
        (|it| it.flight.flaps = [20.0; 2], Wrong { flaps: true, ..Default::default() }),
        (|it| it.configuration.trim = 11.0, Wrong { trim: true, ..Default::default() }),
        (|it| it.configuration.condition[1] = 76.7, Wrong { propellers: true, ..Default::default() }),
        (|it| it.configuration.parked = true, Wrong { brake: true, ..Default::default() }),
        (|it| it.configuration.autofeather = false, Wrong { feather: true, ..Default::default() }),
    ];
    for (change, wrong) in items {
        let mut scene = Scene::new(still());
        assert_eq!(scene.run(2.0, change), [], "the levers are back: {wrong:?}");
        assert_eq!(scene.run(2.0, |it| it.flight.power = [61.0; 2]), [Sound::Configuration], "{wrong:?}");
        assert_eq!(scene.now.wrong, wrong);
        assert!(scene.now.words[Word::Configuration as usize] && scene.now.master.flashes);
        scene.press();
        assert_eq!(scene.now.player.heard, Some(Sound::Configuration), "only its cause ends it");
        scene.run(0.1, |it| it.flight.power = [20.0, 61.0]);
        assert_eq!((scene.now.player.heard, scene.now.wrong.any()), (None, false));
        // the test button asks without the levers, but not in the air
        assert_eq!(scene.run(1.0, |it| it.configuration.test = true), [Sound::Configuration]);
        scene.run(1.0, |it| it.flight.on_ground = false);
        assert!(!scene.now.wrong.any());
    }
    let mut right = Scene::new(still());
    assert_eq!(right.run(5.0, |it| (it.configuration.test, it.flight.power) = (true, [95.0; 2])), []);
}

#[test]
fn the_gear_horn_needs_low_power_and_low_height_or_speed_and_cannot_be_silenced() {
    let approach = |change: fn(&mut Inputs)| {
        let mut inputs = cruise();
        (inputs.flight.power, inputs.flight.height, inputs.flight.airspeed) = ([12.0; 2], Some(450.0), 190.0);
        change(&mut inputs);
        let mut scene = Scene::new(inputs);
        scene.run(3.0, |_| ());
        scene
    };
    let mut scene = approach(|_| ());
    assert_eq!((scene.now.player.heard, scene.now.gear), (Some(Sound::Gear), true));
    scene.press();
    assert_eq!(scene.now.player.heard, Some(Sound::Gear));
    scene.run(0.1, |it| it.gear.down = true);
    assert_eq!((scene.now.player.heard, scene.now.gear), (None, false));

    assert!(!approach(|it| it.flight.power[1] = 30.0).now.gear, "one engine has power");
    assert!(!approach(|it| it.flight.height = Some(600.0)).now.gear, "190 kt are fast enough");
    assert!(approach(|it| (it.flight.height, it.flight.airspeed) = (Some(3000.0), 150.0)).now.gear);
    assert!(!approach(|it| it.flight.height = None).now.gear);
    assert!(approach(|it| (it.flight.height, it.flight.airspeed) = (None, 150.0)).now.gear, "without radio height");
    // with flaps the wing stalls later, with ice earlier
    let flaps = |it: &mut Inputs| (it.flight.height, it.flight.airspeed, it.flight.flaps) = (None, 135.0, [32.0; 2]);
    let mut scene = approach(flaps);
    assert!(!scene.now.gear);
    scene.run(0.1, |it| it.gear.ice = true);
    assert!(scene.now.gear);
}

#[test]
fn the_gear_s_button_sounds_the_horn_while_it_is_held() {
    let mut scene = Scene::new(still());
    assert_eq!(scene.run(2.0, |it| it.gear.test = true), [Sound::Gear]);
    assert!(scene.now.gear);
    scene.run(0.1, |it| it.gear.test = false);
    assert_eq!((scene.now.player.heard, scene.now.gear), (None, false));
}

#[test]
fn too_fast_is_heard_by_speed_and_by_mach() {
    let heard = |airspeed, mach| {
        let mut scene = Scene::new(cruise());
        scene.run(1.0, |it| (it.flight.airspeed, it.flight.mach) = (airspeed, mach));
        scene.now.player.heard
    };
    assert_eq!((heard(270.0, 0.59), heard(271.0, 0.4)), (None, Some(Sound::Overspeed)));
    assert_eq!(heard(230.0, 0.6), Some(Sound::Overspeed));
    let mut scene = Scene::new(cruise());
    scene.run(1.0, |it| (it.flight.airspeed, it.flight.mach, it.flight.slow) = (230.0, 0.4, true));
    assert_eq!(scene.now.player.heard, Some(Sound::Overspeed), "225 with little fuel that no sensor watches");
}

#[test]
fn the_lamp_test_has_the_triple_chime_and_then_the_bell() {
    let mut scene = Scene::new(still());
    assert_eq!(scene.run(5.0, |it| it.lamp_test = true), [Sound::Triple, Sound::Bell]);
    assert!(!scene.now.master.flashes);
    scene.run(0.1, |it| it.lamp_test = false);
    assert_eq!(scene.now.player.heard, None);
    assert_eq!(scene.run(0.2, |it| it.lamp_test = true), [Sound::Triple]);
    assert_eq!(scene.run(5.0, |it| it.lamp_test = false), [], "a short push has the chime alone");
}

#[test]
fn only_the_most_important_sound_is_heard() {
    let mut scene = Scene::new(cruise());
    scene.inputs.flight.airspeed = 280.0;
    assert_eq!(scene.run(1.0, |it| it.gear.test = true), [Sound::Overspeed]);
    assert_eq!(scene.word(Word::FireLeft, true, 1.0), [Sound::Bell]);
    assert_eq!(scene.run(1.0, |it| it.flight.airspeed = 200.0), []);
    scene.press();
    assert_eq!(scene.now.player.heard, Some(Sound::Gear));
    // a red word waits for its turn, an amber one is stale after some seconds
    scene.run(6.0, |it| (it.caution, it.causes[Word::OilLeft as usize]) = (true, true));
    assert_eq!(scene.run(6.0, |it| it.gear.test = false), [Sound::Triple]);
}

#[test]
fn an_amber_message_has_one_stroke_after_the_three_of_a_red_one() {
    let mut scene = Scene::new(cruise());
    assert_eq!(scene.run(5.0, |it| it.caution = true), [Sound::Single]);
    let both = |it: &mut Inputs| (it.caution, it.causes[Word::Doors as usize]) = (true, true);
    assert_eq!(scene.run(5.0, both), [Sound::Triple, Sound::Single]);
}

#[test]
fn the_stall_buttons_shake_and_push_on_the_ground() {
    let after = |change: fn(&mut Inputs)| {
        let mut scene = Scene::new(still());
        scene.run(1.0, change);
        (scene.now.stall.shakes, scene.now.stall.pushed, scene.now.player.heard)
    };
    let shaker = Some(Sound::Shaker);
    assert_eq!(after(|it| it.stall.test = [true, false]), ([true, false], 0.0, shaker));
    assert_eq!(after(|it| it.stall.test = [true; 2]), ([true; 2], 1.0, shaker));
    let forward = |it: &mut Inputs| (it.stall.test, it.stall.column) = ([true; 2], -50.0);
    assert_eq!(after(forward), ([true; 2], 0.0, shaker), "the columns are pushed already");
    assert_eq!(after(|it| (it.stall.test, it.stall.pusher) = ([true; 2], false)).1, 0.0);
    assert_eq!(
        after(|it| (it.stall.test, it.stall.powered) = ([true; 2], [false, true])),
        ([false, true], 0.0, shaker)
    );
    assert_eq!(after(|it| (it.stall.test, it.flight.on_ground) = ([true; 2], false)), ([false; 2], 0.0, None));
    let mut scene = Scene::new(still());
    scene.run(1.0, |it| it.stall.test = [true; 2]);
    scene.run(1.0, |it| it.stall.test = [true, false]);
    assert_eq!(scene.now.stall.pushed, 0.0, "either button lets it go");
}
