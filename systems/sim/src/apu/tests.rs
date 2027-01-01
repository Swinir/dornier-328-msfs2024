//! From the buttons of the cockpit to the lamps, the buses, the packs, the tanks and the simulator's own unit.
use crate::tests::Scene;

/// Parked with both batteries on and cold engines, everything as the last crew has left it.
fn parked() -> Scene {
    let mut scene = Scene::cruise().give(&[
        ("SIM ON GROUND", 1.0),
        ("AIRSPEED INDICATED", 0.0),
        ("PRESSURE ALTITUDE", 0.0),
        ("AMBIENT PRESSURE", 1013.0),
        ("AMBIENT TEMPERATURE", 15.0),
        ("TOTAL AIR TEMPERATURE", 15.0),
        ("RADIO HEIGHT", 0.0),
        ("FUEL WEIGHT PER GALLON", 6.7),
        ("APU SWITCH", 0.0),
        ("LINE CONNECTION ON:40", 1.0),
        ("ELECTRICAL GENERATOR SWITCH:3", 0.0),
    ]);
    for name in
        ["GENERAL ENG COMBUSTION", "TURB ENG N1", "PROP MAX RPM PERCENT", "ENG FUEL FLOW PPH", "BLEED AIR ENGINE"]
    {
        scene.sim.given.extend((1..=2).map(|n| (format!("{name}:{n}"), 0.0)));
    }
    scene.start().run(2.0)
}

fn started() -> Scene {
    parked().set(&[("APU_MASTER", 1.0)]).run(1.0).set(&[("APU_START_PRESSED", 1.0)]).run(60.0)
}

fn all<const N: usize>(scene: &Scene, names: [&str; N]) -> [f64; N] {
    names.map(|name| scene.own(name))
}

const WORDS: [&str; 5] = ["APU_MASTER_FAIL", "APU_START_START", "APU_START_READY", "ELEC_GEN_APU_OFF", "APU_FAIL"];

#[test]
fn the_buttons_start_and_stop_it() {
    let scene = parked();
    assert_eq!(all(&scene, WORDS), [0.0, 0.0, 0.0, 1.0, 0.0]);
    let still = scene.set(&[("APU_START_PRESSED", 1.0)]).run(1.0);
    assert_eq!(all(&still, ["APU_START_PRESSED", "APU_STATE"]), [0.0, 0.0], "MASTER is off");
    let scene = still.set(&[("APU_MASTER", 1.0)]).run(1.0).set(&[("APU_START_PRESSED", 1.0)]).run(5.0);
    assert_eq!(all(&scene, ["APU_STATE", "APU_START_START", "APU_MOVES", "APU_FUEL_SOV"]), [1.0; 4]);
    assert!(scene.own("GEN_APU_AMPS") < -100.0 && scene.own("GEN_APU_STARTING") == 1.0);
    let scene = scene.run(55.0);
    assert_eq!(all(&scene, WORDS), [0.0, 0.0, 1.0, 1.0, 0.0]);
    assert!(scene.own("APU_SPEED") > 99.0 && scene.own("APU_EGT") > 350.0 && scene.own("APU_FLOW") > 50.0);
    let scene = scene.set(&[("APU_STOP_PRESSED", 1.0)]).run(5.0);
    assert_eq!(all(&scene, ["APU_STATE", "APU_FAIL", "APU_START_READY", "APU_FUEL_SOV"]), [3.0, 1.0, 0.0, 0.0]);
    assert_eq!(all(&scene.run(60.0), ["APU_STATE", "APU_FAIL", "APU_SPEED"]), [0.0; 3]);
}

#[test]
fn it_feeds_the_buses_and_the_packs() {
    let scene = started();
    assert!(scene.own("DC_MAIN_1_VOLTS") < 27.0);
    let scene = scene.set(&[("ELEC_GEN_APU", 0.0)]).run(2.0);
    assert!(scene.own("DC_MAIN_1_VOLTS") > 27.5 && scene.own("DC_NON_ESS_1_LIVE") == 1.0);
    let names = ["GEN_APU_ONLINE", "GEN_APU_BUS", "DC_TIE_CLOSED", "ELEC_GEN_APU_OFF", "ELEC_GEN_APU_FAIL"];
    assert_eq!(all(&scene, names), [1.0, 2.0, 1.0, 0.0, 0.0]);
    let on = [("AIR_BLEED_APU", 1.0), ("AIR_PACK_LH", 0.0), ("AIR_PACK_RH", 0.0), ("AIR_XBLEED", 1.0)];
    let scene = scene.set(&on).run(20.0);
    assert_eq!(
        all(&scene, ["AIR_BLEED_APU_AVAIL", "BLEED_APU", "BLEED_APU_VALVE", "BLEED_APU_OPEN"]),
        [1.0, 1.0, 1.0, 0.0]
    );
    assert!(scene.own("PACK_LH_FLOW") > 0.1 && scene.own("PACK_RH_FLOW") > 0.1 && scene.own("BLEED_APU_FLOW") > 0.3);
    let scene = scene.set(&[("FAIL_GEN_APU", 2.0)]).run(1.0);
    assert_eq!(all(&scene, ["GEN_APU_ONLINE", "GEN_APU_TRIPPED", "ELEC_GEN_APU_FAIL"]), [0.0, 1.0, 1.0]);
    let scene = scene.set(&[("ELEC_GEN_APU", 1.0)]).run(1.0).set(&[("ELEC_GEN_APU", 0.0)]).run(1.0);
    assert_eq!(all(&scene, ["GEN_APU_ONLINE", "FAIL_GEN_APU"]), [1.0, 0.0]);
}

#[test]
fn its_fuel_comes_out_of_the_right_feeder() {
    let scene = started();
    let left = |scene: &Scene, tank: u32| scene.sim.given[&format!("FUELSYSTEM TANK QUANTITY:{tank}")];
    let (before, flow) = (left(&scene, 6), scene.own("APU_FLOW"));
    let scene = scene.run(360.0);
    let burnt = (before - left(&scene, 6)) * 6.7;
    assert!((burnt - flow / 10.0).abs() < 0.2, "{burnt} {flow}");
    assert_eq!(left(&scene, 5), 28.0);
    // without the right electric pump it goes out
    let scene = scene.set(&[("FUEL_ELPMP_AUTO_RH", 1.0)]).run(5.0);
    assert_eq!(all(&scene, ["APU_MASTER_FAIL", "APU_FAIL", "APU_START_READY"]), [1.0, 1.0, 0.0]);
}

#[test]
fn a_fire_is_told_and_put_out() {
    let scene = started().set(&[("FAIL_APU_FIRE", 1.0)]).run(3.0);
    assert_eq!(all(&scene, ["APU_BURNS", "WARN_OXYGEN_LOWER_APU_FIRE", "SOUND_FIRE_BELL"]), [1.0; 3]);
    let scene = scene.set(&[("FIRE_APU", 1.0)]).run(10.0);
    assert_eq!(all(&scene, ["APU_FAIL", "APU_START_READY", "APU_FUEL_SOV", "APU_BURNS"]), [1.0, 0.0, 0.0, 1.0]);
    let scene = scene.set(&[("FIRE_BOTTLE_APU", 1.0)]).run(15.0);
    assert_eq!(all(&scene, ["APU_BURNS", "WARN_OXYGEN_LOWER_APU_FIRE"]), [0.0; 2]);
}

/// A simulator that does not obey is told once a second, and ours goes on.
#[test]
fn the_simulator_s_own_unit_follows() {
    let told = |scene: &Scene, name: &str| scene.sim.events.iter().filter(|(event, _)| event == name).count();
    let scene = parked();
    assert_eq!(
        (scene.sim.given["LINE CONNECTION ON:40"], scene.sim.given["ELECTRICAL GENERATOR SWITCH:3"]),
        (0.0, 1.0)
    );
    assert_eq!((told(&scene, "APU_STARTER"), told(&scene, "APU_OFF_SWITCH")), (0, 0));
    let scene = scene.set(&[("APU_MASTER", 1.0)]).run(1.0).set(&[("APU_START_PRESSED", 1.0)]).run(3.0);
    assert_eq!(told(&scene, "APU_STARTER"), 3);
    let scene = scene.give(&[("APU SWITCH", 1.0)]).set(&[("ELEC_GEN_APU", 0.0)]).run(60.0);
    assert_eq!((told(&scene, "APU_STARTER"), scene.sim.given["LINE CONNECTION ON:40"]), (3, 1.0));
    let scene = scene.set(&[("APU_MASTER", 0.0)]).run(1.0);
    assert_eq!((told(&scene, "APU_OFF_SWITCH"), scene.sim.given["LINE CONNECTION ON:40"]), (1, 0.0));
}

#[test]
fn the_screen_is_told_why_it_was_shut_down() {
    let scene = started();
    assert_eq!(scene.own("APU_TRIP"), 0.0);
    for (fault, told) in [("FAIL_APU_OVERSPEED", 1.0), ("FAIL_APU_OIL", 3.0)] {
        assert_eq!(started().set(&[(fault, 1.0)]).run(20.0).own("APU_TRIP"), told, "{fault}");
    }
}
