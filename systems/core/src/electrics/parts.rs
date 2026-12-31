//! The buses by name, and the switches.
use super::ac::Rectifier;
use super::breakers::Pulled;
use super::unit::Switches;

/// The direct current buses.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[allow(missing_docs)]
pub enum Bus {
    Hot1,
    Hot2,
    Main1,
    Main2,
    Bus1,
    Bus2,
    /// Non essential.
    Extra1,
    Extra2,
    Essential,
    /// Emergency power: the standby horizon, clock 1, the light of the standby instruments.
    Emergency,
    /// Backup power of the control unit.
    Backup,
    /// Hydraulic sub-bus.
    Hydraulic,
}
/// How many there are.
pub const BUSES: usize = Bus::Hydraulic as usize + 1;

/// The switches, and what the electrics feel of the rest of the aircraft. A button is true when it is in, so on.
#[derive(Debug, Default, Clone)]
#[allow(missing_docs)]
pub struct Inputs {
    pub battery: [bool; 2],
    pub generator: [bool; 2],
    pub external: bool,
    pub tie: bool,
    pub extra: [bool; 2],
    pub alternator: [bool; 2],
    pub external_ac: bool,
    pub tie_ac: bool,
    pub inverter: [bool; 2],
    pub rectifier: Rectifier,
    /// A ground unit is plugged in and gives power.
    pub plugged: bool,
    pub plugged_ac: bool,
    pub on_ground: bool,
    /// The order to turn an engine.
    pub start: [bool; 2],
    /// The fire handle or button cuts the generator.
    pub fire: [bool; 2],
    /// Percent of the gas generator's speed, 100 being 12,000 rpm at the accessories.
    pub speed: [f64; 2],
    /// Percent of the propeller's speed.
    pub propeller: [f64; 2],
    /// Amperes of the standby hydraulic pump's motor.
    pub motor: f64,
    /// Degrees Celsius around the batteries.
    pub outside: f64,
    /// TEST BAT is held.
    pub test: bool,
    /// The button COM 1 HOT is lit.
    pub com_hot: bool,
    /// The auxiliary power unit.
    pub unit: Switches,
    /// The circuit breakers that are out.
    pub pulled: Pulled,
}
