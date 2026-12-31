//! The wheel brakes: the normal ones by the pedals, and the emergency and parking brake by its lever. AOM volume 2, PDF
//! pages 703, 712, 723 to 726.
use super::store::Store;
use super::supply::Supply;
use super::{Inputs, Levels};
use crate::faults::{Fault, Faults};

/// Litres that one side's pedal takes when it is pushed down, and that the lever takes. Estimates: the lever's
/// accumulator gives at least six full uses (PDF page 723).
const LITRES: (f64, f64) = (0.03, 0.07);
/// Pressures that brake as hard as the pilot asks, normal and by the lever; estimates.
const FULL: [f64; 2] = [1500.0, 850.0];
/// Under this the lever's accumulator may be too empty to be filled quickly, estimate near the gas's 798 psi.
const EMPTY: f64 = 850.0;
/// What the restrictor lets through, and the wide way while the lever is at MAX or PARK, litres a second for a root of a
/// psi: estimates for "slowly" and "quickly" on PDF page 416, and for the most 60 s at PARK of QRH, PDF page 162.
const FILL: [f64; 2] = [2.5e-5, 2e-3];

/// Both systems. The accumulators' gas has the pressures of AOM volume 2, PDF pages 410 and 416; its litres are estimates.
#[derive(Debug, Clone)]
pub struct Brakes {
    /// The accumulator of the normal brakes.
    pub normal: Store,
    /// That of the emergency and parking brake.
    pub park: Store,
    /// How much each side brakes by its pedal, 0 to 1.
    pub pedal: [f64; 2],
    /// How much all wheels brake by the lever, 0 to 1.
    pub lever: f64,
    /// The anti-skid system is switched on and has failed.
    pub skid_failed: bool,
    /// It is switched off or without any power.
    pub skid_off: bool,
    pushed: [f64; 2],
    /// How far the lever has filled the cylinders.
    pub pulled: f64,
}

impl Default for Brakes {
    /// Parked for some hours: the parking brake keeps its pressure.
    fn default() -> Self {
        Brakes {
            normal: Store::new(1015.0, 0.5, 2e-5),
            park: Store::new(798.0, 0.75, 2e-5).at(3000.0),
            pedal: [0.0; 2],
            lever: 0.0,
            skid_failed: false,
            skid_off: true,
            pushed: [0.0; 2],
            pulled: 0.0,
        }
    }
}

impl Brakes {
    /// Follows pedals and lever. `line` is the line of the gear, `sensing` whether the valve to it is open, and `hand`
    /// the litres that the hand pump gives.
    pub fn step(
        &mut self,
        (inputs, supply, faults): (&Inputs, &Supply, Faults),
        (line, sensing): (&mut Store, bool),
        levels: &mut Levels,
        hand: f64,
        seconds: f64,
    ) {
        self.skid_off = !inputs.skid || supply.skid == [false; 2];
        self.skid_failed = !self.skid_off && (!supply.skid[0] || faults.has(Fault::AntiSkid));
        // the protection keeps the wheels free until the main wheels stand
        let free = !self.skid_off && !self.skid_failed && !inputs.on_ground;
        for (pushed, want) in self.pushed.iter_mut().zip(inputs.pedals) {
            let want = if free { 0.0 } else { want.clamp(0.0, 1.0) };
            let oil = (want - *pushed) * LITRES.0;
            if oil > 0.0 {
                *pushed += self.normal.take(oil) / LITRES.0;
            } else {
                *pushed = want;
                levels.main -= oil;
            }
        }
        let strength = (self.normal.psi() / FULL[0]).min(1.0);
        self.pedal = self.pushed.map(|pushed| pushed * strength);

        let wide = inputs.brake > 0 && self.park.psi() > EMPTY;
        if sensing && line.psi() > self.park.psi() {
            let oil = self.park.draws(line.psi(), if wide { FILL[1] } else { FILL[0] }, seconds) * seconds;
            self.park.oil += line.take(oil);
        }
        self.park.oil += hand;
        if faults.has(Fault::ParkLeak) {
            self.park.take(0.01 * seconds); // litres a second, estimate
        }
        if inputs.brake == 0 {
            levels.aux += self.pulled * LITRES.1;
            self.pulled = 0.0;
        } else if self.pulled < 1.0 {
            self.pulled += self.park.take((1.0 - self.pulled) * LITRES.1) / LITRES.1;
        }
        self.lever = self.pulled * (self.park.psi() / FULL[1]).min(1.0);
    }

    /// The most that the pedals can brake now, 0 to 1.
    pub fn limit(&self) -> f64 {
        (self.normal.psi() / FULL[0]).min(1.0)
    }
}
