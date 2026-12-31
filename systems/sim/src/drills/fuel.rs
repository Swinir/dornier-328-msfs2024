//! Chapter 7. The pages are those of the PDF.
use super::Flight;

/// Page 140.
#[test]
fn the_electric_pump_stands_in_for_the_jet_pump() {
    let flight = Flight::cruise().breaks("JETPMP_LH").lit(&["FUEL_JETPMP_LH_FAIL", "FUEL_ELPMP_LH_RUNS"]);
    let flight = flight.dark(&["FUEL_PRSS_LOW_LH"]).set("FUEL_ELPMP_LH", 1.0).set("FUEL_JETPMP_LH", 1.0).wait(5.0);
    flight.lit(&["FUEL_ELPMP_LH_RUNS"]).dark(&["FUEL_PRSS_LOW_LH", "FUEL_JETPMP_LH_FAIL"]);
}

/// Page 146: the automatic part is cycled; when that does not help, ELPMP goes on by hand.
#[test]
fn the_automatic_of_the_electric_pump_is_reset_or_done_by_hand() {
    let flight = Flight::cruise().breaks("JETPMP_LH").trips("ELPMP_AUTO_LH").lit(&["FUEL_ELPMP_AUTO_LH_FAIL"]);
    let flight = flight.dark(&["FUEL_ELPMP_LH_RUNS"]);
    let flight = flight.set("FUEL_ELPMP_AUTO_LH", 1.0).set("FUEL_ELPMP_AUTO_LH", 0.0).wait(5.0);
    let flight = flight.dark(&["FUEL_ELPMP_AUTO_LH_FAIL"]).lit(&["FUEL_ELPMP_LH_RUNS"]);
    let flight = flight.breaks("ELPMP_AUTO_LH").set("FUEL_ELPMP_AUTO_LH", 1.0).set("FUEL_ELPMP_AUTO_LH", 0.0).wait(5.0);
    let flight = flight.dark(&["FUEL_ELPMP_LH_RUNS"]).set("FUEL_ELPMP_LH", 1.0).wait(5.0);
    flight.lit(&["FUEL_ELPMP_LH_RUNS"]).dark(&["FUEL_PRSS_LOW_LH"]);
}

/// Page 151: the selector goes to the side whose engine is to drink from the other one.
#[test]
fn the_crossfeed_takes_from_the_fuller_side() {
    let flight = Flight::cruise().set("ENG FUEL FLOW PPH:1", 600.0).set("ENG FUEL FLOW PPH:2", 600.0);
    let flight = flight.set("FUEL_XFEED", 0.0).wait(15.0).lit(&["FUEL_XFEED_FLOW_LEVEL"]);
    let flight = flight.dark(&["FUEL_PRSS_LOW_LH", "FUEL_PRSS_LOW_RH", "FUEL_XFEED_FAIL"]);
    flight.set("FUEL_XFEED", 1.0).wait(15.0).dark(&["FUEL_XFEED_FLOW_LEVEL", "FUEL_XFEED_FAIL"]);
}

/// Page 139: the valve does not shut; off and on again resets it.
#[test]
fn the_crossfeed_valve_is_reset_by_its_selector() {
    for (value, left) in [(2.0, false), (1.0, true)] {
        let flight = Flight::cruise().set("FUEL_XFEED", 0.0).wait(15.0).set("FAIL_FUEL_XFEED", value);
        let flight = flight.set("FUEL_XFEED", 1.0).wait(15.0).lit(&["FUEL_XFEED_FAIL", "FUEL_XFEED_FLOW_LEVEL"]);
        let flight = flight.set("FUEL_XFEED", 0.0).wait(5.0).set("FUEL_XFEED", 1.0).wait(15.0);
        assert_eq!(flight.value("FUEL_XFEED_FAIL") > 0.5, left);
    }
}

/// Page 156: a leak at the engine ends with the fuel shut-off valve, one in the wing does not.
#[test]
fn an_engine_shut_down_ends_its_leak() {
    let lost = |fault: &str| {
        let flight = Flight::cruise().breaks(fault).set("CONDITION_L", 0.0).wait(10.0);
        let tanks = |flight: &Flight| (1..=6).map(|n| tank(flight, n)).sum::<f64>();
        let before = tanks(&flight);
        before - tanks(&flight.wait(60.0))
    };
    assert!(lost("FUEL_LEAK_ENG_LH") < 0.5 && lost("FUEL_LEAK_WING_LH") > 3.0);
}

fn tank(flight: &Flight, n: i32) -> f64 {
    flight.0.sim.given[&format!("FUELSYSTEM TANK QUANTITY:{n}")]
}
