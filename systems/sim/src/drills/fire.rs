//! Chapter 4, the cabin. The engines' fires have their drill in `fire/tests.rs`, the auxiliary power unit's in
//! `apu/tests.rs`.
use super::Flight;

/// Pages 70 and 76: the waste bin has an extinguisher of its own; FLOW MODE to HIGH and RECIRC to OFF clear the smoke.
#[test]
fn a_fire_in_the_lavatory_goes_out_and_its_smoke_is_blown_away() {
    let fire = || {
        let flight = Flight::cruise().trips("FIRE_LAV").wait(12.0).lit(&["SMOKE_LAV"]).dark(&["FIRE_LAV"]);
        let flight = flight.wait(12.0).lit(&["WARN_LAV_FIRE_LOWER_LAV_FIRE", "SOUND_FIRE_BELL", "MASTER_WARNING"]);
        flight.set("MASTER_PRESSED", 1.0).wait(1.0).dark(&["SOUND_FIRE_BELL", "MASTER_WARNING"])
    };
    let flight = fire().set("AIR_FLOW_MODE", 1.0).set("AIR_RECIRC", 1.0).wait(20.0);
    let flight = flight.dark(&["WARN_LAV_FIRE_LOWER_LAV_FIRE"]).lit(&["SMOKE_LAV"]);
    flight.wait(200.0).dark(&["SMOKE_LAV"]);
    fire().wait(220.0).lit(&["SMOKE_LAV"]);
}

/// Pages 68 and 77: smoke first, then the fire, whose word stays.
#[test]
fn a_fire_in_the_baggage_is_told_until_the_landing() {
    let flight = Flight::cruise().breaks("SMOKE_CARGO").wait(60.0).lit(&["SMOKE_CARGO"]);
    let flight = flight.dark(&["WARN_DOORS_LOWER_CARG_FIRE"]).breaks("FIRE_CARGO").wait(30.0);
    flight.lit(&["WARN_DOORS_LOWER_CARG_FIRE"]).wait(600.0).lit(&["WARN_DOORS_LOWER_CARG_FIRE"]);
    // page 77: a dead detector is only told
    let flight = Flight::cruise().breaks("SMOKE_CARGO_DET").lit(&["SMOKE_CARGO_FAIL"]).dark(&["SMOKE_LAV_FAIL"]);
    flight.breaks("FIRE_CARGO").wait(60.0).dark(&["SMOKE_CARGO", "WARN_DOORS_LOWER_CARG_FIRE"]);
}
