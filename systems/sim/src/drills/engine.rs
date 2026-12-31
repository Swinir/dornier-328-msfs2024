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

/// Pages 36 and 37: flight idle ends it, and it comes again with power, so the engine is shut down.
#[test]
fn an_engine_that_surges_is_shut_down() {
    let flight = Flight::cruise().breaks("ENG_SURGE_LH");
    let quiet = Flight::cruise().value("ENG_ITT_LH");
    let hottest = |mut flight: Flight| {
        let mut most = f64::MIN;
        for _ in 0..20 {
            flight = flight.wait(0.1);
            most = most.max(flight.value("ENG_ITT_LH"));
        }
        (flight, most)
    };
    let (flight, most) = hottest(flight);
    assert!(most > quiet + 40.0, "{most} {quiet}");
    let (flight, most) = hottest(flight.set("GENERAL ENG THROTTLE LEVER POSITION:1", 10.0));
    assert!(most < quiet + 5.0, "{most} {quiet}");
    let (flight, most) = hottest(flight.set("GENERAL ENG THROTTLE LEVER POSITION:1", 40.0));
    assert!(most > quiet + 40.0, "{most} {quiet}");
    flight.set("CONDITION_L", 39.5).set("CONDITION_L", 0.0).wait(5.0).dark(&["ENG_BURNS_LH"]).lit(&["ENG_BURNS_RH"]);
}

/// Page 45: the lever cannot feather it, the button MAN can.
#[test]
fn a_propeller_without_oil_is_feathered_with_the_button() {
    let flight = Flight::cruise().breaks("PROP_OIL_LH").lit(&["ENG_PROP_LOW_LH"]).dark(&["ENG_PROP_LOW_RH"]);
    let flight = flight.set("CONDITION_L", 19.9).wait(5.0).dark(&["ENG_FEATHERED_LH"]);
    flight.set("FEATHER_LH", 1.0).wait(5.0).lit(&["ENG_FEATHERED_LH"]).dark(&["ENG_FEATHERED_RH"]);
}

/// Pages 44, 47 and 48: the lever feathers it, or else the button.
#[test]
fn a_propeller_that_runs_too_fast_or_too_fine_is_feathered() {
    for fault in ["PROP_OVERSPEED_LH", "PROP_LOW_PITCH_LH"] {
        let flight = Flight::cruise().breaks(fault).set("CONDITION_L", 19.9).wait(5.0).lit(&["ENG_FEATHERED_LH"]);
        flight.lit(&["ENG_BURNS_LH"]).dark(&["ENG_FEATHERED_RH"]);
        let flight = Flight::cruise().breaks(fault).breaks("PROP_LEVER_LH").set("CONDITION_L", 19.9).wait(5.0);
        flight.dark(&["ENG_FEATHERED_LH"]).set("FEATHER_LH", 1.0).wait(5.0).lit(&["ENG_FEATHERED_LH"]);
    }
}
