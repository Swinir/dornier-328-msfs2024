//! A starter/generator with its control unit (GCU). Ratings: training manual, chapter 24-31. What the control unit
//! does: operating manual volume 2, section 06-04-01.
use crate::network::Source;

/// The regulated voltage.
const VOLTS: f64 = 28.5;
/// The voltage of one whose regulator has failed. Estimate.
const RUNAWAY: f64 = 34.0;
/// Volts at which the control unit takes it off the bus. The page on the screen calls 32 V too high.
const TOO_HIGH: f64 = 32.0;
/// Ohms that share the load between two on one bus. Estimate.
const OHMS: f64 = 0.001;
/// Amperes it may give for ever; 600 A for two minutes and 800 A for eight seconds are allowed.
const RATED: f64 = 400.0;
const MOST: f64 = 800.0;
/// Percent of the gas generator's speed at which it is connected: 7,380 rpm of 12,000.
const JOINS: f64 = 61.5;
/// Percent at which it leaves again. Estimate.
const LEAVES: f64 = 58.0;
/// Percent at which the start is over: 5,400 rpm of 12,000, and 45 in the operating manual.
const STARTED: f64 = 45.0;
/// As a starter: 1,700 A at 28 V when it stands still, and volts of its own for each percent of speed. The second is an
/// estimate.
const STARTER_OHMS: f64 = 28.0 / 1700.0;
const BACK: f64 = 0.38;

/// One of the two.
#[derive(Debug, Default, Clone)]
pub struct Generator {
    /// Its line relay is closed and it feeds its main bus.
    pub online: bool,
    /// It turns its engine.
    pub starting: bool,
    /// The control unit has taken it off after a fault; the button out resets it.
    pub tripped: bool,
    /// Amperes it gives; less than 0 while it starts its engine.
    pub amps: f64,
    fast: bool,
    strain: f64,
}

/// What it is told, and what has befallen it.
#[derive(Debug, Clone, Copy)]
pub struct Orders {
    /// Its button is in and nothing forbids it.
    pub wanted: bool,
    /// The start button's order.
    pub start: bool,
    /// Percent of the gas generator's speed.
    pub speed: f64,
    /// It gives nothing.
    pub dead: bool,
    /// Its voltage runs up.
    pub runaway: bool,
    /// Its main bus may be fed.
    pub allowed: bool,
}

impl Generator {
    /// Decides on its relay for the next step.
    pub fn decide(&mut self, orders: Orders, volts: f64, seconds: f64) {
        self.starting = orders.start && orders.speed < STARTED && !orders.dead;
        self.fast = orders.speed >= if self.fast { LEAVES } else { JOINS };
        if !orders.wanted {
            (self.tripped, self.strain) = (false, 0.0);
        }
        // 600 A for two minutes, 800 A for eight seconds
        let over = (self.amps - RATED) / 200.0;
        self.strain = if over > 0.05 { self.strain + seconds / 120.0 * 15f64.powf(over - 1.0) } else { 0.0 };
        let broken = orders.dead && self.fast || self.online && volts > TOO_HIGH || self.strain >= 1.0;
        self.tripped |= orders.wanted && broken;
        self.online = orders.wanted && orders.allowed && self.fast && !self.starting && !self.tripped && !orders.dead;
    }

    /// Its part in the circuit.
    pub fn source(&self, at: usize, orders: Orders) -> Option<Source> {
        let nothing = (f64::NEG_INFINITY, f64::INFINITY);
        if self.starting {
            let take = orders.speed * BACK;
            return Some(Source { at, give: nothing.0, take, conductance: 1.0 / STARTER_OHMS, most: MOST });
        }
        let give = if orders.runaway { RUNAWAY } else { VOLTS };
        self.online.then_some(Source { at, give, take: nothing.1, conductance: 1.0 / OHMS, most: MOST })
    }
}
