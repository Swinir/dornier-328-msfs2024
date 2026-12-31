//! Chapters 8 and 9, and the flaps of chapter 6. The pages are those of the PDF.
use super::Flight;

const GEAR: [&str; 3] = ["HYD_LEG_NOSE", "HYD_LEG_LH", "HYD_LEG_RH"];

/// Page 168. The pressure of a line that nobody uses lasts, so the crew learns of it when the gear goes down.
#[test]
fn the_standby_pump_stands_in_for_the_main_pump() {
    let flight = Flight::cruise().breaks("HYD_MAIN_PUMP").set("GEAR HANDLE POSITION", 1.0).wait(23.0);
    let flight = flight.lit(&["HYD_MAIN_PMP_FAIL"]).set("HYD_MAIN", 1.0).dark(&["HYD_MAIN_RUNS"]);
    let flight = flight.set("HYD_STBY_PUMP", 2.0).wait(90.0).lit(&["HYD_STBY_RUNS"]).above("HYD_PSI", 2_600.0);
    GEAR.iter().for_each(|leg| assert!(flight.value(leg) > 99.0, "{leg} {}", flight.value(leg)));
}

/// Page 169: the oil goes, the priority valve saves what is left.
#[test]
fn a_leak_leaves_the_priority_valve_shut() {
    let flight = Flight::cruise().breaks("HYD_LEAK").wait(1_800.0).lit(&["HYD_MAIN_QTY_LOW"]);
    flight.set("HYD_MAIN", 1.0).wait(5.0).dark(&["HYD_MAIN_RUNS"]).above("HYD_BRAKE_PSI", 1_000.0);
}

/// Page 171.
#[test]
fn a_priority_valve_that_shuts_by_itself_is_put_to_roll() {
    let flight = Flight::cruise().breaks("HYD_PRIO_CLOSES").lit(&["HYD_ROLL_ONLY"]);
    flight.set("HYD_VALVE", 2.0).wait(5.0).lit(&["HYD_ROLL_ONLY"]);
}

/// Pages 193 and 194: the valve is stuck, the hand pump lowers the gear.
#[test]
fn the_hand_pump_lowers_the_gear() {
    let flight = Flight::cruise().breaks("GEAR_VALVE").set("GEAR HANDLE POSITION", 1.0).wait(30.0);
    let mut flight = GEAR.iter().fold(flight, |flight, leg| flight.below(leg, 0.5));
    flight = flight.set("HANDPUMP_COVER", 1.0).lit(&["HYD_COVER_OPEN"]);
    for _ in 0..60 {
        flight = flight.set("HANDPUMP_LEVER", 2.0).set("HANDPUMP_LEVER", 1.0);
    }
    GEAR.iter().for_each(|leg| assert!(flight.value(leg) > 99.0, "{leg} {}", flight.value(leg)));
}

/// Pages 188, 205, 207 and 209: the button of the steering resets them all.
#[test]
fn steering_and_anti_skid_are_reset() {
    for (fault, word) in [
        ("ANTI_SKID", "ANTI_SKID_FAIL"),
        ("NWS", "NWS_FAIL"),
        ("NWS_BYPASS", "NWS_BYPASS_FAIL"),
        ("NWS_PWR_UP", "NWS_PWR_UP_FAIL"),
    ] {
        let flight = Flight::cruise()
            .set("GEAR HANDLE POSITION", 1.0)
            .wait(20.0)
            .trips(fault)
            .lit(&[word])
            .set("NWS", 1.0)
            .set("NWS", 0.0)
            .wait(5.0)
            .dark(&[word]);
        flight.breaks(fault).set("NWS", 1.0).set("NWS", 0.0).wait(5.0).lit(&[word]);
    }
}

/// Page 211.
#[test]
fn the_hand_pump_frees_a_lock_of_the_gear() {
    let flight = Flight::cruise().breaks("GEAR_UPLOCK").set("GEAR HANDLE POSITION", 1.0).wait(30.0);
    let mut flight = flight.lit(&["GEAR_UPLOCK_FAIL"]).set("HANDPUMP_COVER", 1.0);
    for _ in 0..60 {
        flight = flight.set("HANDPUMP_LEVER", 2.0).set("HANDPUMP_LEVER", 1.0);
    }
    flight.dark(&["GEAR_UPLOCK_FAIL"]).set("HANDPUMP_COVER", 0.0).dark(&["HYD_COVER_OPEN"]);
}

/// Page 120: in the air nothing brings the flap control back.
#[test]
fn the_flap_control_stays_off_in_the_air() {
    let flight = Flight::cruise().breaks("FLAP_CTRL").set("FLAPS HANDLE INDEX", 1.0).wait(20.0);
    let flight = flight.lit(&["FLAP_CTRL_FAIL"]).below("HYD_FLAP_LH", 1.0);
    flight.set("FAIL_FLAP_CTRL", 0.0).wait(20.0).lit(&["FLAP_CTRL_FAIL"]).below("HYD_FLAP_LH", 1.0);
}

/// Page 189: brakes that a rejected take-off has made hot cool down in the wind with the gear out. It gives 5 minutes.
#[test]
fn hot_brakes_cool_with_the_gear_down() {
    let stop = [
        ("SIM ON GROUND", 1.0),
        ("GROUND VELOCITY", 60.0),
        ("BRAKE LEFT POSITION", 1.0),
        ("GEAR HANDLE POSITION", 1.0),
    ];
    let mut flight = Flight::cruise();
    flight = flight.set("GEAR HANDLE POSITION", 1.0).wait(20.0);
    flight = stop.iter().fold(flight, |flight, &(name, value)| flight.set(name, value)).wait(9.0);
    flight =
        flight.above("BRAKE_TREND_1", 100.0).set("BRAKE LEFT POSITION", 0.0).set("GROUND VELOCITY", 0.0).wait(60.0);
    let flight = flight.above("BRAKE_HEAT_1", 135.0).below("BRAKE_HEAT_4", 60.0);
    let flight = flight.set("SIM ON GROUND", 0.0).set("AIRSPEED INDICATED", 180.0).wait(300.0);
    flight.below("BRAKE_HEAT_1", 135.0).below("BRAKE_HEAT_2", 135.0).below("BRAKE_TREND_1", 0.0);
}

/// Page 89: both alternators are lost, and with them the main pump. The standby pump stands in, and the batteries' buses
/// feel its motor.
#[test]
fn without_alternators_the_standby_pump_moves_the_gear() {
    let flight = Flight::cruise().breaks("ALT_LH").breaks("ALT_RH").dark(&["HYD_MAIN_RUNS"]);
    let before = flight.value("GEN_LH_AMPS") + flight.value("GEN_RH_AMPS");
    let flight = flight.set("GEAR HANDLE POSITION", 1.0).wait(10.0).lit(&["HYD_STBY_RUNS"]);
    let amps = flight.value("GEN_LH_AMPS") + flight.value("GEN_RH_AMPS") - before;
    assert!((30.0..120.0).contains(&amps), "{amps} A more");
    let flight = flight.wait(110.0);
    GEAR.iter().for_each(|leg| assert!(flight.value(leg) > 99.0, "{leg} {}", flight.value(leg)));
}

/// Page 33: with both engine controls at MAN the propellers may turn too slowly for the alternators after the landing.
#[test]
fn slow_propellers_take_the_main_pump_away() {
    let flight = Flight::cruise().set("ECU_LH", 1.0).set("ECU_RH", 1.0).set("SIM ON GROUND", 1.0);
    let flight = [1, 2].iter().fold(flight, |flight, n| flight.set(&format!("PROP MAX RPM PERCENT:{n}"), 45.0));
    flight.wait(5.0).dark(&["HYD_MAIN_RUNS"]).set("PROP MAX RPM PERCENT:1", 80.0).wait(5.0).lit(&["HYD_MAIN_RUNS"]);
}

/// Page 164: at MAN the pressure stands over the limit; the drill's first step is to stop the standby pump.
#[test]
fn too_much_pressure_goes_with_the_pump_that_makes_it() {
    let flight = Flight::cruise().set("HYD_STBY_PUMP", 2.0).wait(60.0).lit(&["HYD_PRSS_HIGH"]);
    flight.set("HYD_STBY_PUMP", 0.0).wait(120.0).dark(&["HYD_PRSS_HIGH"]);
    let flight = Flight::cruise().breaks("HYD_REGULATOR").wait(60.0).lit(&["HYD_PRSS_HIGH"]);
    let flight = flight.set("HYD_STBY_PUMP", 0.0).wait(60.0).lit(&["HYD_PRSS_HIGH"]).set("HYD_STBY_PUMP", 1.0);
    flight.set("HYD_MAIN", 1.0).wait(120.0).dark(&["HYD_PRSS_HIGH", "HYD_MAIN_RUNS"]);
}

/// Page 170: the oil runs hot; without the main pump it cools, and the priority valve keeps the roll spoilers.
#[test]
fn hot_oil_cools_without_the_main_pump() {
    let flight = Flight::cruise().breaks("HYD_REGULATOR").wait(1_200.0);
    let hot = flight.value("HYD_HEAT");
    flight.set("HYD_MAIN", 1.0).set("HYD_VALVE", 2.0).wait(600.0).lit(&["HYD_ROLL_ONLY"]).below("HYD_HEAT", hot - 20.0);
}

/// Page 182: a dead sensor makes both pumps look failed while the pressure is there.
#[test]
fn a_dead_pressure_sensor_looks_like_two_dead_pumps() {
    let flight = Flight::cruise().breaks("HYD_SENSOR").wait(60.0).lit(&["HYD_MAIN_PMP_FAIL", "HYD_STBY_FAIL"]);
    flight.below("HYD_PSI", 1.0).above("HYD_LINE_PSI", 2_500.0).set("HYD_VALVE", 2.0).lit(&["HYD_ROLL_ONLY"]);
}

/// The gear lever goes down and the aircraft lands, rolling at 90 kt with the pedals down.
fn lands(flight: Flight) -> Flight {
    let flight = flight.set("GEAR HANDLE POSITION", 1.0).wait(30.0);
    let landing = [("SIM ON GROUND", 1.0), ("AIRSPEED INDICATED", 90.0), ("GROUND VELOCITY", 90.0)];
    let flight = landing.iter().fold(flight, |flight, &(name, value)| flight.set(name, value));
    flight.set("BRAKE LEFT POSITION", 0.4).wait(4.0)
}

/// Pages 172 and 173: the proximity switch unit is dead. The gear goes down by hand, and for the landing steering and
/// anti-skid are off and the cabin is dumped.
#[test]
fn a_dead_proximity_unit_is_a_landing_by_hand() {
    let flight = Flight::cruise().breaks("PSEU").lit(&["PROXI_SYS_FAIL"]).dark(&["HYD_PROXI_FAILED", "PROXI_WOW_FAIL"]);
    let flight = flight.set("GEAR HANDLE POSITION", 1.0).wait(30.0);
    let mut flight = GEAR.iter().fold(flight, |flight, leg| flight.below(leg, 0.5)).set("HANDPUMP_COVER", 1.0);
    for _ in 0..60 {
        flight = flight.set("HANDPUMP_LEVER", 2.0).set("HANDPUMP_LEVER", 1.0);
    }
    GEAR.iter().for_each(|leg| assert!(flight.value(leg) > 99.0, "{leg} {}", flight.value(leg)));
    let flight = lands(flight).lit(&["WOW_WRONG", "WOW_1_INOP", "WOW_2_INOP"]);
    assert_eq!(flight.0.sim.given["BRAKE LEFT POSITION"], 0.0, "the protection holds the brakes off");
    let flight = flight.set("ANTI_SKID", 1.0).set("BRAKE LEFT POSITION", 0.4).wait(1.0);
    assert_eq!(flight.0.sim.given["BRAKE LEFT POSITION"], 0.4);
}

/// Pages 174, 175 and 179: one switch of the weight on wheels. On a field 5,000 ft up, whose elevation nobody has
/// set, the cabin keeps some pressure until it is dumped, and the brakes do not work before the anti-skid is off.
#[test]
fn a_failed_weight_switch_leaves_the_cabin_under_pressure() {
    let land = |flight: Flight| {
        let field = [("PRESSURE ALTITUDE", 5_000.0), ("AMBIENT PRESSURE", 843.1), ("RADIO HEIGHT", 0.0)];
        let flight = lands(field.iter().fold(flight, |flight, &(name, value)| flight.set(name, value)).wait(900.0));
        flight.set("TURB ENG N1:1", 70.0).set("TURB ENG N1:2", 70.0).wait(900.0)
    };
    let whole = land(Flight::cruise()).dark(&["WOW_WRONG", "PROXI_WOW_FAIL"]).below("CABIN_PSI", 0.05);
    assert_eq!(whole.0.sim.given["BRAKE LEFT POSITION"], 0.4);
    let failed = land(Flight::cruise().breaks("PROXI_WOW")).lit(&["WOW_WRONG", "PROXI_WOW_FAIL"]);
    assert_eq!(failed.0.sim.given["BRAKE LEFT POSITION"], 0.0);
    failed.above("CABIN_PSI", 1.0).set("PRESSURIZATION DUMP SWITCH", 1.0).wait(60.0).below("CABIN_PSI", 0.05);
}

/// Page 214, and AOM volume 2, PDF page 719: a system that still tells the ground after the take-off keeps the gear
/// lever at DN until DN LCK REL is pushed.
#[test]
fn a_weight_system_that_stays_locks_the_gear_lever() {
    let flight = lands(Flight::cruise()).trips("WOW_1").set("SIM ON GROUND", 0.0).set("PRESSURE ALTITUDE", 26_000.0);
    let flight = flight.wait(5.0).lit(&["PROXI_WOW_FAIL"]).dark(&["WOW_1_INOP"]).set("GEAR HANDLE POSITION", 0.0);
    assert_eq!(flight.0.sim.given["GEAR HANDLE POSITION"], 1.0);
    let flight = flight.set("GEAR_LOCK_RELEASE", 1.0).set("GEAR_LOCK_RELEASE", 0.0).set("GEAR HANDLE POSITION", 0.0);
    let flight = flight.wait(30.0);
    assert_eq!(flight.0.sim.given["GEAR HANDLE POSITION"], 0.0, "a lever that is up stays up");
    lands(flight).lit(&["WOW_1_INOP"]).dark(&["WOW_2_INOP"]);
}

/// Page 177: with little oil the priority valve keeps it for the roll spoilers. Held at ALL it lets the flaps go too.
#[test]
fn the_priority_valve_is_held_open_for_the_flaps() {
    let flight = Flight::cruise().breaks("HYD_LEAK").wait(1_200.0).lit(&["HYD_ROLL_ONLY", "HYD_MAIN_QTY_LOW"]);
    let flight = flight.set("FAIL_HYD_LEAK", 0.0).set("HYD_VALVE", 0.0).wait(10.0).dark(&["HYD_ROLL_ONLY"]);
    let flight = flight.set("FLAPS HANDLE INDEX", 1.0).wait(60.0).above("HYD_FLAP_LH", 11.0);
    flight.set("HYD_VALVE", 1.0).wait(5.0).lit(&["HYD_ROLL_ONLY"]);
}

/// Pages 180 and 181: dead switches of the reservoirs. One is a blue line, two are PROXI SYSTEM.
#[test]
fn a_reservoir_without_its_switch_is_not_watched() {
    let flight = Flight::cruise().breaks("PROXI_C").lit(&["HYD_AUX_QTY_FAIL"]).dark(&["HYD_MAIN_QTY_FAIL"]);
    assert_eq!(flight.value("HYD_PROXI_FAILED"), 1.0);
    let flight = flight.breaks("HYD_AUX_LEAK").wait(120.0).dark(&["HYD_AUX_QTY_LOW"]);
    let flight = flight.breaks("PROXI_A").lit(&["HYD_MAIN_QTY_FAIL"]);
    assert_eq!(flight.value("HYD_PROXI_FAILED"), 2.0);
}
