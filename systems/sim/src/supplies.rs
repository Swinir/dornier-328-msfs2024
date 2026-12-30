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
pub struct Supplies([Own; FEEDS.len()]);

impl Supplies {
    /// Makes them.
    pub fn new(vars: &mut impl Vars) -> Self {
        Supplies(FEEDS.map(|(name, _)| vars.own(&format!("DO328_POWER_{name}"))))
    }

    /// Sends which of them have power.
    pub fn send(&self, vars: &mut impl Vars, now: &Electrics, pulled: &Pulled) {
        for ((_, feeds), result) in FEEDS.iter().zip(self.0) {
            let fed = feeds.iter().any(|&(bus, breaker)| now.at(bus) >= LEAST && !pulled.has(breaker));
            vars.set_own(result, f64::from(u8::from(fed)));
        }
    }
}
