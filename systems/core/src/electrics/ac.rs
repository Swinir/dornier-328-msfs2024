//! Alternating current: two alternators on the propellers' gearboxes, two inverters, and the transformer rectifier unit
//! that can feed the DC essential bus. Operating manual volume 2, sections 06-03 and 06-04-03.
use super::Inputs;
use crate::faults::{Fault, Faults};

/// Volts of a healthy bus, for each kind.
pub const MAINS: f64 = 115.0;
/// The low voltage of the inverters.
pub const LOW: f64 = 26.0;
/// Percent of propeller speed from which an alternator is connected: the lower end of its range, PDF page 251. Ground
/// idle is one percent above, so it stays until some percent below: estimate.
const JOINS: f64 = 65.0;
const LEAVES: f64 = 60.0;
/// Hertz for each percent of propeller speed: 290 at 65, 445 at 100.
const HERTZ: f64 = 4.45;
/// Volts an inverter needs, estimate.
const INVERTS: f64 = 18.0;

/// Which alternator feeds the transformer rectifier unit.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub enum Rectifier {
    /// The left one.
    Left,
    /// None: the essential bus hangs on the main buses.
    #[default]
    Normal,
    /// The right one.
    Right,
}

/// The state of the alternating current side.
#[derive(Debug, Default, Clone)]
pub struct Alternating {
    /// The alternators work, whether or not a bus takes their power.
    pub alternators: [bool; 2],
    /// Their frequency in hertz.
    pub hertz: [f64; 2],
    /// Volts of AC bus 1 and 2.
    pub buses: [f64; 2],
    /// The relay between both buses is closed.
    pub tie: bool,
    /// The ground unit feeds both buses.
    pub external: bool,
    /// The inverters work.
    pub inverters: [bool; 2],
    /// Volts of the high voltage inverter buses.
    pub inverted: [f64; 2],
    /// Volts of the low voltage inverter buses.
    pub low: [f64; 2],
    /// The transformer rectifier unit hangs on an alternator that works, so the DC essential bus hangs on the unit.
    pub emergency: bool,
    /// The unit gives power.
    pub rectifier: bool,
}

impl Alternating {
    /// One step, with the volts of the DC buses that feed the inverters, and whether ground power feeds those buses:
    /// without it the AC ground unit cannot be switched on.
    pub fn step(&mut self, inputs: &Inputs, faults: Faults, supply: [f64; 2], ground: bool) {
        let broken = [Fault::Alternator1, Fault::Alternator2].map(|fault| faults.has(fault));
        self.external = inputs.external_ac && inputs.plugged_ac && inputs.on_ground && ground;
        for (i, &broken) in broken.iter().enumerate() {
            let turning = inputs.propeller[i] >= if self.alternators[i] { LEAVES } else { JOINS };
            self.alternators[i] = inputs.alternator[i] && turning && !broken;
            self.hertz[i] = if self.alternators[i] { inputs.propeller[i] * HERTZ } else { 0.0 };
        }
        // two alternators never work on one bus: the tie closes only for a bus without power
        let fed = if self.external { [false; 2] } else { self.alternators };
        self.tie = self.external || inputs.tie_ac && fed[0] != fed[1];
        self.buses = fed.map(|fed| if fed || self.tie { MAINS } else { 0.0 });
        self.emergency = match inputs.rectifier {
            Rectifier::Left => self.alternators[0],
            Rectifier::Normal => false,
            Rectifier::Right => self.alternators[1],
        };
        self.rectifier = self.emergency && !faults.has(Fault::Rectifier);
        let broken = [Fault::Inverter1, Fault::Inverter2].map(|fault| faults.has(fault));
        self.inverters = [0, 1].map(|i| inputs.inverter[i] && supply[i] > INVERTS && !broken[i]);
        // a bus whose own inverter is out goes to the other
        let any = self.inverters[0] || self.inverters[1];
        self.inverted = [if any { MAINS } else { 0.0 }; 2];
        self.low = [if any { LOW } else { 0.0 }; 2];
    }
}
