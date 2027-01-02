//! VNAV: AOM volume 2, PDF pages 167 and 170.
use super::*;
use crate::guidance::inputs::Profile;
use crate::guidance::watch::WAITS;

/// A cruise at 20,000 ft, still before the top of the descent to 6,000.
const PROFILE: Profile = Profile { climb: 20e3, fall: 6000.0, path: 40e3, sink: 1300.0, speed: 250.0 };

fn at(altitude: f64, selected: f64, profile: Option<Profile>) -> Scene {
    Scene::on().with(|i| (i.altitude, i.selected, i.vnav) = (altitude, selected, profile))
}

fn word(scene: &Scene) -> &'static str {
    scene.now.words()[1]
}

fn climbing() -> Scene {
    at(5000.0, 15e3, Some(PROFILE)).press(Button::VerticalNavigation)
}

#[test]
fn vnav_does_nothing_without_a_profile() {
    let scene = at(5000.0, 15e3, None).press(Button::VerticalNavigation);
    assert_eq!(word(&scene), "PIT");
}

#[test]
fn it_climbs_at_the_speed_of_the_fms_and_stops_at_the_selector() {
    let scene = climbing();
    assert_eq!(word(&scene), "VFLCH");
    assert!((scene.now.modes.vertical.airspeed - 250.0).abs() < 0.1);
    let scene = scene.with(|i| (i.altitude, i.climb) = (14_900.0, 1500.0));
    assert_eq!((word(&scene), scene.now.modes.vertical.altitude), ("VASEL", 15e3));
    let scene = scene.with(|i| (i.altitude, i.climb) = (15e3, 0.0));
    assert_eq!(word(&scene), "VALT");
}

#[test]
fn the_climb_goes_on_when_the_fms_and_the_selector_let_it() {
    // holding a limit of the departure
    let scene = at(10e3, 20e3, Some(Profile { climb: 10e3, ..PROFILE })).press(Button::VerticalNavigation);
    assert_eq!(word(&scene), "VALT");
    let scene = scene.with(|i| i.vnav = Some(PROFILE));
    assert_eq!(word(&scene), "VFLCH");
}

#[test]
fn at_the_top_of_the_descent_it_takes_the_path_once_the_selector_is_below() {
    let scene = at(20e3, 20e3, Some(PROFILE)).press(Button::VerticalNavigation);
    assert_eq!(word(&scene), "VALT");
    // the path comes down to us, the selector still at the cruise
    let scene = scene.with(|i| i.vnav = Some(Profile { path: 20_050.0, ..PROFILE }));
    assert_eq!(word(&scene), "VALT");
    let scene = scene.with(|i| i.selected = 3000.0);
    assert_eq!(word(&scene), "VPTH");
    // the wheel does nothing here
    let scene = scene.with(|i| i.wheel += 1);
    assert_eq!(word(&scene), "VPTH");
    // down to the limit of the FMS, which is over the selector's
    let scene = scene.with(|i| (i.altitude, i.climb) = (6100.0, -1300.0));
    assert_eq!((word(&scene), scene.now.modes.vertical.altitude), ("VASEL", 6000.0));
}

fn armed(scene: &Scene) -> &'static str {
    scene.now.armed()
}

#[test]
fn vnav_in_white_says_that_the_path_will_be_taken() {
    // the selector still at the cruise: the path is not armed
    let scene = at(20e3, 20e3, Some(PROFILE)).press(Button::VerticalNavigation);
    assert_eq!((word(&scene), armed(&scene)), ("VALT", ""));
    let scene = scene.with(|i| i.selected = 3000.0);
    assert_eq!((word(&scene), armed(&scene)), ("VALT", "VNAV"));
    let scene = scene.with(|i| i.vnav = Some(Profile { path: 20_050.0, ..PROFILE }));
    assert_eq!((word(&scene), armed(&scene)), ("VPTH", ""));
    // nothing below us in the FMS, or no VNAV: nothing is armed
    let stays = Profile { fall: 20e3, ..PROFILE };
    assert_eq!(armed(&at(20e3, 3000.0, Some(stays)).press(Button::VerticalNavigation)), "");
    assert_eq!(armed(&at(20e3, 3000.0, Some(PROFILE))), "");
    assert_eq!(armed(&climbing()), "");
}

#[test]
fn down_to_the_selector_before_the_path_both_are_armed() {
    let scene = at(20e3, 20e3, Some(PROFILE)).press(Button::VerticalNavigation);
    let scene = scene.with(|i| i.selected = 12e3).press(Button::LevelChange);
    let scene = scene.with(|i| i.climb = -1500.0).run(1.0);
    assert_eq!((word(&scene), armed(&scene)), ("VFLCH", "AL-VN"));
    // not yet sinking: the altitude is not armed
    let scene = scene.with(|i| i.climb = 0.0).run(1.0);
    assert_eq!((word(&scene), armed(&scene)), ("VFLCH", "VNAV"));
}

#[test]
fn above_the_path_it_noses_further_down() {
    let pitch = |above: f64| {
        // the made-up aircraft is already sinking as the path asks
        let scene = at(15e3 + above, 3000.0, Some(Profile { path: 15e3, ..PROFILE })).with(|i| i.climb = -1300.0);
        scene.press(Button::VerticalNavigation).run(5.0).now.modes.wanted.pitch
    };
    assert!(pitch(300.0) < pitch(0.0) - 0.3, "{} {}", pitch(300.0), pitch(0.0));
}

#[test]
fn flch_in_vnav_flies_the_speed_of_the_moment_to_the_selector() {
    let scene = at(20e3, 20e3, Some(PROFILE)).press(Button::VerticalNavigation);
    let scene = scene.with(|i| (i.selected, i.airspeed) = (12e3, 210.0)).press(Button::LevelChange);
    assert_eq!((word(&scene), scene.now.modes.vertical.airspeed), ("VFLCH", 210.0));
}

#[test]
fn vnav_goes_with_its_button_another_mode_or_a_lost_profile() {
    assert_eq!(word(&climbing().press(Button::VerticalNavigation)), "PIT");
    assert_eq!(word(&climbing().press(Button::VerticalSpeed)), "VS");
    assert_eq!(word(&climbing().press(Button::Altitude)), "ALT");
    let lost = climbing().with(|i| i.vnav = None).run(WAITS + 1.0);
    assert!(word(&lost) == "PIT" && lost.now.modes.notes.vertical);
}
