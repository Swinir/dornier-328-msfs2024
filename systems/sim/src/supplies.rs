//! Power for what has no circuit in the core: the lit words of the buttons and the lettering. From the list of circuit
//! breakers, AOM volume 2, PDF page 293; that the words hang on the dimmer is in the training manual, chapter 24. The
//! screens ask for their buses by themselves: avionics/src/kit/supply.ts.
use do328_core::electrics::{Bus, Electrics};

use crate::vars::{Own, Vars};

/// Volts under which nothing shines, as for the screens: an estimate.
const LEAST: f64 = 12.0;

/// What is fed, and from which buses, each with its breaker on the overhead panel. One without is on the wall behind
/// the seats, which the 3D model has as one piece.
const FEEDS: [(&str, &[(Bus, &str)]); 3] = [
    ("WARN_PANEL", &[(Bus::Bus1, "C08"), (Bus::Essential, "C09")]),
    ("DIMMER", &[(Bus::Bus2, ""), (Bus::Bus1, "D03")]),
    ("STBY_LETTERS", &[(Bus::Emergency, "A03")]),
];

type Feed = (Bus, Option<Own>);

/// The breakers that are read and the results, `L:DO328_POWER_<NAME>`, 1 or 0.
pub struct Supplies(Vec<(Vec<Feed>, Own)>);

impl Supplies {
    /// Finds and makes them.
    pub fn new(vars: &mut impl Vars) -> Self {
        let mut breaker = |name: &str| (!name.is_empty()).then(|| vars.own(&format!("DO328_BREAKER_{name}")));
        let feeds = FEEDS.map(|(_, feeds)| feeds.iter().map(|&(bus, name)| (bus, breaker(name))).collect());
        let results = FEEDS.map(|(name, _)| vars.own(&format!("DO328_POWER_{name}")));
        Supplies(feeds.into_iter().zip(results).collect())
    }

    /// Sends which of them have power. A breaker is 1 when it is pulled.
    pub fn send(&self, vars: &mut impl Vars, now: &Electrics) {
        for (feeds, result) in &self.0 {
            let fed = feeds.iter().any(|&(bus, breaker)| {
                now.at(bus) >= LEAST && breaker.is_none_or(|breaker| vars.own_value(breaker) < 0.5)
            });
            vars.set_own(*result, f64::from(u8::from(fed)));
        }
    }
}
