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
/// Degrees Celsius of the winding at which its warning comes, and goes: training manual, page 24-30.
const HOT: f64 = 165.5;
const COOL: f64 = 149.5;
/// Degrees of one that turns without a load, those that 400 A add, those of a blocked cooling, and the seconds in which
/// it gets there. Estimates, so that it stays below the warning at 400 A for ever and passes it somewhat above.
const IDLE: f64 = 60.0;
/// Percent of speed from which it counts as turning.
const TURNS: f64 = 20.0;
const LOADED: f64 = 90.0;
const BLOCKED: f64 = 130.0;
const WARMS: f64 = 300.0;

/// What differs between those of the engines and that of the auxiliary power unit.
#[derive(Debug, Clone, Copy)]
pub struct Kind {
    /// Percent of its turbine's speed at which it is connected.
    pub joins: f64,
    /// Percent at which it leaves again.
    pub leaves: f64,
    /// Percent at which the start is over.
    pub started: f64,
    /// Ohms of the starter.
    pub ohms: f64,
    /// Volts of its own that a starter has for each percent of speed.
    pub back: f64,
    /// The most amperes that it gives.
    pub most: f64,
}

/// Connected at 7,380 rpm of 12,000; the start is over at 5,400 rpm, and at 45 percent in the operating manual. The
/// starter takes 1,700 A at 28 V when it stands still. Where it leaves and its own volts are estimates.
pub const ENGINE: Kind = Kind { joins: 61.5, leaves: 58.0, started: 45.0, ohms: 28.0 / 1700.0, back: 0.38, most: MOST };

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
    /// Degrees Celsius of its winding.
    pub heat: f64,
    /// Too hot: L or R DC GEN OVHT.
    pub overheat: bool,
    fast: bool,
    strain: f64,
}

/// What it is told, and what has befallen it.
#[derive(Debug, Clone, Copy)]
pub struct Orders {
    /// Which machine it is.
    pub kind: Kind,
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
    /// Its protection switches it off, for a short circuit behind the tie.
    pub trips: bool,
}

impl Generator {
    /// Decides on its relay for the next step.
    pub fn decide(&mut self, orders: Orders, volts: f64, seconds: f64) {
        let kind = orders.kind;
        self.starting = orders.start && orders.speed < kind.started && !orders.dead;
        self.fast = orders.speed >= if self.fast { kind.leaves } else { kind.joins };
        if !orders.wanted {
            (self.tripped, self.strain) = (false, 0.0);
        }
        // 600 A for two minutes, 800 A for eight seconds
        let over = (self.amps - RATED) / 200.0;
        self.strain = if over > 0.05 { self.strain + seconds / 120.0 * 15f64.powf(over - 1.0) } else { 0.0 };
        let broken = orders.dead && self.fast
            || self.online && volts > TOO_HIGH
            || self.strain >= 1.0
            || self.online && orders.trips;
        self.tripped |= orders.wanted && broken;
        self.online = orders.wanted && orders.allowed && self.fast && !self.starting && !self.tripped && !orders.dead;
    }

    /// Warms its winding with the load of the last step. `blocked`: no air cools it.
    pub fn warm(&mut self, speed: f64, blocked: bool, outside: f64, seconds: f64) {
        let rest = if speed > TURNS { IDLE } else { outside };
        let stuck = if blocked && self.online { BLOCKED } else { 0.0 };
        let end = rest + stuck + LOADED * (self.amps / RATED).powi(2);
        self.heat += (end - self.heat) * (seconds / WARMS).min(1.0);
        self.overheat = self.heat >= if self.overheat { COOL } else { HOT };
    }

    /// Its part in the circuit.
    pub fn source(&self, at: usize, orders: Orders) -> Option<Source> {
        let nothing = (f64::NEG_INFINITY, f64::INFINITY);
        if self.starting {
            let take = orders.speed * orders.kind.back;
            return Some(Source { at, give: nothing.0, take, conductance: 1.0 / orders.kind.ohms, most: MOST });
        }
        let give = if orders.runaway { RUNAWAY } else { VOLTS };
        self.online.then_some(Source { at, give, take: nothing.1, conductance: 1.0 / OHMS, most: orders.kind.most })
    }
}
