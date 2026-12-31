//! The crew warnings between the core and the simulator: the red words with the MASTER buttons, the sounds, the take-off
//! configuration for the screens, the lamp in the gear lever, the stall warning's tests and the ground proximity warning.
//! It comes after the other systems, whose red words it reads.
use do328_core::clock::STEP;
use do328_core::electrics::{Electrics, breakers::Pulled};
use do328_core::faults::Faults;
use do328_core::power::Power;
use do328_core::warnings::{Warnings, sounds::Sound};

mod ground;
mod reads;
mod results;
use crate::vars::{Own, Vars};

/// The warnings with their variables.
pub struct Link {
    now: Warnings,
    ground: ground::Ground,
    reads: reads::Reads,
    results: Vec<Own>,
    /// The captain's clock says that its alarm runs, and whether it is heard.
    alarm: [Own; 2],
}

impl Link {
    /// Finds and makes them.
    pub fn new(vars: &mut impl Vars) -> Self {
        let names = results::results(&Warnings::default());
        Link {
            now: Warnings::default(),
            ground: ground::Ground::new(vars),
            reads: reads::Reads::new(vars),
            alarm: ["CLOCK_ALARM_L", "SOUND_CLOCK_ALARM"].map(|name| vars.own(&format!("DO328_{name}"))),
            results: names.iter().map(|(name, _)| vars.own(&format!("DO328_{name}"))).collect(),
        }
    }

    /// The steps that are due, and what comes of them.
    pub fn steps(&mut self, vars: &mut impl Vars, due: u32, now: &Electrics, pulled: &Pulled, faults: Faults) {
        let power = Power { electrics: now, pulled };
        let mut inputs = self.reads.inputs(vars, power);
        let mut near = self.ground.inputs(vars, &inputs, power, faults);
        self.reads.take(vars);
        for _ in 0..due {
            inputs.voice = self.ground.step(&mut near, STEP);
            self.now.step(&inputs, STEP);
            if inputs.voice && self.now.player.heard != Some(Sound::Voice) {
                self.ground.unheard();
            }
            (inputs.pressed, inputs.caution) = (false, false);
        }
        self.ground.send(vars, &near);
        // it beeps by itself, with the clock's power, and gives way to the others: estimate
        let beeps = vars.own_value(self.alarm[0]) > 0.5 && power.fed("A4") && self.now.player.heard.is_none();
        vars.set_own(self.alarm[1], f64::from(u8::from(beeps)));
        for (&own, (_, value)) in self.results.iter().zip(results::results(&self.now)) {
            vars.set_own(own, value);
        }
    }
}

#[cfg(test)]
mod ground_tests;
#[cfg(test)]
mod tests;
