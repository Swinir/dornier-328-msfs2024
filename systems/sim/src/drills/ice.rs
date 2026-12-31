//! Chapter 13. The pages are those of the PDF.
use super::Flight;

/// Page 290: the cycle has failed, single mode is what is left.
#[test]
fn boots_that_fail_are_told_and_the_cycle_is_switched_off() {
    let flight = Flight::cruise().breaks("BOOT_WING").set("ICE_CYCLE", 2.0).wait(200.0).lit(&["ICE_AIRFOIL_FAIL"]);
    flight.set("ICE_CYCLE", 1.0).wait(200.0).dark(&["ICE_AIRFOIL_FAIL"]);
}

/// Page 293.
#[test]
fn the_heat_of_a_propeller_that_fails_is_switched_off() {
    let flight = Flight::cruise().set("ICE_PROP_LH", 0.0).breaks("HEAT_PROP_LH").wait(120.0);
    flight.lit(&["ICE_PROP_LH_FAIL"]).set("ICE_PROP_LH", 1.0).wait(5.0).dark(&["ICE_PROP_LH_FAIL"]);
}
