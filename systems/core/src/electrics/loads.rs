//! What each bus feeds, in amperes at 28 V with everything switched on, and the size of each part of the network.
//!
//! The loads are estimates: the manual gives the breakers (volume 2, sections 06-06 and 06-07), not what flows through
//! them. The shares are chosen so that the batteries last as long as the quick reference handbook promises on PDF pages
//! 83 and 84 once the marked breakers are pulled: 80 minutes for bus 1 and 2 while the rectifier has the essential
//! bus, and 30 with that bus too. More on the essential bus would blow its fuse in every flight.
use super::Bus;

/// Volts at which the loads are given.
pub const AT: f64 = 28.0;

/// What flows through a breaker, as a share of the amperes at which it opens. That of the buses which no book times is
/// an estimate between both.
pub const fn used(bus: Bus) -> f64 {
    match bus {
        Bus::Bus1 | Bus::Bus2 => 0.23,
        Bus::Essential => 0.36,
        _ => INVERTED,
    }
}
/// The same behind the inverters, and see [`used`].
pub const INVERTED: f64 = 0.3;
/// Amperes of the buses that have no breakers of their own. The standby pump's motor comes on top while it turns: on a
/// main bus, as the sub-bus hangs on breakers far too small for it. Which bus is an estimate.
pub const LOADS: [(Bus, f64); 4] = [(Bus::Hot1, 0.05), (Bus::Hot2, 0.05), (Bus::Backup, 1.0), (Bus::Hydraulic, 3.0)];
/// Amperes that COM 1, the clearance head and the first officer's audio panel take from hot bus 2 by COM 1 HOT: the
/// essential bus' share of their breakers B23, B19 and U2.
pub const COM_HOT: f64 = 13.0 * used(Bus::Essential);
/// Amperes an inverter takes for itself. Estimate; with all buses on one it then takes 9 of its breaker's 15 A.
pub const INVERTER: f64 = 1.4;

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
/// The transformer rectifier unit: volts without load, ohms, and the most amperes. The ohms are an estimate that gives
/// the 28 V of the manual with the essential bus on it.
pub const RECTIFIER: (f64, f64, f64) = (28.5, 0.007, 150.0);
