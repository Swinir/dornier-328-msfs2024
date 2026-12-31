//! Chapter 5. The pages are those of the PDF.
use super::Flight;

const GENERATORS: [&str; 2] = ["ELECTRICAL GENERATOR SWITCH:1", "ELECTRICAL GENERATOR SWITCH:2"];

/// Page 82.
#[test]
fn a_hot_battery_cools_when_it_is_off() {
    let mut flight = Flight::cruise().breaks("BAT_HOT_1");
    while flight.value("WARN_L_OIL_PRS_LOWER_BAT1_OVHT") < 0.5 {
        flight = flight.wait(5.0);
    }
    let flight = flight.wait(10.0).set("ELECTRICAL MASTER BATTERY:1", 0.0).lit(&["ELEC_BAT_1_OFF"]).wait(120.0);
    flight.dark(&["WARN_L_OIL_PRS_LOWER_BAT1_OVHT", "BAT_1_CLOSED"]).lit(&["DC_ESS_LIVE", "DC_BUS_1_LIVE"]);
}

/// Page 82: both reset.
#[test]
fn both_generators_come_back() {
    let flight = Flight::cruise().trips("GEN_LH").trips("GEN_RH");
    let flight = flight.lit(&["ELEC_GEN_LH_FAIL", "ELEC_GEN_RH_FAIL", "DC_ESS_LIVE", "DC_BUS_1_LIVE", "DC_BUS_2_LIVE"]);
    let flight = flight.dark(&["DC_NON_ESS_1_LIVE", "DC_NON_ESS_2_LIVE"]);
    let off = GENERATORS.iter().fold(flight, |flight, name| flight.set(name, 0.0));
    let on = GENERATORS.iter().fold(off, |flight, name| flight.set(name, 1.0)).wait(5.0);
    on.dark(&["ELEC_GEN_LH_FAIL", "ELEC_GEN_RH_FAIL"]).lit(&["DC_NON_ESS_1_LIVE", "DC_NON_ESS_2_LIVE"]);
}

/// Pages 82 and 83: neither comes back, and the rectifier carries the essential bus.
#[test]
fn the_rectifier_carries_the_essential_bus() {
    let flight = Flight::cruise().breaks("GEN_LH").breaks("GEN_RH").dark(&["TRU_ONLINE"]);
    let before = flight.value("BAT_1_AMPS").abs() + flight.value("BAT_2_AMPS").abs();
    let flight = flight.set("ELEC_TRU", 0.0).wait(5.0).lit(&["TRU_ONLINE", "DC_ESS_LIVE"]);
    let after = flight.value("BAT_1_AMPS").abs() + flight.value("BAT_2_AMPS").abs();
    assert!(after < before - 60.0, "{before} {after}");
    flight.wait(1800.0).lit(&["DC_ESS_LIVE"]);
}

/// Page 90.
#[test]
fn one_generator_is_reset_or_its_bus_tied() {
    let flight = Flight::cruise().trips("GEN_LH").lit(&["ELEC_GEN_LH_FAIL"]).dark(&["DC_NON_ESS_1_LIVE"]);
    let flight = flight.set(GENERATORS[0], 0.0).lit(&["ELEC_GEN_LH_OFF"]).set(GENERATORS[0], 1.0).wait(5.0);
    let flight = flight.dark(&["ELEC_GEN_LH_FAIL"]).lit(&["DC_NON_ESS_1_LIVE"]);
    let flight = flight.breaks("GEN_LH").set(GENERATORS[0], 0.0).set(GENERATORS[0], 1.0).wait(5.0);
    let flight = flight.lit(&["ELEC_GEN_LH_FAIL"]).set(GENERATORS[0], 0.0).set("ELEC_DC_TIE", 1.0).wait(5.0);
    flight.lit(&["DC_TIE_CLOSED", "DC_NON_ESS_1_LIVE", "GEN_RH_ONLINE"]);
}

/// Page 90, the note: the tie onto a short circuit costs the other generator, until it is opened again.
#[test]
fn the_tie_onto_a_short_circuit_is_opened_again() {
    let flight = Flight::cruise().breaks("SHORT_MAIN_1").dark(&["GEN_LH_ONLINE"]).lit(&["GEN_RH_ONLINE"]);
    let flight = flight.set(GENERATORS[0], 0.0).set("ELEC_DC_TIE", 1.0).wait(10.0).dark(&["GEN_RH_ONLINE"]);
    let flight = flight.set("ELEC_DC_TIE", 0.0).set(GENERATORS[1], 0.0).set(GENERATORS[1], 1.0).wait(5.0);
    flight.lit(&["GEN_RH_ONLINE", "DC_MAIN_2_LIVE"]);
}

/// Page 91.
#[test]
fn one_alternator_is_reset_or_its_bus_tied() {
    let flight = Flight::cruise().trips("ALT_LH").lit(&["ELEC_ALT_LH_FAIL"]).below("AC_BUS_1_VOLTS", 1.0);
    let flight = flight.set("ELEC_ALT_LH", 1.0).set("ELEC_ALT_LH", 0.0).wait(5.0);
    let flight = flight.dark(&["ELEC_ALT_LH_FAIL"]).above("AC_BUS_1_VOLTS", 100.0);
    let flight = flight.breaks("ALT_LH").set("ELEC_ALT_LH", 1.0).set("ELEC_ALT_LH", 0.0).wait(5.0);
    let flight = flight.lit(&["ELEC_ALT_LH_FAIL"]).set("ELEC_AC_TIE", 1.0).set("ELEC_ALT_LH", 1.0).wait(5.0);
    flight.above("AC_BUS_1_VOLTS", 100.0).dark(&["ELEC_ALT_LH_FAIL"]);
}

/// Page 93.
#[test]
fn the_essential_bus_comes_back_with_the_tie_or_the_rectifier() {
    let flight = Flight::cruise().trips("ESS_FEED").dark(&["DC_ESS_LIVE"]);
    let flight = flight.set("ELEC_DC_TIE", 1.0).set("ELEC_DC_TIE", 0.0).wait(5.0).lit(&["DC_ESS_LIVE"]);
    let flight = flight.breaks("ESS_FEED").dark(&["DC_ESS_LIVE"]);
    let flight = flight.set("ELEC_DC_TIE", 1.0).set("ELEC_DC_TIE", 0.0).wait(5.0).dark(&["DC_ESS_LIVE"]);
    flight.set("ELEC_TRU", 0.0).wait(5.0).lit(&["TRU_ONLINE", "DC_ESS_LIVE"]);
}

/// Page 107.
#[test]
fn an_inverter_is_reset_and_the_other_one_has_carried_both() {
    let flight = Flight::cruise().trips("INV_1").lit(&["ELEC_INV_1_FAIL", "INV_TIE_CLOSED"]);
    let flight = flight.above("INV_BUS_1_VOLTS", 100.0).set("ELEC_INV_1", 1.0).lit(&["ELEC_INV_1_OFF"]);
    flight.set("ELEC_INV_1", 0.0).wait(5.0).dark(&["ELEC_INV_1_FAIL"]).lit(&["INV_1_ONLINE"]);
}

/// Page 107.
#[test]
fn a_battery_that_was_cut_off_is_switched_off() {
    let flight = Flight::cruise().breaks("BAT_1").lit(&["ELEC_BAT_1_FAIL", "DC_ESS_LIVE"]);
    flight.set("ELECTRICAL MASTER BATTERY:1", 0.0).lit(&["ELEC_BAT_1_OFF"]).dark(&["ELEC_BAT_1_FAIL"]);
}
