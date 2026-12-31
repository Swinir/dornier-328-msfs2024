//! Air, ice protection and oxygen between the core and the simulator. The simulator keeps the switches that it has
//! itself, grows the ice and decides what it does to the flying; the core decides what works against it, and owns the
//! bleed air, the temperatures and the pressure in the cabin.
use do328_core::air::Air;
use do328_core::clock::STEP;
use do328_core::electrics::{Electrics, breakers::Pulled};
use do328_core::faults::{Fault, Faults};
use do328_core::ice::Ice;
use do328_core::oxygen::Oxygen;
use do328_core::power::Power;

mod heat;
mod reads;
mod results;
use crate::vars::{Own, Vars};

/// What the core has found, as the results and the lines need it.
#[derive(Default)]
struct Found {
    air: Air,
    ice: Ice,
    oxygen: Oxygen,
    /// The gauge of the oxygen has no power, or nobody tells it the temperature: QRH, PDF page 297.
    gauge_failed: bool,
}

/// Kilograms a second that one pack takes in the high mode: all that an engine is asked for on an ordinary day.
const MOST_BLEED: f64 = 0.25;

/// The three systems with their variables.
pub struct Link {
    /// The auxiliary power unit has air to give.
    pub unit: bool,
    /// The weight on the wheels, as the aircraft is told it.
    pub stands: bool,
    lands: bool,
    now: Found,
    reads: reads::Reads,
    results: Vec<Own>,
    lines: heat::Lines,
}

impl Link {
    /// Finds and makes them.
    pub fn new(vars: &mut impl Vars) -> Self {
        let names = results::results(&Found::default());
        Link {
            unit: false,
            stands: true,
            lands: false,
            now: Found::default(),
            reads: reads::Reads::new(vars),
            results: names.iter().map(|(name, _)| vars.own(&format!("DO328_{name}"))).collect(),
            lines: heat::Lines::new(vars),
        }
    }

    /// A flight begins on the runway: the next step finds the air in the cabin anew, as it is outside.
    pub fn land(&mut self) {
        self.lands = true;
        self.now.air.begin_again();
    }

    /// The part of each engine's bleed that is taken now, 0 to 1.
    pub fn bled(&self) -> [f64; 2] {
        self.now.air.bleed.taken.map(|taken| (taken / MOST_BLEED).clamp(0.0, 1.0))
    }

    /// Kilograms a second that are taken from the auxiliary power unit.
    pub fn taken_unit(&self) -> f64 {
        self.now.air.bleed.apu_taken
    }

    /// The steps that are due, and what comes of them.
    pub fn steps(&mut self, vars: &mut impl Vars, due: u32, now: &Electrics, pulled: &Pulled, faults: Faults) {
        let (mut air, ice, mut oxygen) = self.reads.inputs(vars);
        (air.apu_ready, air.air_mode) = (self.unit, !self.stands);
        // the wheels may still hang a hand above the runway
        air.on_ground |= std::mem::take(&mut self.lands);
        let power = Power { electrics: now, pulled };
        for _ in 0..due {
            self.now.air.step(&air, power, faults, STEP);
            self.now.ice.step(&ice, power, faults, STEP);
            oxygen.cabin = self.now.air.cabin.altitude();
            self.now.oxygen.step(&oxygen, power, faults, STEP);
        }
        let probes = [Fault::TemperatureProbe1, Fault::TemperatureProbe2];
        self.now.gauge_failed = !power.fed("E5") || probes.iter().all(|&probe| faults.has(probe));
        for (&own, (_, value)) in self.results.iter().zip(results::results(&self.now)) {
            vars.set_own(own, value);
        }
        self.reads.release_single(vars, self.now.ice.boots.single);
        self.lines.send(vars, &self.now.ice, due);
    }
}

#[cfg(test)]
#[path = "air/tests.rs"]
mod tests;
