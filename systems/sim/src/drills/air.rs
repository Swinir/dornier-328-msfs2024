//! Chapter 10. The pages are those of the PDF.
use super::Flight;

/// Page 218: by hand the outflow valve shuts again.
#[test]
fn a_cabin_that_climbs_is_brought_down_by_hand() {
    let flight = Flight::cruise().breaks("CPCS_AUTO").lit(&["CPCS_AUTO_FAIL"]);
    let flight = flight.set("PRESS_AUTO_MAN", 1.0).set("PRESS_MAN_CAB_ALT", 100.0).wait(180.0);
    let high = flight.value("CABIN_ALT");
    let flight = flight.above("CABIN_ALT", 9_500.0).lit(&["WARN_CAB_ALT_CAB_ALT"]);
    flight.set("PRESS_MAN_CAB_ALT", 0.0).wait(300.0).below("CABIN_ALT", high - 1_000.0);
}

/// Page 222.
#[test]
fn a_bleed_valve_is_reset_or_the_other_side_carries_both() {
    let button = "BLEED AIR ENGINE:1";
    let flight = Flight::cruise().trips("BLEED_REG_LH").set(button, 0.0).wait(30.0).set(button, 1.0).wait(20.0);
    let flight = flight.lit(&["BLEED_LH_MAIN", "PACK_LH_OPEN"]).dark(&["BLEED_LH_OVPRSS"]);
    let flight = flight.breaks("BLEED_SOV_LH").set(button, 0.0).wait(30.0).set("AIR_XBLEED", 1.0).wait(20.0);
    flight.lit(&["BLEED_CROSS", "PACK_LH_OPEN", "PACK_RH_OPEN"]);
}

/// Page 223.
#[test]
fn a_leak_of_hot_air_is_shut_off() {
    let flight = Flight::cruise().breaks("BLEED_LEAK_LH").wait(60.0).lit(&["BLEED_LH_LEAK"]);
    let flight = flight.set("BLEED AIR ENGINE:1", 0.0).set("AIR_PACK_LH", 1.0).wait(180.0);
    let flight = flight.dark(&["BLEED_LH_MAIN", "BLEED_CROSS", "BLEED_LH_LEAK"]).lit(&["PACK_RH_OPEN"]);
    flight.below("CABIN_ALT", 9_500.0);
}

/// Page 224: two minutes off, then a reset.
#[test]
fn a_pack_that_was_too_hot_comes_back() {
    let flight = Flight::cruise().trips("PACK_LH").wait(120.0).dark(&["PACK_LH_OPEN"]);
    let flight = flight.set("AIR_PACK_LH", 1.0).wait(120.0).set("AIR_PACK_LH", 0.0).wait(20.0);
    flight.lit(&["PACK_LH_OPEN"]).dark(&["PACK_LH_OVHT"]);
}

/// Page 222.
#[test]
fn without_the_avionics_fan_the_flow_goes_high() {
    let flight = Flight::cruise();
    let normal = flight.value("PACK_LH_FLOW") + flight.value("PACK_RH_FLOW");
    let flight = flight.breaks("FAN_AVIONIC").lit(&["AIR_AVIONIC_FAN_FAIL"]).set("AIR_AVIONIC_FAN", 1.0);
    let flight = flight.dark(&["AIR_AVIONIC_FAN_FAIL"]).set("AIR_FLOW_MODE", 1.0).wait(30.0);
    assert!(flight.value("PACK_LH_FLOW") + flight.value("PACK_RH_FLOW") > normal * 1.05);
}

/// The aircraft has gone down to 10,000 ft.
fn descended(flight: Flight) -> Flight {
    flight.set("PRESSURE ALTITUDE", 10_000.0).set("AMBIENT PRESSURE", 696.8).wait(300.0)
}

/// Pages 220 and 221: the masks fall, the pilots breathe from theirs, and at 10,000 ft all of them can be taken off.
#[test]
fn a_rapid_decompression_ends_at_ten_thousand_feet() {
    let flight = Flight::cruise().breaks("HULL").wait(120.0);
    let flight = flight.lit(&["WARN_CAB_ALT_CAB_ALT", "OXY_PAX_FLOW", "OXY_MASKS_OUT"]);
    let flight = descended(flight.set("MIC_MASK_L", 0.0).set("MIC_MASK_R", 0.0));
    let flight = flight.dark(&["OXY_PAX_FLOW", "WARN_OXYGEN_OXYGEN"]).lit(&["OXY_MASKS_OUT"]);
    // the pilots alone go on breathing, until they speak through their microphones again
    let before = flight.value("OXY_PERCENT");
    let flight = flight.wait(600.0).below("OXY_PERCENT", before - 0.1);
    let flight = flight.set("MIC_MASK_L", 1.0).set("MIC_MASK_R", 1.0);
    let before = flight.value("OXY_PERCENT");
    assert_eq!(flight.wait(600.0).value("OXY_PERCENT"), before);
}

/// Page 218: the masks do not fall by themselves, DROP-OUT at MAN lets them.
#[test]
fn masks_that_do_not_fall_are_dropped_by_hand() {
    let flight = Flight::cruise().breaks("MASK_SWITCH").breaks("HULL").wait(120.0);
    let flight = flight.lit(&["WARN_CAB_ALT_CAB_ALT"]).dark(&["OXY_PAX_FLOW", "OXY_MASKS_OUT"]);
    flight.set("OXY_DROP_OUT", 1.0).wait(1.0).lit(&["OXY_PAX_FLOW", "OXY_MASKS_OUT"]);
}

/// Pages 220 and 232: under 80 % the message, under 20 % the red word. PAX SUPPLY at OFF keeps the rest for the pilots.
#[test]
fn a_bottle_that_runs_empty_is_kept_for_the_pilots() {
    let flight = Flight::cruise().breaks("OXYGEN_LEAK").wait(600.0).lit(&["OXY_QTY_LOW"]).dark(&["OXY_CREW_LOW"]);
    flight.wait(1_200.0).lit(&["OXY_CREW_LOW", "WARN_OXYGEN_OXYGEN"]);
    let flight = Flight::cruise().breaks("HULL").wait(180.0).set("OXY_PAX_SUPPLY", 1.0).wait(1.0);
    let flight = flight.dark(&["OXY_PAX_FLOW"]);
    let before = flight.value("OXY_PERCENT");
    assert_eq!(flight.wait(60.0).value("OXY_PERCENT"), before);
}

/// Page 230.
#[test]
fn without_the_screens_fan_the_flow_goes_high_too() {
    let flight = Flight::cruise().breaks("FAN_EFIS").lit(&["AIR_EFIS_FAN_FAIL"]);
    let normal = flight.value("PACK_LH_FLOW") + flight.value("PACK_RH_FLOW");
    let flight = flight.set("AIR_EFIS_FAN", 1.0).dark(&["AIR_EFIS_FAN_FAIL"]).set("AIR_FLOW_MODE", 1.0).wait(30.0);
    assert!(flight.value("PACK_LH_FLOW") + flight.value("PACK_RH_FLOW") > normal * 1.05);
}
