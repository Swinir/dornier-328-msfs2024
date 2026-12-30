//! Ice protection: the boots on wings, tail and engine intakes, the heaters, and the ice detector.
//!
//! The rules and the times are those of the operating manual volume 2, chapter 12. The simulator grows the ice and
//! decides what it does to the flying; here is only what works against it.
use crate::air::bleed;
use crate::faults::Faults;
use crate::power::Power;

pub mod boots;
pub mod detector;
pub mod heaters;
use boots::Boots;
use detector::Detector;
use heaters::Heaters;

/// Left and right.
pub const SIDES: usize = 2;
/// Psi of the de-icing air under which the page and the engine display warn: estimate, as much as a full boot needs.
const LOW: f64 = boots::FULL;
const SENSORS: [&str; SIDES] = ["E14", "E18"];

/// AIRFOIL CYCLE.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
#[allow(missing_docs)]
pub enum Cycle {
    #[default]
    Off,
    Slow,
    Fast,
}

/// A PROP selector: colder or milder than 10 degrees below zero.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
#[allow(missing_docs)]
pub enum Heat {
    #[default]
    Off,
    Cold,
    Mild,
}

/// The switches, and what the ice protection feels of the rest. A button is true when it is on.
#[derive(Debug, Default, Clone)]
pub struct Inputs {
    /// AIRFOIL CYCLE.
    pub cycle: Cycle,
    /// AIRFOIL SINGLE; a turn begins when it goes in.
    pub single: bool,
    /// The de-icing BLEED buttons.
    pub bleed: [bool; SIDES],
    /// ENGINE INTAKE.
    pub intake: [bool; SIDES],
    /// PROP.
    pub propeller_heat: [Heat; SIDES],
    /// HORNS.
    pub horns: [bool; SIDES],
    /// WSHLD.
    pub windshield: [bool; SIDES],
    /// PROBES: left, right, standby.
    pub probes: [bool; 3],
    /// DETECTOR TEST.
    pub test: bool,
    /// Percent of each gas generator's speed. The pressure comes from it until engine control gives its own.
    pub speed: [f64; SIDES],
    /// Percent of each propeller's speed.
    pub propeller: [f64; SIDES],
    /// Pascal outside.
    pub pressure: f64,
    /// Degrees Celsius of the air that meets the aircraft.
    pub outside: f64,
    /// Knots indicated.
    pub airspeed: f64,
    /// The aircraft is in cloud.
    pub cloud: bool,
    /// Percent of ice on the airframe, the simulator's.
    pub ice: f64,
}

/// The state of the ice protection.
#[derive(Debug, Clone, Default)]
pub struct Ice {
    /// The boots.
    pub boots: Boots,
    /// The heaters.
    pub heaters: Heaters,
    /// The detector.
    pub detector: Detector,
    /// The de-icing air of a side is weak.
    pub weak: [bool; SIDES],
    /// The sensor that tells so has no power.
    pub blind: [bool; SIDES],
}

impl Ice {
    /// One step, after the electrics.
    pub fn step(&mut self, inputs: &Inputs, power: Power, faults: Faults, seconds: f64) {
        let ports = inputs.speed.map(|speed| bleed::ports(speed, inputs.pressure, inputs.outside)[1].pressure);
        self.boots.step(inputs, power, faults, ports, seconds);
        self.heaters.step(inputs, power, faults, seconds);
        self.detector.step(inputs, power, faults, seconds);
        self.blind = SENSORS.map(|place| !power.fed(place));
        self.weak = [0, 1].map(|i| !self.blind[i] && self.boots.supply[i] < LOW);
    }

    /// AIRFOIL DEICE FAIL: a section stayed empty, or the timer is dead. PDF page 429.
    pub fn airfoil_failed(&self) -> bool {
        self.boots.timer_failed || self.boots.sections.iter().any(|boot| boot.failed)
    }

    /// ENG DEICE FAIL of a side. PDF page 430.
    pub fn intake_failed(&self, side: usize) -> bool {
        self.boots.intake_failed[side] || self.boots.intakes[side].failed
    }
}

#[cfg(test)]
#[path = "ice/tests.rs"]
mod tests;
