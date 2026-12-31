//! The flaps and the roll spoilers. AOM volume 2, PDF pages 327, 336, 353, 359 and 360.
use super::{Inputs, toward};
use crate::faults::{Fault, Faults};

/// Degrees at each place of the lever.
pub const STOPS: [f64; 4] = [0.0, 12.0, 20.0, 32.0];
/// Degrees a second, estimate: the simulator's own flaps have the same in `flight_model.cfg`, so that the two agree.
const SPEED: f64 = 1.6;
/// The least pressure with which the control unit lets the flaps out, and in: PDF pages 359 and 360.
const PRESSURE: [f64; 2] = [2600.0, 1445.0];
/// The pressure that lets them go out again after a low one has stopped them: QRH, PDF page 120.
const AGAIN: f64 = 2900.0;
/// Degrees between the two sides at which it locks them: PDF page 327. The QRH, PDF page 121, has 3.5 for the message
/// FLAP ASYM, which the lock brings here too.
const APART: f64 = 3.0;
/// Litres for a degree of one side, estimate.
const LITRES: f64 = 0.0125;
/// The flaps of a parked aircraft sink as the pressure goes: PDF page 360. The psi and the degrees a second are
/// estimates.
const SINK: (f64, f64) = (300.0, 0.02);

/// Degrees of the aileron at which its spoiler starts and at its stop, and the spoiler's own stop: PDF page 353.
const AILERON: [f64; 2] = [4.0, 30.0];
/// See [`AILERON`].
pub const SPOILER: f64 = 68.0;
/// Degrees a second of a spoiler, and the pressure for that; litres for a degree. Estimates.
const SPOILER_SPEED: (f64, f64, f64) = (136.0, 1000.0, 0.03 / SPOILER);

/// The flaps, left and right.
#[derive(Debug, Default, Clone)]
pub struct Flaps {
    /// Degrees of each side.
    pub at: [f64; 2],
    /// Degrees a second.
    pub rate: [f64; 2],
    /// One side ran away from the other.
    pub apart: bool,
    /// The control unit does not move them though the lever asks for it.
    pub failed: bool,
    tripped: bool,
    waiting: f64,
    stopped: bool,
}

impl Flaps {
    /// Moves them and gives the litres that this took. `felt` is the pressure that the control unit is told.
    pub fn step(&mut self, inputs: &Inputs, power: bool, psi: [f64; 2], faults: Faults, seconds: f64) -> f64 {
        let [psi, felt] = psi;
        let (before, goal) = (self.at, STOPS[inputs.flaps.min(3)]);
        let jammed = faults.has(Fault::FlapJam);
        // a unit that has tripped can only be reset on the ground, by its button in the avionics rack: QRH, PDF page 120
        // over the ground, for the wind alone gives an airspeed
        let stands = inputs.on_ground && inputs.rolling < 1.0;
        self.tripped = faults.has(Fault::FlapControl) || self.tripped && !stands;
        let broken = !power || self.tripped;
        if (self.at[0] - self.at[1]).abs() > APART {
            self.apart = true;
        }
        if self.apart && !jammed && stands {
            // the mechanics have set both alike and reset the unit
            (self.apart, self.at[1]) = (false, self.at[0]);
        }
        let ways = self.at.map(|at| goal - at);
        let out = if self.stopped { AGAIN } else { PRESSURE[0] };
        let enough = |way: f64| way == 0.0 || felt >= if way > 0.0 { out } else { PRESSURE[1] };
        let weak = !ways.into_iter().all(enough);
        self.stopped = weak;
        self.waiting = if weak { self.waiting + seconds } else { 0.0 };
        self.failed = broken || self.apart || self.waiting > 1.0;
        if inputs.on_ground && psi < SINK.0 {
            self.at = self.at.map(|at| toward(at, STOPS[3], SINK.1 * seconds));
        } else if !broken && !self.apart && !weak {
            self.at =
                [0, 1].map(|i| if i == 1 && jammed { self.at[1] } else { toward(self.at[i], goal, SPEED * seconds) });
        }
        self.rate = [0, 1].map(|i| (self.at[i] - before[i]) / seconds);
        if psi < SINK.0 { 0.0 } else { (0..2).map(|i| (self.at[i] - before[i]).abs() * LITRES).sum() }
    }
}

/// How far out a roll spoiler belongs, 0 to 1, at this percent of its aileron's way up.
pub fn asked(up: f64) -> f64 {
    ((up / 100.0 * AILERON[1] - AILERON[0]) / (AILERON[1] - AILERON[0])).clamp(0.0, 1.0)
}

/// Moves the roll spoilers after the ailerons, percent up of left and right. Without pressure the air pushes them down,
/// one that has run out too: QRH, PDF page 113. Gives the litres that this took.
pub fn spoil(at: &mut [f64; 2], ailerons: [f64; 2], psi: f64, faults: Faults, seconds: f64) -> f64 {
    let runs = [Fault::SpoilerRuns1, Fault::SpoilerRuns2].map(|fault| faults.has(fault));
    let jams = [Fault::SpoilerJam1, Fault::SpoilerJam2].map(|fault| faults.has(fault));
    let speed = SPOILER_SPEED.0 * (psi / SPOILER_SPEED.1).clamp(0.0, 1.0) * seconds;
    let mut litres = 0.0;
    for (i, at) in at.iter_mut().enumerate().filter(|&(i, _)| !jams[i]) {
        let part = if runs[i] { 1.0 } else { asked(ailerons[i]) };
        let before = *at;
        *at = toward(*at, part * SPOILER, speed);
        litres += (*at - before).abs() * SPOILER_SPEED.2;
        if psi < 200.0 {
            *at = toward(*at, 0.0, 30.0 * seconds); // degrees a second, estimate
        }
    }
    litres
}
