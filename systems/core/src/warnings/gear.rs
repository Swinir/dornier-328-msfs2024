//! The gear horn, and the red lamp in the gear lever that flashes with it: AOM volume 2, PDF pages 702 and 719.
use super::Flight;
use crate::engines::levers::FLIGHT_IDLE;

/// Percent of the power levers' way that is still "slightly above flight idle". No manual gives it: estimate.
const RETARDED: f64 = FLIGHT_IDLE + 5.0;
/// Feet over the ground.
const LOW: f64 = 500.0;
/// Times the stall speed whose angle of attack warns too, whatever the radio altimeter says.
const SLOW: f64 = 1.5;
/// Knots of the stall without flaps and with 32 degrees, at the greatest weight, in kilograms: `performance` and
/// `weights` in `data/do328-110.json`. Between the two it is a straight line: estimate.
const STALL: [f64; 2] = [113.0, 91.0];
const FULL: f64 = 32.0;
const HEAVIEST: f64 = 13_990.0;
/// Knots that the stall counts as faster while the HORNS buttons are on: `systems.stall_warning_shift_horn_heat`.
const ICE: f64 = 10.0;

/// The gear and its button.
#[derive(Debug, Default, Clone)]
pub struct Gear {
    /// All three legs are down and locked.
    pub down: bool,
    /// Its TEST button is held.
    pub test: bool,
    /// A HORNS button is on: the stall warning counts with ice.
    pub ice: bool,
}

impl Gear {
    /// Whether it warns. Nothing silences it but its cause.
    pub fn warns(&self, flight: &Flight) -> bool {
        let retarded = flight.power.iter().all(|&power| power <= RETARDED);
        let low = flight.height.is_some_and(|height| height < LOW);
        self.test || (!self.down && retarded && (low || self.slow(flight)))
    }

    /// Whether the angle of attack is above that of 1.5 times the stall speed. The wing carries the weight, so this
    /// angle stands for a speed, which grows with the root of weight and load.
    fn slow(&self, flight: &Flight) -> bool {
        let flaps = (flight.flaps[0].min(flight.flaps[1]) / FULL).clamp(0.0, 1.0);
        let carried = (flight.weight / HEAVIEST * flight.load).max(0.0).sqrt();
        let stall = (STALL[0] + (STALL[1] - STALL[0]) * flaps) * carried + if self.ice { ICE } else { 0.0 };
        !flight.on_ground && carried > 0.0 && flight.airspeed < SLOW * stall
    }
}
