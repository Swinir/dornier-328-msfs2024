//! Power for what has no circuit in the core: the lit words of the buttons and the lettering. From the list of circuit
//! breakers, AOM volume 2, PDF page 293; that the words hang on the dimmer is in the training manual, chapter 24. The
//! screens ask for their buses by themselves: avionics/src/kit/supply.ts.
use do328_core::electrics::{Bus, Electrics, breakers::Pulled};
use do328_core::power::DARK;

use crate::vars::{Own, Vars};

/// Volts under which nothing shines, as for the screens.
pub const LEAST: f64 = DARK;

/// What is fed, and from which buses, each with its breaker.
const FEEDS: [(&str, &[(Bus, &str)]); 5] = [
    ("WARN_PANEL", &[(Bus::Bus1, "C8"), (Bus::Essential, "C9")]),
    ("DIMMER", &[(Bus::Bus2, "V5"), (Bus::Bus1, "D3")]),
    ("STBY_LETTERS", &[(Bus::Emergency, "A3")]),
    // the two lamps on the nose leg share the simulator's one taxi circuit (lines.rs), so each asks for its own feed
    ("TAXI_LH", &[(Bus::Extra1, "K2")]),
    ("TAXI_RH", &[(Bus::Extra2, "Q3")]),
];

/// The results, `L:DO328_POWER_<NAME>`, 1 or 0.
pub struct Supplies {
    feeds: [Own; FEEDS.len()],
    hot: Own,
    hot_volts: Own,
    hot_lamp: Own,
}

impl Supplies {
    /// Makes them.
    pub fn new(vars: &mut impl Vars) -> Self {
        Supplies {
            feeds: FEEDS.map(|(name, _)| vars.own(&format!("DO328_POWER_{name}"))),
            hot: vars.own("DO328_COM1_HOT"),
            hot_volts: vars.own("DO328_DC_COM1_HOT_VOLTS"),
            hot_lamp: vars.own("DO328_POWER_COM1_HOT"),
        }
    }

    /// Sends which of them have power.
    pub fn send(&self, vars: &mut impl Vars, now: &Electrics, pulled: &Pulled) {
        for ((_, feeds), result) in FEEDS.iter().zip(self.feeds) {
            let fed = feeds.iter().any(|&(bus, breaker)| now.at(bus) >= LEAST && !pulled.has(breaker));
            vars.set_own(result, f64::from(u8::from(fed)));
        }
        // the button COM 1 HOT, AOM volume 2, PDF page 188: battery 2 feeds the clearance head whatever is switched on,
        // and COM 1 and the first officer's audio panel (radios.rs)
        let hot = if vars.own_value(self.hot) > 0.5 { now.at(Bus::Hot2) } else { 0.0 };
        vars.set_own(self.hot_volts, hot);
        // its word HOT has to show on a dark aircraft that the button drains battery 2, so it shines by that too:
        // estimate
        let dimmed =
            FEEDS.iter().zip(self.feeds).any(|((name, _), own)| *name == "DIMMER" && vars.own_value(own) > 0.5);
        vars.set_own(self.hot_lamp, f64::from(u8::from(dimmed || hot >= LEAST)));
    }
}
