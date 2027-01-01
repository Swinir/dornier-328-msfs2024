//! Chapter 6, the flight controls. The pages are those of the PDF.
use super::Flight;

const AILERON: &str = "AILERON POSITION";
const ELEVATOR: &str = "ELEVATOR POSITION";
const TRIM: &str = "ELEVATOR TRIM POSITION";

fn stands(flight: &Flight, name: &str) -> f64 {
    flight.0.sim.given[name]
}

#[track_caller]
fn near(flight: Flight, name: &str, wanted: f64) -> Flight {
    let at = stands(&flight, name);
    assert!((at - wanted).abs() < 0.01, "{name}: {at}, not {wanted}");
    flight
}

/// Pages 112, 115 and 116: a hard push in one direction opens the disconnect unit, and half of the control is left. The
/// autopilot goes off by itself.
#[test]
fn a_hard_push_frees_one_half_of_a_jammed_control() {
    for (name, fault, word) in
        [(AILERON, "JAM_AILERON", "AIL_DISCONNECT"), (ELEVATOR, "JAM_ELEVATOR", "ELEV_DISCONNECT")]
    {
        let flight = Flight::cruise().set(name, 0.1).set("AUTOPILOT MASTER", 1.0).trips(fault);
        assert!(flight.0.sim.events.iter().any(|(event, _)| event == "AUTOPILOT_OFF"));
        let flight = near(flight.set("AUTOPILOT MASTER", 0.0).set(name, 0.5).wait(3.0), name, 0.1).dark(&[word]);
        let flight = near(flight.set(name, 1.0).wait(2.0).lit(&[word]), name, 0.55);
        // the jam goes, but the unit stays open until the mechanics close it on the ground
        let flight = near(flight.set(&format!("FAIL_{fault}"), 0.0).set(name, 0.6).wait(2.0).lit(&[word]), name, 0.3);
        let flight = flight.set("SIM ON GROUND", 1.0).set("GROUND VELOCITY", 0.0).wait(1.0);
        near(flight.dark(&[word]), name, 0.6);
    }
}

/// Page 115, note 1: with the ailerons parted only the spoiler of the free one follows.
#[test]
fn the_free_aileron_takes_its_roll_spoiler_along() {
    let flight = Flight::cruise().breaks("JAM_AILERON").set(AILERON, -1.0).wait(3.0).lit(&["AIL_DISCONNECT"]);
    let flight = flight.above("SPOILER_L", 95.0).below("SPOILER_R", 1.0);
    let flight = flight.above("AIL_UP_LH", 99.0).below("AIL_UP_RH", 1.0);
    flight.set(AILERON, 1.0).wait(3.0).below("SPOILER_L", 1.0).below("SPOILER_R", 1.0);
}

/// Page 119: nothing frees the rudder.
#[test]
fn a_jammed_rudder_stays() {
    let flight = Flight::cruise().breaks("JAM_RUDDER").set("RUDDER POSITION", 1.0).wait(10.0);
    near(flight, "RUDDER POSITION", 0.0);
}

/// Page 113: the pumps off, and the spoiler goes in; it comes back with the pressure for the landing.
#[test]
fn a_roll_spoiler_that_runs_out_loses_its_pressure() {
    let flight = Flight::cruise().breaks("SPOILER_RUN_LH").above("SPOILER_L", 95.0).below("SPOILER_R", 1.0);
    let flight = near(flight, AILERON, -0.3);
    let flight = flight.set("HYD_STBY_PUMP", 0.0).set("HYD_MAIN", 1.0).wait(600.0).below("SPOILER_L", 5.0);
    let flight = near(flight, AILERON, 0.0).set("HYD_MAIN", 0.0).wait(20.0).above("SPOILER_L", 90.0);
    drop(flight);
}

/// Page 118: one that stands still rolls less to its side.
#[test]
fn a_roll_spoiler_that_is_stuck_takes_a_part_of_the_roll() {
    let flight = Flight::cruise().breaks("SPOILER_JAM_RH").set(AILERON, 1.0).wait(3.0).below("SPOILER_R", 1.0);
    let flight = near(flight, AILERON, 0.7).set(AILERON, -1.0).wait(3.0).above("SPOILER_L", 95.0);
    near(flight, AILERON, -1.0);
}

/// Pages 115 and 118: the normal trim is dead, and the standby switch takes over until its reset button is pressed.
#[test]
fn the_standby_trim_moves_what_the_normal_one_cannot() {
    for (name, fault, lamp) in
        [(TRIM, "TRIM_ELEVATOR", "ELEVATOR_TRIM_RESET"), ("AILERON TRIM PCT", "TRIM_AILERON", "AILERON_TRIM_RESET")]
    {
        // below 200 kt, where the elevator's trim has its fast motor
        let flight = Flight::cruise().set("AIRSPEED INDICATED", 160.0).breaks(fault);
        let before = stands(&flight, name);
        let flight = near(flight.set(name, before + 1.0), name, before);
        let flight = near(flight.set(lamp, 1.0).set(name, before + 1.0), name, before + 1.0);
        near(flight.set(lamp, 0.0).set(name, before), name, before + 1.0);
    }
}

/// Page 126: the rudder's trim has no other switch.
#[test]
fn the_rudder_has_no_standby_trim() {
    near(Flight::cruise().breaks("TRIM_RUDDER").set("RUDDER TRIM PCT", 10.0), "RUDDER TRIM PCT", 0.0);
}

/// Page 126: the last input is taken back with the standby trim.
#[test]
fn a_tab_that_stays_behind_is_met_again() {
    let flight = Flight::cruise().set("AIRSPEED INDICATED", 160.0).breaks("TRIM_ELEV_ASYM").dark(&["TRIM_ASYM"]);
    let flight = near(flight.set(TRIM, 7.8).lit(&["TRIM_ASYM"]), TRIM, 6.4).above("TRIM_TAB_LH", 7.7);
    let flight = flight.set("ELEVATOR_TRIM_RESET", 1.0).set(TRIM, 4.4).dark(&["TRIM_ASYM"]);
    near(flight, TRIM, 5.4);
}

/// Page 129: the trim has kept its fast speed from the approach, and moves twice as far above 200 kt.
#[test]
fn a_trim_that_stays_fast_or_slow() {
    let slow = Flight::cruise().set("AIRSPEED INDICATED", 160.0).breaks("TRIM_SPEED").dark(&["TRIM_FAST", "TRIM_SLOW"]);
    near(slow.set("AIRSPEED INDICATED", 230.0).lit(&["TRIM_FAST"]).set(TRIM, 6.0), TRIM, 6.0);
    let fast = Flight::cruise().breaks("TRIM_SPEED").dark(&["TRIM_FAST", "TRIM_SLOW"]);
    near(fast.set("AIRSPEED INDICATED", 160.0).lit(&["TRIM_SLOW"]).set(TRIM, 6.0), TRIM, 5.5);
}

/// Pages 123, 124 and 250, looked at by the tests on the ground.
#[test]
fn the_stall_warning_loses_its_parts_one_by_one() {
    let both = |fault: &str| {
        let flight = Flight::cruise().breaks(fault).set("SIM ON GROUND", 1.0);
        flight.set("TEST_STALL_LH", 1.0).set("TEST_STALL_RH", 1.0).wait(1.0)
    };
    both("SHAKER_LH").dark(&["SHAKER_LH"]).lit(&["SHAKER_RH", "PUSHER"]);
    both("PUSHER").lit(&["SHAKER_LH", "SHAKER_RH"]).dark(&["PUSHER"]);
    both("AOA_RH").lit(&["SHAKER_LH"]).dark(&["SHAKER_RH", "PUSHER"]);
    // pages 329 and 327 of the operating manual: one stays forward, and vanes that disagree take the pusher
    let stuck = both("PUSHER_RESET").lit(&["PUSHER"]).set("TEST_STALL_LH", 0.0).wait(4.0);
    stuck.lit(&["PUSHER", "PUSH_RESET_FAIL"]);
    both("AOA_DIFF").lit(&["SHAKER_LH", "SHAKER_RH"]).dark(&["PUSHER"]);
    let flight = Flight::cruise().breaks("PUSHER").set("STICK_PUSHER", 1.0).lit(&["PUSHER_DISARMED"]);
    let flight = flight.set("STICK_PUSHER", 0.0).lit(&["PUSHER_DISARMED"]);
    flight.set("SIM ON GROUND", 1.0).dark(&["PUSHER_DISARMED"]);
}
