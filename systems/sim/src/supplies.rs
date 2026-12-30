//! Power for what has no circuit in the core: the lit words of the buttons and the lettering. From the list of circuit
//! breakers, AOM volume 2, PDF page 293; that the words hang on the dimmer is in the training manual, chapter 24. The
//! screens ask for their buses by themselves: avionics/src/kit/supply.ts.
use do328_core::electrics::{Bus, Electrics, breakers::Pulled};

use crate::vars::{Own, Vars};

/// Volts under which nothing shines, as for the screens: an estimate.
pub const LEAST: f64 = 12.0;

/// What is fed, and from which buses, each with its breaker. V5 is on the wall behind the seats, which the 3D model has
/// as one piece, so nobody can pull it.
const FEEDS: [(&str, &[(Bus, &str)]); 3] = [
    ("WARN_PANEL", &[(Bus::Bus1, "C8"), (Bus::Essential, "C9")]),
    ("DIMMER", &[(Bus::Bus2, "V5"), (Bus::Bus1, "D3")]),
    ("STBY_LETTERS", &[(Bus::Emergency, "A3")]),
];

/// The results, `L:DO328_POWER_<NAME>`, 1 or 0.
pub struct Supplies {
    feeds: [Own; FEEDS.len()],
    hot: Own,
    hot_volts: Own,
}

impl Supplies {
    /// Makes them.
    pub fn new(vars: &mut impl Vars) -> Self {
        Supplies {
            feeds: FEEDS.map(|(name, _)| vars.own(&format!("DO328_POWER_{name}"))),
            hot: vars.own("DO328_COM1_HOT"),
            hot_volts: vars.own("DO328_DC_COM1_HOT_VOLTS"),
        }
    }

    /// Sends which of them have power.
    pub fn send(&self, vars: &mut impl Vars, now: &Electrics, pulled: &Pulled) {
        for ((_, feeds), result) in FEEDS.iter().zip(self.feeds) {
            let fed = feeds.iter().any(|&(bus, breaker)| now.at(bus) >= LEAST && !pulled.has(breaker));
            vars.set_own(result, f64::from(u8::from(fed)));
        }
        // the button COM 1 HOT, AOM volume 2, PDF page 188: battery 2 feeds the clearance head whatever is switched on.
        // The radio itself and the audio panel have no circuit of ours
        let hot = if vars.own_value(self.hot) > 0.5 { now.at(Bus::Hot2) } else { 0.0 };
        vars.set_own(self.hot_volts, hot);
    }
}
