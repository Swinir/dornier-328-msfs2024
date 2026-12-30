//! The take-off configuration: AOM volume 2, PDF page 682. The screens read what is wrong for their amber messages.
use super::Flight;

/// Degrees of the only flaps for a take-off, volume 1, page 67, and how far off they may be: an estimate.
const FLAPS: (f64, f64) = (12.0, 1.0);
/// Degrees of the elevator's trim tabs between which it is green: volume 2, page 644.
const TRIM: [f64; 2] = [4.5, 10.5];
/// Percent of the condition levers' way from which they are at MAX: estimate.
const HIGHEST: f64 = 95.0;
/// Percent of the power levers' way that asks for a take-off. No manual gives it: estimate.
const LEAVES: f64 = 60.0;

/// What only the take-off needs to know.
#[derive(Debug, Default, Clone)]
pub struct Configuration {
    /// Degrees of the elevator's trim tabs, plus is nose up.
    pub trim: f64,
    /// Percent of the condition levers' way.
    pub condition: [f64; 2],
    /// The parking brake is set.
    pub parked: bool,
    /// The autofeather button is in.
    pub autofeather: bool,
    /// The button T/O CONFIG is held.
    pub test: bool,
}

/// What is wrong, each with an amber message of its own.
#[derive(Debug, Default, Clone, PartialEq, Eq)]
pub struct Wrong {
    /// FLAPS.
    pub flaps: bool,
    /// ELEV TRIM.
    pub trim: bool,
    /// PROP SPEED.
    pub propellers: bool,
    /// P-BRK ON.
    pub brake: bool,
    /// AUTOFEATHER BUTTON.
    pub feather: bool,
}

impl Wrong {
    /// Looks at them, on the ground with both power levers up or the button held. Else nothing is wrong.
    pub fn look(flight: &Flight, now: &Configuration) -> Wrong {
        if !flight.on_ground || !(now.test || flight.power.iter().all(|&power| power > LEAVES)) {
            return Wrong::default();
        }
        Wrong {
            flaps: flight.flaps.iter().any(|flaps| (flaps - FLAPS.0).abs() > FLAPS.1),
            trim: !(TRIM[0]..=TRIM[1]).contains(&now.trim),
            propellers: now.condition.iter().any(|&lever| lever < HIGHEST),
            brake: now.parked,
            feather: !now.autofeather,
        }
    }

    /// Whether T/O CONF is lit.
    pub fn any(&self) -> bool {
        *self != Wrong::default()
    }
}
