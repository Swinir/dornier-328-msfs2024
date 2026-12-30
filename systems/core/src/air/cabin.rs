//! The cabin as a volume of air: what the packs bring, what leaks, and two outflow valves with their safety devices.
//! AOM volume 2, PDF pages 119 to 126 and 143 to 145.
use super::sky::{GAS, PSI, ZERO, altitude, flow};
use super::{Inputs, control};
use crate::faults::{Fault, Faults};
use crate::power::Power;

/// Cubic metres between the pressure bulkheads: estimate, a tube 2.3 m wide and 14 m long less its floor and linings.
const VOLUME: f64 = 55.0;
/// Square metres through which the hull always leaks: estimate, a tenth of what both packs bring at the ceiling.
const LEAKS: f64 = 2.5e-4;
/// Square metres of one open outflow valve, of the hole of a torn hull and of an open door: estimates. The first keeps
/// a parked aircraft with both packs under a tenth of a psi.
const VALVE: f64 = 0.017;
const HOLE: f64 = 0.010;
const DOOR: f64 = 0.5;
/// Share of its way that a valve can go in a second: estimate.
const TRAVEL: f64 = 0.4;
/// Psi at which the safety devices begin to open, with the pressure inside and with that outside, and the psi until
/// they are open: PDF page 143 gives 7.0 with 0.1 of tolerance and 0.3.
const RELIEF: [f64; 2] = [6.95, 0.25];
const OPENS: f64 = 0.1;
/// Feet at which the altitude limiters shut the outflow valves, and feet from there to fully shut: PDF page 143 gives
/// 14,500 with 500 of tolerance.
const LIMIT: (f64, f64) = (14_300.0, 400.0);
/// Seconds over which the rate is measured: estimate.
const MEASURES: f64 = 1.0;

/// The air inside.
#[derive(Debug, Clone, Default)]
pub struct Cabin {
    /// Pascal inside.
    pub pressure: f64,
    /// Psi between inside and outside.
    pub difference: f64,
    /// Feet a minute, more than 0 when the cabin climbs.
    pub rate: f64,
    /// Places of the outflow valves: the rear one, which the controller drives, and the front one for the hand.
    pub valves: [f64; 2],
}

impl Cabin {
    /// The cabin altitude in feet.
    pub fn altitude(&self) -> f64 {
        altitude(self.pressure)
    }

    /// One step. `automatic` is where the controller wants the rear valve, `brings` the kilograms a second from the
    /// packs and `heat` the degrees inside.
    pub fn step(
        &mut self,
        inputs: &Inputs,
        power: Power,
        faults: Faults,
        (automatic, brings, heat): (f64, f64, f64),
        seconds: f64,
    ) {
        // CAB DUMP opens the rear valve in either mode, and the knob the front one: PDF page 145
        let rear = if inputs.dump && power.fed("D25") { 1.0 } else { automatic };
        let front = control::by_hand(inputs.manual_knob, self.valves[1], self.rate, seconds);
        let stuck = [Fault::OutflowRear, Fault::OutflowFront].map(|fault| faults.has(fault));
        let outside = inputs.pressure;
        let (over, feet) = ((self.pressure - outside) / PSI, self.altitude());
        let limited = ((LIMIT.0 + LIMIT.1 - feet) / LIMIT.1).clamp(0.0, 1.0);
        let relief = ((over - RELIEF[0]).max(-over - RELIEF[1]) / OPENS).clamp(0.0, 1.0);
        let mut area = LEAKS;
        for (i, goal) in [rear, front].into_iter().enumerate() {
            if !stuck[i] {
                let goal = goal.min(limited);
                self.valves[i] += (goal - self.valves[i]).clamp(-TRAVEL * seconds, TRAVEL * seconds);
                // the safety devices are quick springs and membranes of the valve itself
                self.valves[i] = self.valves[i].max(relief);
            }
            area += VALVE * self.valves[i];
        }
        area += if faults.has(Fault::Hull) { HOLE } else { 0.0 } + if inputs.door { DOOR } else { 0.0 };

        // the outflow goes with the pressure that it leaves behind, so that a wide opening cannot swing
        let gap = if (self.pressure - outside).abs() < 1.0 { 1.0 } else { self.pressure - outside };
        let eases = flow(area, outside + gap, outside, heat) / gap;
        let gains = GAS * (heat + ZERO) / VOLUME * seconds;
        let before = self.altitude();
        self.pressure = (self.pressure + gains * (brings + eases * outside)) / (1.0 + gains * eases);
        self.difference = (self.pressure - outside) / PSI;
        let rate = (self.altitude() - before) / seconds * 60.0;
        self.rate += (rate - self.rate) * (seconds / MEASURES).min(1.0);
    }
}
