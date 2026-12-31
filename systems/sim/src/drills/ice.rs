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

/// Page 293: off and on at once shows a failure of its own, so the intake rests for a minute. 2 is a failed boot.
#[test]
fn an_intake_is_left_off_for_a_minute() {
    let (button, boot) = ("ENG ANTI ICE:1", "ICE_BOOT_INTAKE_LH");
    let flight = Flight::cruise().set(button, 1.0).wait(200.0).below(boot, 1.5);
    let flight = flight.set(button, 0.0).set(button, 1.0).wait(5.0).above(boot, 1.5);
    let flight = flight.set(button, 0.0).wait(60.0).set(button, 1.0).wait(200.0).below(boot, 1.5);
    flight.breaks("BOOT_INTAKE_LH").wait(200.0).above(boot, 1.5).below("ICE_BOOT_INTAKE_RH", 1.5);
}

/// Pages 292, 295 and 297: heaters that nothing brings back. Each is told for its own side.
#[test]
fn a_dead_heater_is_told_for_its_side() {
    let flight = ["ICE_HORNS_LH", "ICE_HORNS_RH"].iter().fold(Flight::cruise(), |flight, own| flight.set(own, 1.0));
    let words = ["ICE_HORNS_LH_FAIL", "ICE_HORNS_RH_FAIL", "ICE_PITOT_LH_FAIL", "ICE_PITOT_RH_FAIL"];
    let flight = flight.wait(5.0).dark(&words).breaks("HEAT_HORN_LH").breaks("HEAT_PITOT_RH");
    flight.lit(&[words[0], words[3]]).dark(&[words[1], words[2]]);
}

/// Page 296: hot ground makes the windshield's heater give up; off until after the take-off.
#[test]
fn a_windshield_heater_that_is_too_hot_rests_until_the_take_off() {
    let words = ["ICE_WINDSHIELD_LH_FAIL", "ICE_WINDSHIELD_RH_FAIL"];
    let ground = [("TOTAL AIR TEMPERATURE", 40.0), ("AIRSPEED INDICATED", 0.0), ("SIM ON GROUND", 1.0)];
    let flight = ground.iter().fold(Flight::cruise(), |flight, &(name, value)| flight.set(name, value));
    let flight = flight.wait(150.0).lit(&words).set("ICE_WINDSHIELD_LH", 1.0).set("ICE_WINDSHIELD_RH", 1.0);
    let flight = flight.dark(&words).set("SIM ON GROUND", 0.0).set("AIRSPEED INDICATED", 150.0);
    flight.set("ICE_WINDSHIELD_LH", 0.0).set("ICE_WINDSHIELD_RH", 0.0).wait(150.0).dark(&words);
}
