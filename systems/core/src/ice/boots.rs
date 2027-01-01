//! The rubber boots that break the ice: five sections on wings and tail in turn, and three on each engine's intake.
//! AOM volume 2, PDF pages 442 to 452.
use super::{Cycle, Inputs, SIDES};
use crate::faults::{Fault, Faults};
use crate::power::Power;

/// The sections in the order in which they fill: outer wing, two halves of the tail, middle and inner wing.
pub const SECTIONS: usize = 5;
/// The place of the middle of the wing among them.
pub const MIDDLE: usize = 3;
/// Seconds from one section to the next, and those for which a valve is open: PDF pages 447 to 450.
const NEXT: f64 = 10.0;
const OPEN: f64 = 6.0;
/// Seconds of one turn of all sections.
const TURN: f64 = 4.0 * NEXT + OPEN;
/// Seconds after which the turn begins again: slow, fast. The intakes go as the fast ones.
const AGAIN: [f64; 2] = [180.0, 60.0];
/// Psi in the de-icing duct: the jet's training manual 21, page 61.
const HELD: f64 = 18.0;
/// Psi at which the switch in the valve says that a boot is full: estimate. With the next one it closes about 4 s
/// after the valve opened, as on PDF page 448.
pub const FULL: f64 = 14.5;
/// Seconds in which a boot fills, and in which the suction empties it: estimates.
const FILLS: f64 = 2.4;
const EMPTIES: f64 = 0.6;
/// Seconds of rest after which an intake may be switched on again, and those under which it shows a failure instead. The
/// QRH, PDF page 293, says "immediately" and 60 s: the shorter one is an estimate.
const REST: f64 = 60.0;
const SOON: f64 = 10.0;
const INTAKE_BREAKERS: [&str; SIDES] = ["E10", "E27"];

/// One group of boots behind one valve.
#[derive(Debug, Clone, Copy, Default, PartialEq)]
pub struct Boot {
    /// Psi in it.
    pub pressure: f64,
    /// It was not full at the end of its time.
    pub failed: bool,
    was_open: bool,
}

impl Boot {
    fn step(&mut self, open: bool, supply: f64, seconds: f64) {
        if self.was_open && !open {
            self.failed = !self.full();
        }
        self.was_open = open;
        let (goal, time) = if open && supply > self.pressure { (supply, FILLS) } else { (0.0, EMPTIES) };
        self.pressure += (goal - self.pressure) * (seconds / time).min(1.0);
    }

    /// Whether the switch in its valve is closed.
    pub fn full(&self) -> bool {
        self.pressure > FULL
    }
}

/// The boots with their timers.
#[derive(Debug, Clone, Default)]
pub struct Boots {
    /// Psi that each side gives to the de-icing duct behind its button.
    pub supply: [f64; SIDES],
    /// Wings and tail.
    pub sections: [Boot; SECTIONS],
    /// The engine intakes.
    pub intakes: [Boot; SIDES],
    /// The timer for one turn runs: ON in the SINGLE button.
    pub single: bool,
    /// The timer that the crew asks for has no power.
    pub timer_failed: bool,
    /// An intake's timer has none.
    pub intake_failed: [bool; SIDES],
    clock: f64,
    set: Cycle,
    pressed: bool,
    clocks: [f64; SIDES],
    rested: [f64; SIDES],
    hurried: [bool; SIDES],
}

impl Boots {
    /// One step. `ports` are the psi at the high pressure ports of the engines.
    pub fn step(&mut self, inputs: &Inputs, power: Power, faults: Faults, ports: [f64; SIDES], seconds: f64) {
        self.supply = [0, 1].map(|i| if inputs.bleed[i] { ports[i].min(HELD) } else { 0.0 });
        // check valves let the stronger side feed all boots
        let supply = self.supply[0].max(self.supply[1]);
        let (running, anew) = self.timers(inputs, power, seconds);
        for (i, boot) in self.sections.iter_mut().enumerate() {
            let into = self.clock - i as f64 * NEXT;
            let broken = i == MIDDLE && faults.has(Fault::BootWing);
            boot.step(running && (0.0..OPEN).contains(&into), if broken { 0.0 } else { supply }, seconds);
            // what one turn found stays told until another choice is made: QRH, PDF page 290
            boot.failed &= !anew;
        }
        for (i, boot) in self.intakes.iter_mut().enumerate() {
            let fed = power.fed(INTAKE_BREAKERS[i]);
            let running = inputs.intake[i] && fed;
            // switched on again
            let (on, left) = (inputs.intake[i], self.rested[i]);
            self.hurried[i] =
                if on { self.hurried[i] || (REST - SOON..REST).contains(&left) } else { self.hurried[i] && left > 0.0 };
            self.rested[i] = if on { REST } else { (left - seconds).max(0.0) };
            self.clocks[i] = if running { (self.clocks[i] + seconds) % AGAIN[1] } else { -seconds };
            let broken = faults.has([Fault::BootIntake1, Fault::BootIntake2][i]);
            let open = running && (0.0..OPEN).contains(&self.clocks[i]);
            boot.step(open, if broken { 0.0 } else { supply }, seconds);
            boot.failed &= running;
            self.intake_failed[i] = inputs.intake[i] && (!fed || self.hurried[i]);
        }
    }

    /// Runs the timer that the switches ask for. The automatic one goes before the other, and a new choice begins at
    /// once: PDF page 442.
    /// Returns whether one of them runs, and whether the choice is a new one.
    fn timers(&mut self, inputs: &Inputs, power: Power, seconds: f64) -> (bool, bool) {
        let automatic = inputs.cycle != Cycle::Off;
        let pressed = inputs.single && !self.pressed;
        self.pressed = inputs.single;
        let anew = inputs.cycle != self.set || pressed && !automatic && !self.single;
        if anew {
            self.clock = -seconds;
            self.single = pressed && !automatic;
        }
        self.set = inputs.cycle;
        let fed = power.fed(if automatic { "E6" } else { "E20" });
        self.timer_failed = (automatic || self.single) && !fed;
        // a second push lets a turn go that a dead timer cannot end
        self.single &= fed || inputs.single;
        if !fed || !(automatic || self.single) {
            self.clock = -seconds;
            return (false, anew);
        }
        self.clock += seconds;
        if automatic {
            self.clock %= AGAIN[usize::from(inputs.cycle == Cycle::Fast)];
        } else if self.clock >= TURN {
            self.single = false;
        }
        (true, anew)
    }

    /// Whether a turn of the wings and the tail is under way and has air: ice breaks off.
    pub fn at_work(&self) -> bool {
        (0.0..TURN).contains(&self.clock) && self.supply.iter().any(|&supply| supply > FULL)
    }
}
