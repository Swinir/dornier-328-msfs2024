//! The crew warnings between the core and the simulator: the red words with the MASTER buttons, the sounds, the take-off
//! configuration for the screens, the lamp in the gear lever and the stall warning's tests. It comes after the other
//! systems, whose red words it reads.
use do328_core::clock::STEP;
use do328_core::electrics::{Electrics, breakers::Pulled};
use do328_core::power::Power;
use do328_core::warnings::Warnings;

mod reads;
mod results;
use crate::vars::{Own, Vars};

/// The warnings with their variables.
pub struct Link {
    now: Warnings,
    reads: reads::Reads,
    results: Vec<Own>,
}

impl Link {
    /// Finds and makes them.
    pub fn new(vars: &mut impl Vars) -> Self {
        let names = results::results(&Warnings::default());
        Link {
            now: Warnings::default(),
            reads: reads::Reads::new(vars),
            results: names.iter().map(|(name, _)| vars.own(&format!("DO328_{name}"))).collect(),
        }
    }

    /// The steps that are due, and what comes of them.
    pub fn steps(&mut self, vars: &mut impl Vars, due: u32, now: &Electrics, pulled: &Pulled) {
        let mut inputs = self.reads.inputs(vars, Power { electrics: now, pulled });
        self.reads.take(vars);
        for _ in 0..due {
            self.now.step(&inputs, STEP);
            (inputs.pressed, inputs.caution) = (false, false);
        }
        for (&own, (_, value)) in self.results.iter().zip(results::results(&self.now)) {
            vars.set_own(own, value);
        }
    }
}

#[cfg(test)]
mod tests;
