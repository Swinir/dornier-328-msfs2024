//! The crew warnings between the core and the simulator: the red words with the MASTER buttons, the sounds, the take-off
//! configuration for the screens, the lamp in the gear lever, the stall warning's tests and the ground proximity warning.
//! It comes after the other systems, whose red words it reads.
use do328_core::clock::STEP;
use do328_core::electrics::{Electrics, breakers::Pulled};
use do328_core::faults::{Fault, Faults};
use do328_core::hydraulics::weight::Weight;
use do328_core::power::Power;
use do328_core::warnings::{Warnings, master::Word, sounds::Sound};

mod ground;
mod reads;
mod results;
use crate::vars::{Own, Vars};

/// `sound.xml` has files for the voices of the ground proximity warning. Until it does they hold no other sound back, or
/// the crew would hear nothing at all: issue #85.
const RECORDED: bool = false;

/// The warnings with their variables.
pub struct Link {
    /// The weight on the wheels, as the aircraft is told it.
    pub weight: Weight,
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
            weight: Weight::default(),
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
        let whole = |pair: [Fault; 2]| pair.map(|fault| !faults.has(fault));
        let (vanes, stall) = (whole([Fault::Vane1, Fault::Vane2]), &mut inputs.stall);
        stall.powered = [0, 1].map(|i| stall.powered[i] && vanes[i]);
        stall.shakers = whole([Fault::Shaker1, Fault::Shaker2]);
        // with vanes that disagree it is lost too: QRH, PDF page 251
        stall.pusher &= !faults.has(Fault::Pusher) && !faults.has(Fault::VanesApart);
        stall.sticks = faults.has(Fault::PusherReset);
        // GEAR DOWN for the ground proximity warning comes from the proximity switch unit: AOM volume 2, PDF page 899. Its
        // air and ground are not in that drawing, so it keeps the truth
        let down = inputs.gear.down;
        inputs.gear.down = down && !self.weight.dead;
        let mut near = self.ground.inputs(vars, &inputs, power, faults);
        // the dead unit warns of neither gear nor doors: QRH, PDF page 172, and AOM volume 2, PDF page 862
        inputs.gear.down = down || self.weight.dead;
        inputs.causes[Word::Doors as usize] &= !self.weight.dead;
        inputs.flight.on_ground = self.weight.stands();
        self.reads.take(vars);
        for _ in 0..due {
            let speaks = self.ground.step(&mut near, STEP);
            inputs.voice = speaks && RECORDED;
            self.now.step(&inputs, STEP);
            let heard = self.now.player.heard;
            let free = heard == Some(Sound::Voice) || !RECORDED && !matches!(heard, Some(Sound::Shaker | Sound::Bell));
            if speaks && !free {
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
