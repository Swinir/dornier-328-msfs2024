//! What the fuel system tells the simulator, as variables of ours, `L:DO328_FUEL_...`: values and conditions for the
//! screens, and the lit words of the buttons, as `data/model-behaviours.json` names them.
use do328_core::engines::gauges::flow;
use do328_core::fuel::{Fuel, Inputs, gauge::Shown, signals::Signals};

use super::reads::POUNDS;
use crate::reads::SIDES;

/// Every result with its name, always in the same order.
pub fn results(now: &Fuel, inputs: &Inputs) -> Vec<(String, f64)> {
    let is = |state: bool| f64::from(u8::from(state));
    let Signals {
        electric_fail,
        automatic_fail,
        jet_fail,
        electric_on,
        jet_on,
        electric_stays,
        jet_stays,
        crossfeed_open,
        crossfeed_fail,
        pressure_low,
        shut_off_open,
        shut_off_fail,
        level_low,
        feeder_low,
        low_fail,
        slow,
        quantity_fail,
        quantity_inexact,
        dirty,
        transfer,
        filter,
        lp_filter,
        panel_open,
    } = now.signals(inputs);
    let mut all = Vec::new();
    for (i, side) in SIDES.into_iter().enumerate() {
        let gauge = &now.gauges[i];
        let shown = match gauge.shown {
            Shown::Gauged => 0.0,
            Shown::Calculated => 1.0,
            Shown::Nothing => 2.0,
        };
        all.extend([
            (format!("QTY_{side}_LB"), gauge.pounds),
            (format!("QTY_{side}_KG"), gauge.pounds / POUNDS),
            (format!("QTY_{side}_SHOWN"), shown),
            (format!("QTY_{side}_FAIL"), is(quantity_fail[i])),
            (format!("QTY_{side}_ACCUR"), is(quantity_inexact[i])),
            (format!("CONTAMIN_{side}"), is(dirty[i])),
            (format!("PRSS_{side}"), now.inlet[i]),
            (format!("PRSS_LOW_{side}"), is(pressure_low[i])),
            (format!("ELPMP_{side}_PRSS"), now.electrics[i]),
            (format!("ELPMP_{side}_RUNS"), is(now.runs[i])),
            (format!("ELPMP_{side}_FAIL"), is(electric_fail[i])),
            (format!("ELPMP_{side}_XFEED"), is(electric_on[i])),
            (format!("ELPMP_{side}_STAYS"), is(electric_stays[i])),
            (format!("JETPMP_{side}_STAYS"), is(jet_stays[i])),
            (format!("ELPMP_AUTO_{side}_FAIL"), is(automatic_fail[i])),
            (format!("JETPMP_{side}_PRSS"), now.jets[i]),
            (format!("JETPMP_{side}_FAIL"), is(jet_fail[i])),
            (format!("JETPMP_{side}_XFEED"), is(jet_on[i])),
            (format!("FLOW_{side}_BAR"), is(shut_off_open[i])),
            (format!("FLOW_{side}_LEVEL"), is(!shut_off_open[i])),
            (format!("SOV_{side}_FAIL"), is(shut_off_fail[i])),
            (format!("LEVEL_LOW_{side}"), is(level_low[i])),
            (format!("FEEDER_LOW_{side}"), is(feeder_low[i])),
            (format!("LOW_{side}_FAIL"), is(low_fail[i])),
            (format!("TRANSFER_{side}"), is(transfer[i])),
            (format!("FILTER_{side}"), is(filter[i])),
            (format!("LP_FILTER_{side}"), is(lp_filter[i])),
            (format!("TANK_{side}_TEMP"), now.tank_heat[i]),
            (format!("FEED_{side}_TEMP"), now.feed_heat[i]),
            (format!("REFUEL_{side}_OPEN"), is(now.refuel.valves[i].passes())),
            (format!("REFUEL_{side}_HIGH"), is(now.refuel.full[i])),
            // for the tablet: what is in each tank, whatever the gauges say
            (format!("TANK_{side}_INNER_KG"), inputs.tanks[i][0] / POUNDS),
            (format!("TANK_{side}_OUTER_KG"), inputs.tanks[i][1] / POUNDS),
            (format!("TANK_{side}_FEEDER_KG"), inputs.tanks[i][2] / POUNDS),
            (format!("PIPE_{side}_PSI"), now.pipes[i]),
            // as the gauges show it, for the screens too
            (format!("BURN_{side}_PPH"), flow(i, inputs.flow[i])),
            (format!("BURN_{side}_KGH"), flow(i, inputs.flow[i]) / POUNDS),
        ]);
    }
    all.extend([
        ("XFEED_FLOW_LEVEL".into(), is(crossfeed_open)),
        ("XFEED_FLOW_BAR".into(), is(!crossfeed_open)),
        ("XFEED_FAIL".into(), is(crossfeed_fail)),
        // 225 KIAS and Mach 0.49 are then the most: systems/core/src/warnings.rs
        ("VMO_LOW".into(), is(slow)),
        ("CONN_VLV".into(), is(panel_open)),
        ("PRESEL_KG".into(), now.refuel.chosen / POUNDS),
    ]);
    all
}
