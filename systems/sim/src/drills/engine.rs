//! Chapters 1 and 2. The pages are those of the PDF. The simulator's engine is a fixed picture here, so what the gas
//! generator does after a step is tested in the core.
use super::Flight;

/// Page 28.
#[test]
fn an_engine_without_oil_pressure_is_shut_down() {
    let flight = Flight::cruise().breaks("ENG_OIL_LH").wait(900.0).lit(&["WARN_L_OIL_PRS_L_OIL_PRS"]);
    let flight = flight.below("ENG_OIL_PRESS_LH", 40.0).above("ENG_OIL_PRESS_RH", 55.0);
    // FEA, then FUEL OFF
    let flight = flight.set("CONDITION_L", 39.5).wait(5.0).set("CONDITION_L", 0.0).wait(5.0);
    flight.dark(&["FUEL_FLOW_LH_BAR"]).lit(&["FUEL_FLOW_RH_BAR"]);
}

/// Pages 30 and 31: fuel off, and on again with the starter.
#[test]
fn an_engine_that_went_out_may_be_started_again() {
    let flight = Flight::cruise().trips("ENG_FLAMEOUT_RH").set("CONDITION_R", 39.5).set("CONDITION_R", 0.0).wait(5.0);
    let flight = flight.dark(&["FUEL_FLOW_RH_BAR"]);
    let flight = flight.set("CONDITION_R", 39.5).wait(5.0).lit(&["FUEL_FLOW_RH_BAR"]);
    assert_eq!(flight.value("FAIL_ENG_FLAMEOUT_RH"), 0.0);
}

/// Page 33: MAN, then ON.
#[test]
fn an_engine_control_is_reset_or_stays_in_manual() {
    let flight = Flight::cruise().trips("ECU_LH").lit(&["ECU_LH_FAIL"]).dark(&["ENG_ECU_LH_WORKS"]);
    let flight = flight.set("ECU_LH", 1.0).set("ECU_LH", 0.0).wait(5.0);
    let flight = flight.dark(&["ECU_LH_FAIL"]).lit(&["ENG_ECU_LH_WORKS"]);
    let flight = flight.breaks("ECU_LH").set("ECU_LH", 1.0).set("ECU_LH", 0.0).wait(5.0).lit(&["ECU_LH_FAIL"]);
    flight.set("ECU_LH", 1.0).wait(5.0).dark(&["ENG_ECU_LH_WORKS"]).lit(&["ENG_ECU_RH_WORKS"]);
}
