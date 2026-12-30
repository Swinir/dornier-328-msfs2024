//! The amperes on the ways between the parts, for whoever shows the state of the electrics. Nothing here decides
//! anything: the figures are what the circuit's solution of the last step gave.
use super::ac::Alternating;
use super::{BUSES, INVERTERS, loads};
use crate::network::Solved;

/// Amperes, by part.
#[derive(Debug, Default, Clone)]
pub struct Flows {
    /// From the ground unit.
    pub external: f64,
    /// From the transformer rectifier unit into the essential bus.
    pub rectifier: f64,
    /// Through the relay between the main buses, from 1 to 2; less than 0 the other way.
    pub tie: f64,
    /// Through the fuses: DC bus 1 and 2, non essential bus 1 and 2, essential bus.
    pub fuses: [f64; 5],
    /// What the consumers on each bus take, by [`super::Bus`], the inverters and a short circuit too.
    pub loads: [f64; BUSES],
    /// Into each inverter.
    pub inverters: [f64; 2],
    /// Out of the emergency power packs of the emergency and the backup bus; less than 0 while they are charged.
    pub packs: [f64; 2],
}

/// The numbers of the parts in the circuit of one step, for those that were in it.
#[derive(Debug, Default)]
pub(super) struct Places {
    pub external: Option<usize>,
    pub rectifier: Option<usize>,
    pub tie: Option<usize>,
    pub fuses: [Option<usize>; 5],
    pub packs: [Option<usize>; 2],
}

/// The amperes at 28 V of an inverter: all buses hang on it, or half of them while the other runs too.
pub(super) fn inverter(ac: &Alternating, i: usize) -> f64 {
    match ac.inverters {
        [true, true] => loads::INVERTER / 2.0,
        runs => f64::from(u8::from(runs[i])) * loads::INVERTER,
    }
}

impl Flows {
    /// Reads them from the solution.
    pub(super) fn read(now: &Solved<BUSES>, places: &Places, ac: &Alternating) -> Self {
        let source = |place: Option<usize>| place.map_or(0.0, |number| now.sources[number]);
        let link = |place: Option<usize>| place.map_or(0.0, |number| now.links[number]);
        Flows {
            external: source(places.external),
            rectifier: source(places.rectifier),
            tie: link(places.tie),
            fuses: places.fuses.map(link),
            loads: now.loads,
            inverters: [0, 1].map(|i| inverter(ac, i) / loads::AT * now.volts[INVERTERS[i] as usize]),
            packs: places.packs.map(source),
        }
    }
}
