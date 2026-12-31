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

/// Pages 188 and 207: the button of the steering resets both.
#[test]
fn steering_and_anti_skid_are_reset() {
    for (fault, word) in [("ANTI_SKID", "ANTI_SKID_FAIL"), ("NWS", "NWS_FAIL")] {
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
