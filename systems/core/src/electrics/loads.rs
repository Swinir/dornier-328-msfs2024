//! What each bus feeds, in amperes at 28 V with everything switched on, and the size of each part of the network.
//!
//! The loads are estimates: the manual gives the breakers (volume 2, sections 06-06 and 06-07), not what flows through
//! them. They are chosen so that the batteries alone last a little less than the 30 minutes that the manual promises
//! once the marked breakers are pulled, and that each side takes near the 200 A of the training manual's pictures.
use super::Bus;

/// Volts at which the loads are given.
pub const AT: f64 = 28.0;

/// Amperes of each bus.
pub const LOADS: [(Bus, f64); 10] = [
    (Bus::Hot1, 0.05),
    (Bus::Hot2, 0.05),
    (Bus::Bus1, 55.0),
    (Bus::Bus2, 55.0),
    (Bus::Extra1, 45.0),
    (Bus::Extra2, 45.0),
    (Bus::Essential, 65.0),
    (Bus::Emergency, 2.0),
    (Bus::Backup, 1.0),
    (Bus::Hydraulic, 3.0),
];
/// Amperes an inverter takes with both of its buses loaded, and with none. Estimate; its breaker has 15 A.
pub const INVERTER: f64 = 10.0;

/// Ampere hours of a main battery. Training manual, chapter 24, page 24-32.
pub const BATTERY: f64 = 40.0;
/// Its resistance in ohms, estimate for cells of this size.
pub const BATTERY_OHMS: f64 = 0.012;
/// Ampere hours and ohms of an emergency power pack. Estimates.
pub const PACK: (f64, f64) = (5.0, 0.1);

/// Ohms of a closed relay with its cables. This and the next two are estimates.
pub const RELAY: f64 = 0.001;
/// And of a fuse with its bus.
pub const FUSE_OHMS: f64 = 0.002;
/// Ohms of the thin wires to the small buses. Estimate.
pub const WIRE: f64 = 0.02;
/// Amperes of the fuse of each auxiliary bus. Volume 2, section 06-07.
pub const FUSE: f64 = 150.0;
/// Amperes that flow through a short circuit at 28 V. Estimate.
pub const SHORT: f64 = 20000.0;

/// The ground unit's volts and the ohms up to the bus: its fuses carry 800 A together. The ohms are an estimate.
pub const GROUND: (f64, f64) = (28.0, 0.003);
/// The transformer rectifier unit: volts without load, ohms, and the most amperes. The ohms are an estimate.
pub const RECTIFIER: (f64, f64, f64) = (28.5, 0.01, 150.0);
