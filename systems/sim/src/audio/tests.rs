use crate::tests::Scene;

fn start() -> Scene {
    Scene::cruise()
        .give(&[
            ("PILOT TRANSMITTER TYPE", 0.0),
            ("COPILOT TRANSMITTER TYPE", 0.0),
            ("CAMERA VIEW TYPE AND INDEX:0", 1.0),
            ("CAMERA VIEW TYPE AND INDEX:1", 2.0),
            ("MARKER BEACON STATE", 0.0),
        ])
        .start()
        .run(1.5)
}
/// The last value that an event was sent with.
fn told(scene: &Scene, event: &str) -> Option<i32> {
    scene.sim.events.iter().rev().find(|(name, _)| name == event).map(|(_, values)| values[0])
}
fn tap(scene: Scene, name: &str) -> Scene {
    scene.set(&[(name, 1.0)]).run(0.1).set(&[(name, 0.0)]).run(0.1)
}

#[test]
fn the_knobs_start_where_the_radios_are_heard_and_the_stations_are_not() {
    let scene = start();
    let volumes = ["COM1_VOLUME_SET", "COM2_VOLUME_SET", "NAV1_VOLUME_SET_EX1", "ADF2_VOLUME_SET"];
    assert_eq!(volumes.map(|event| told(&scene, event)), [Some(80), Some(80), Some(0), Some(0)]);
    let idents = ["RADIO_VOR1_IDENT_SET", "RADIO_ADF_IDENT_SET", "RADIO_DME1_IDENT_SET", "RADIO_DME2_IDENT_SET"];
    assert_eq!(idents.map(|event| told(&scene, event)), [Some(0); 4]);
    assert_eq!((told(&scene, "MARKER_BEACON_TEST_MUTE"), scene.own("AUDIO_HEARD")), (Some(0), 1.0));
    let count = scene.sim.events.len();
    assert_eq!(scene.run(5.0).sim.events.len(), count, "nothing new, nothing sent");
}

#[test]
fn the_seat_decides_whose_panel_is_heard() {
    let scene = start().set(&[("VOL_VHF1_L", 30.0), ("VOL_VHF1_R", 60.0), ("VOL_DME_R", 0.0)]).run(0.1);
    assert_eq!(told(&scene, "COM1_VOLUME_SET"), Some(30));
    let scene = scene.give(&[("CAMERA VIEW TYPE AND INDEX:1", 5.0)]).run(0.1);
    assert_eq!((told(&scene, "COM1_VOLUME_SET"), told(&scene, "RADIO_DME1_IDENT_SET")), (Some(60), Some(1)));
    let scene = scene.give(&[("CAMERA VIEW TYPE AND INDEX:0", 2.0), ("CAMERA VIEW TYPE AND INDEX:1", 0.0)]).run(0.1);
    assert_eq!((told(&scene, "COM1_VOLUME_SET"), scene.own("AUDIO_HEARD")), (Some(60), 2.0), "outside he stays there");
    let scene = scene.set(&[("FAIL_AUDIO_2", 1.0), ("SPEAKER_L", 50.0)]).run(0.1);
    assert_eq!((told(&scene, "COM1_VOLUME_SET"), scene.own("AUDIO_HEARD")), (Some(15), 1.0), "the left loudspeaker");
}

#[test]
fn the_microphone_keys_choose_the_transmitter() {
    let scene = tap(start(), "MIC_VHF2_L");
    assert_eq!((told(&scene, "PILOT_TRANSMITTER_SET"), told(&scene, "COPILOT_TRANSMITTER_SET")), (Some(1), Some(0)));
    let scene = tap(scene, "MIC_PA_L");
    assert_eq!((told(&scene, "PILOT_TRANSMITTER_SET"), scene.own("AUDIO_KEY_L")), (Some(4), 5.0));
    let scene = tap(scene.set(&[("FAIL_AUDIO_1", 1.0), ("HEADPHONE_L", 40.0)]), "MIC_EMER_L");
    assert_eq!((told(&scene, "PILOT_TRANSMITTER_SET"), told(&scene, "COM1_VOLUME_SET")), (Some(0), Some(40)));
    assert_eq!((told(&scene, "COM2_VOLUME_SET"), told(&scene, "COM2_RECEIVE_SELECT")), (Some(0), Some(0)));
    assert_eq!((told(&scene, "MARKER_BEACON_TEST_MUTE"), scene.own("AUDIO_KEY_L")), (Some(1), 6.0));
}

#[test]
fn a_radio_chosen_past_the_panel_is_taken_over() {
    let scene = start().run(2.0).give(&[("PILOT TRANSMITTER TYPE", 1.0)]).run(3.0);
    assert_eq!((scene.own("AUDIO_KEY_L"), scene.own("AUDIO_KEY_R")), (1.0, 0.0));
}

#[test]
fn mute_and_nav_audio() {
    let scene = tap(start().give(&[("MARKER BEACON STATE", 2.0)]), "MARKER_MUTE_L_PUSH");
    assert_eq!(told(&scene, "MARKER_BEACON_TEST_MUTE"), Some(1));
    let scene = scene.give(&[("MARKER BEACON STATE", 0.0)]).set(&[("CLEARANCE_NAV_AUDIO", 1.0)]).run(0.1);
    assert_eq!((told(&scene, "MARKER_BEACON_TEST_MUTE"), told(&scene, "NAV1_VOLUME_SET_EX1")), (Some(0), Some(50)));
    assert_eq!(told(&scene, "RADIO_VOR1_IDENT_SET"), Some(1));
}

#[test]
fn a_simulator_that_does_not_obey_is_told_three_times_more() {
    let mut scene = Scene::cruise();
    scene.sim.given.insert("COM VOLUME:1".into(), 10.0);
    let scene = scene.start().run(10.0);
    assert_eq!(scene.sim.events.iter().filter(|(event, _)| event == "COM1_VOLUME_SET").count(), 4);
}

#[test]
fn a_held_dme_is_heard_by_its_own_receiver() {
    let events = ["RADIO_DME2_IDENT_SET", "RADIO_VOR4_IDENT_SET", "NAV4_VOLUME_SET_EX1", "RADIO_VOR3_IDENT_SET"];
    let scene = start().set(&[("VOL_DME_L", 80.0)]).run(0.1);
    assert_eq!(events.map(|event| told(&scene, event)), [Some(1), Some(0), Some(60), Some(0)]);
    let scene = scene.set(&[("DME_HOLD_2", 113.7)]).run(0.1);
    assert_eq!(events.map(|event| told(&scene, event)), [Some(0), Some(1), Some(60), Some(0)]);
}
