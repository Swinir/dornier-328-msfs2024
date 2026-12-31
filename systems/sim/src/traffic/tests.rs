//! The traffic warning through the whole module: what a screen passes on goes in, bands, words and voices come out.
use crate::tests::Scene;

/// In cruise with the transponder on, the crew's choice TA/RA, and one other aircraft 9 miles ahead at our altitude.
fn scene() -> Scene {
    Scene::cruise()
        .give(&[
            ("PLANE LATITUDE", 47.0),
            ("PLANE LONGITUDE", 9.0),
            ("PLANE ALTITUDE", 25_300.0),
            ("VERTICAL SPEED", 0.0),
            ("TRANSPONDER STATE:1", 4.0),
        ])
        .set(&[("TCAS_MODE", 2.0), ("TCAS_1_ID", 4.0), ("TCAS_1_LON", 9.0), ("TCAS_1_ALT", 25_300.0)])
        .start()
}

/// So many seconds in which it comes nearer, from so many miles.
fn comes(mut scene: Scene, from: f64, seconds: u32) -> Scene {
    for second in 0..seconds {
        let miles = from - f64::from(second) * 0.13;
        let time = scene.sim.own.get("DO328_TCAS_TIME").copied().unwrap_or(50.0) + 1.0;
        scene = scene.set(&[("TCAS_TIME", time), ("TCAS_1_LAT", 47.0 + miles / 60.0)]).run(1.0);
    }
    scene
}

#[test]
fn it_warns_of_the_simulator_s_traffic() {
    let scene = comes(scene(), 9.0, 10);
    let seen =
        |scene: &Scene| ["STATE", "1_SEEN", "ALERT_L_TCAS", "RED_HIGH"].map(|it| scene.own(&format!("TCAS_{it}")));
    assert_eq!(seen(&scene), [2.0, 11.0, 0.0, 0.0]);
    let scene = comes(scene, 7.7, 16);
    assert_eq!(seen(&scene), [2.0, 13.0, 1.0, 0.0]);
    let scene = comes(scene, 5.62, 12);
    assert_eq!((scene.own("TCAS_1_SEEN"), scene.own("TCAS_ALERT_R_TCAS")), (14.0, 1.0));
    assert!(scene.own("TCAS_RED_LOW") < scene.own("TCAS_RED_HIGH"));
    assert!((scene.own("TCAS_GREEN_HIGH") - scene.own("TCAS_GREEN_LOW") - 500.0).abs() < 1.0);
    // the transponder to standby
    let scene = scene.give(&[("TRANSPONDER STATE:1", 1.0)]).run(1.0);
    assert_eq!(seen(&scene), [0.0, 10.0, 0.0, 0.0]);
}

#[test]
fn it_fails_without_its_breaker_and_without_news() {
    let scene = comes(scene(), 9.0, 5);
    assert_eq!(scene.own("TCAS_STATE"), 2.0);
    let scene = scene.set(&[("BREAKER_REAR_S7", 1.0)]).run(1.0);
    assert_eq!(scene.own("TCAS_STATE"), 4.0);
    let scene = comes(scene.set(&[("BREAKER_REAR_S7", 0.0)]), 8.0, 2);
    assert_eq!(scene.own("TCAS_STATE"), 2.0);
    let scene = comes(scene.set(&[("FAIL_ATC_1", 1.0)]), 8.0, 1);
    assert_eq!(scene.own("TCAS_STATE"), 2.0, "one transponder is enough");
    let scene = comes(scene.set(&[("FAIL_ATC_2", 1.0)]), 8.0, 1);
    assert_eq!(scene.own("TCAS_STATE"), 4.0);
    let scene = comes(scene.set(&[("FAIL_ATC_1", 0.0), ("FAIL_ATC_2", 0.0)]), 8.0, 2);
    assert_eq!(scene.run(12.0).own("TCAS_STATE"), 4.0);
}

#[test]
fn the_key_on_the_test_menu_tests_it() {
    let scene = comes(comes(scene(), 9.0, 5).set(&[("TEST_MFD2", 3.0)]), 8.0, 1);
    assert_eq!((scene.own("TCAS_STATE"), scene.own("TCAS_VOICE"), scene.own("TCAS_ALERT_L_TCAS")), (3.0, 14.0, 1.0));
    let scene = comes(scene, 9.0, 8);
    assert_eq!((scene.own("TCAS_STATE"), scene.own("TCAS_VOICE")), (2.0, 15.0));
}
