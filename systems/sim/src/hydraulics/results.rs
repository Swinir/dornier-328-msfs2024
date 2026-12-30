//! What the hydraulics tell the screens and the lamps, as variables of ours: `L:DO328_HYD_PSI`.
use do328_core::hydraulics::{Hydraulics, flaps, levels, pumps::Reason};

/// Every result with its name behind `DO328_`, always in the same order.
pub fn results(now: &Hydraulics) -> Vec<(&'static str, f64)> {
    let is = |state: bool| f64::from(u8::from(state));
    let (notes, share) = (&now.notes, |litres: f64, i: usize| (litres / levels::FULL[i] * 100.0).min(100.0));
    vec![
        ("HYD_PSI", now.gauges[0]),
        ("HYD_BRAKE_PSI", now.gauges[1]),
        ("HYD_PARK_PSI", now.brakes.park.psi()),
        ("HYD_HEAT", now.heat),
        ("HYD_MAIN_LEVEL", share(now.levels.main, 0)),
        ("HYD_STBY_LEVEL", share(now.levels.standby, 1)),
        ("HYD_AUX_LEVEL", share(now.levels.aux, 2)),
        ("HYD_MAIN_RUNS", is(now.pumps.turning())),
        // 0 stands, 1 on demand, 2 by hand or ROLL, 3 for a low level
        (
            "HYD_STBY_RUNS",
            match now.pumps.standby {
                Reason::Off => 0.0,
                Reason::Demand => 1.0,
                Reason::Manual => 2.0,
                Reason::Level => 3.0,
            },
        ),
        ("HYD_ROLL_ONLY", is(now.roll_only)),
        ("HYD_SENSING_OPEN", is(now.sensing)),
        ("SPOILER_L", now.spoilers[0] / flaps::SPOILER * 100.0),
        ("SPOILER_R", now.spoilers[1] / flaps::SPOILER * 100.0),
        ("HYD_ACCU_LOW", is(notes.accumulator_low)),
        ("HYD_COVER_OPEN", is(notes.cover_open)),
        ("HYD_AUX_QTY_FAIL", is(notes.quantity_failed[1])),
        ("HYD_AUX_QTY_LOW", is(notes.quantity_low[1])),
        ("HYD_MAIN_QTY_FAIL", is(notes.quantity_failed[0])),
        ("HYD_MAIN_QTY_LOW", is(notes.quantity_low[0])),
        ("HYD_MAIN_PMP_FAIL", is(notes.pump_failed)),
        ("HYD_MAIN_PMP_INOP", is(notes.pump_off)),
        ("HYD_PRSS_HIGH", is(notes.pressure_high)),
        ("HYD_PRSS_LOW", is(notes.pressure_low)),
        ("HYD_STBY_FAIL", is(notes.standby_failed)),
        ("HYD_STBY_OFF", is(notes.standby_off)),
        ("HYD_BRAKES_LOW", is(notes.brakes_low)),
        ("HYD_PROXI_FAILED", notes.switches as f64),
        ("GEAR_UPLOCK_FAIL", is(notes.uplock)),
        ("ANTI_SKID_FAIL", is(now.brakes.skid_failed)),
        ("ANTI_SKID_INOP", is(now.brakes.skid_off)),
        ("NWS_FAIL", is(now.gear.steering_failed)),
        ("FLAP_CTRL_FAIL", is(now.flaps.failed)),
        ("FLAP_ASYM", is(now.flaps.apart)),
        // for the tablet: the pressures as they are, also when the gauges have no power, and what the oil moves
        ("HYD_LINE_PSI", now.line.psi()),
        ("HYD_GEAR_PSI", now.main.psi()),
        ("HYD_NORMAL_PSI", now.brakes.normal.psi()),
        ("HYD_FLAP_LH", now.flaps.at[0]),
        ("HYD_FLAP_RH", now.flaps.at[1]),
        ("HYD_LEG_NOSE", now.gear.at[0] * 100.0),
        ("HYD_LEG_LH", now.gear.at[1] * 100.0),
        ("HYD_LEG_RH", now.gear.at[2] * 100.0),
        ("HYD_STEERING", now.gear.steering * 100.0),
    ]
}
