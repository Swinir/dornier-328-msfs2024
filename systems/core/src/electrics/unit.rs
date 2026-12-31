//! The starter/generator of the auxiliary power unit. The manuals tell its button and its two messages (QRH, PDF pages
//! 56 and 58) and its breakers, but not where it hangs. That it starts from DC main bus 2 is an estimate, from its
//! breakers, which are all on bus 2.
use super::control::Control;
use super::generator::{Generator, Kind, Orders};
use super::{Inputs, breakers};
use crate::faults::{Fault, Faults};

/// Joins its bus when the turbine is ready. The starter is a small one, and as a generator it holds its current down
/// while it helps to start an engine. All estimates but the 400 A for ever, which are in the data sheet.
const KIND: Kind = Kind { joins: 95.0, leaves: 90.0, started: 50.0, ohms: 28.0 / 600.0, back: 0.40, most: 600.0 };
/// Seconds in which it gets too hot with its fault, and cools down off its bus. Estimate.
const WARMS: f64 = 30.0;

/// Its button, and what the turbine tells it.
#[derive(Debug, Default, Clone)]
pub struct Switches {
    /// MASTER is in: the breakers of row Y carry their load.
    pub on: bool,
    /// GEN-APU is in.
    pub generator: bool,
    /// The turbine shuts down, and its control has taken the load off.
    pub stops: bool,
    /// The control asks for the starter.
    pub start: bool,
    /// The fire button cuts it off: QRH, PDF page 54.
    pub fire: bool,
    /// Percent of the turbine's speed.
    pub speed: f64,
}

/// Its state.
#[derive(Debug, Clone)]
pub struct Unit {
    /// The machine.
    pub generator: Generator,
    /// The main bus that it feeds: 0 or 1.
    pub side: usize,
    /// It is too hot: APU GEN OVHT.
    pub overheat: bool,
    heat: f64,
}

impl Default for Unit {
    fn default() -> Self {
        Unit { generator: Generator::default(), side: 1, overheat: false, heat: 0.0 }
    }
}

impl Unit {
    /// Its orders. An estimate, for no manual tells its place in the line: ground power goes first, then the engines'
    /// generators. It takes a main bus that has none of them, and both when no engine gives anything.
    pub(super) fn orders(&mut self, inputs: &Inputs, faults: Faults, engines: [bool; 2], relays: &Control) -> Orders {
        let joined = inputs.tie && (engines[0] || engines[1]);
        let free = [0, 1].map(|i| !engines[i] && !relays.isolated[i] && !joined);
        if !free[self.side] && free[1 - self.side] {
            self.side = 1 - self.side;
        }
        let unit = &inputs.unit;
        Orders {
            kind: KIND,
            wanted: unit.generator && !inputs.pulled.has(breakers::UNIT_REGULATOR),
            start: unit.start && !inputs.pulled.has(breakers::UNIT_START),
            speed: unit.speed,
            dead: faults.has(Fault::ApuGenerator) || unit.fire,
            runaway: false,
            allowed: !relays.external && !unit.stops && free[self.side],
            trips: relays.trips[0],
        }
    }

    /// The main bus of the machine: as a starter it always hangs on the second.
    pub(super) fn at(&self) -> usize {
        if self.generator.starting { 1 } else { self.side }
    }

    pub(super) fn warm(&mut self, faults: Faults, seconds: f64) {
        let hot = f64::from(u8::from(self.generator.online && faults.has(Fault::ApuGeneratorHeat)));
        self.heat = (self.heat + (hot * 2.0 - 1.0) * seconds / WARMS).clamp(0.0, 1.0);
        self.overheat = self.heat >= if self.overheat { 0.5 } else { 1.0 };
    }
}
