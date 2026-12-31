//! What the electrics tell the simulator, as variables of ours: values for the screens, `L:DO328_DC_ESS_VOLTS`, and the
//! lit words of the buttons, `L:DO328_<BUTTON>_<WORD>`, as `data/model-behaviours.json` reads them.
use do328_core::electrics::{Bus, Electrics, Inputs, lights::Lights};

use crate::reads::SIDES;
use crate::vars::{Own, Vars};

/// The direct current buses, as the names of variables call them.
pub const BUSES: [(Bus, &str); 12] = [
    (Bus::Hot1, "HOT_1"),
    (Bus::Hot2, "HOT_2"),
    (Bus::Main1, "MAIN_1"),
    (Bus::Main2, "MAIN_2"),
    (Bus::Bus1, "BUS_1"),
    (Bus::Bus2, "BUS_2"),
    (Bus::Extra1, "NON_ESS_1"),
    (Bus::Extra2, "NON_ESS_2"),
    (Bus::Essential, "ESS"),
    (Bus::Emergency, "EMERG"),
    (Bus::Backup, "BACKUP"),
    (Bus::Hydraulic, "HYD_SUB"),
];

/// The variables that the electrics write, in the order of [`results`].
pub struct Writes(Vec<Own>);

impl Writes {
    /// Makes them.
    pub fn new(vars: &mut impl Vars) -> Self {
        let names = results(&Electrics::default(), &Inputs::default());
        Writes(names.iter().map(|(name, _)| vars.own(&format!("DO328_{name}"))).collect())
    }

    /// Sends the state.
    pub fn send(&self, vars: &mut impl Vars, now: &Electrics, inputs: &Inputs) {
        for (&own, (_, value)) in self.0.iter().zip(results(now, inputs)) {
            vars.set_own(own, value);
        }
    }
}

/// Every result with its name, always in the same order.
fn results(now: &Electrics, inputs: &Inputs) -> Vec<(String, f64)> {
    let mut all: Vec<(String, f64)> =
        BUSES.iter().map(|&(bus, name)| (format!("DC_{name}_VOLTS"), now.at(bus))).collect();
    let is = |state: bool| f64::from(u8::from(state));
    // AOM volume 2, PDF page 286: it feeds the big screens while an engine starts on ground power
    let display = now.control.external && inputs.start.contains(&true);
    all.push(("DC_DISPLAY_VOLTS".into(), if display { now.at(Bus::Hot2) } else { 0.0 }));
    let Lights {
        generator_fail,
        generator_off,
        battery_fail,
        battery_off,
        overheat,
        extra_on,
        extra_off,
        external_ready,
        external_on,
        tie_closed,
        tie_open,
        alternator_fail,
        alternator_off,
        external_ac_ready,
        external_ac_on,
        tie_ac_closed,
        tie_ac_open,
        inverter_fail,
        inverter_off,
        unit_fail,
        unit_off,
        packs,
    } = now.lights(inputs);
    for (i, side) in SIDES.into_iter().enumerate() {
        let n = i + 1;
        let letter = &side[..1];
        all.extend([
            (format!("GEN_{side}_AMPS"), now.generators[i].amps),
            (format!("GEN_{side}_ONLINE"), is(now.generators[i].online)),
            (format!("GEN_{side}_HEAT"), now.generators[i].heat),
            (format!("GEN_{side}_OVHT"), is(now.generators[i].overheat)),
            (format!("BAT_{n}_AMPS"), now.amps[i]),
            (format!("BAT_{n}_CHARGE"), now.batteries[i].charge * 100.0),
            (format!("BAT_{n}_HEAT"), now.batteries[i].heat),
            (format!("BAT_{n}_CLOSED"), is(now.control.battery[i])),
            (format!("ALT_{side}_ONLINE"), is(now.ac.alternators[i])),
            (format!("ALT_{side}_HERTZ"), now.ac.hertz[i]),
            (format!("AC_BUS_{n}_VOLTS"), now.ac.buses[i]),
            (format!("INV_{n}_ONLINE"), is(now.ac.inverters[i])),
            (format!("INV_BUS_{n}_VOLTS"), now.ac.inverted[i]),
            (format!("INV_BUS_{n}_LOW_VOLTS"), now.ac.low[i]),
            (format!("ELEC_GEN_{side}_FAIL"), is(generator_fail[i])),
            (format!("ELEC_GEN_{side}_OFF"), is(generator_off[i])),
            (format!("ELEC_BAT_{n}_FAIL"), is(battery_fail[i])),
            (format!("ELEC_BAT_{n}_OFF"), is(battery_off[i])),
            (format!("WARN_{letter}_OIL_PRS_LOWER_BAT{n}_OVHT"), is(overheat[i])),
            (format!("ELEC_NON_ESS_{n}_BAR"), is(extra_on[i])),
            (format!("ELEC_NON_ESS_{n}_OFF"), is(extra_off[i])),
            (format!("ELEC_ALT_{side}_FAIL"), is(alternator_fail[i])),
            (format!("ELEC_ALT_{side}_OFF"), is(alternator_off[i])),
            (format!("ELEC_INV_{n}_FAIL"), is(inverter_fail[i])),
            (format!("ELEC_INV_{n}_OFF"), is(inverter_off[i])),
        ]);
    }
    let once = [
        // GEN-APU; what else there is of it stands in apu.rs
        ("ELEC_GEN_APU_FAIL", unit_fail),
        ("ELEC_GEN_APU_OFF", unit_off),
        ("TRU_ONLINE", now.ac.rectifier),
        ("TEST_BACKUP_LAMP", packs),
        ("ELEC_EXT_DC_AVAIL", external_ready),
        ("ELEC_EXT_DC_ON", external_on),
        ("ELEC_DC_TIE_LEVEL", tie_closed),
        ("ELEC_DC_TIE_BAR", tie_open),
        ("ELEC_EXT_AC_AVAIL", external_ac_ready),
        ("ELEC_EXT_AC_ON", external_ac_on),
        ("ELEC_AC_TIE_LEVEL", tie_ac_closed),
        ("ELEC_AC_TIE_BAR", tie_ac_open),
    ];
    all.extend(once.map(|(name, state)| (name.into(), is(state))));
    all
}
