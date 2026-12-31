//! The crew warnings: which red word is lit, whether the MASTER buttons flash, and which sound is heard. AOM volume 1,
//! PDF page 196, and volume 2, pages 77, 315, 646, 682, 719, 734 and 1002.
pub mod configuration;
pub mod gear;
pub mod master;
pub mod phase;
pub mod sounds;
pub mod stall;
#[cfg(test)]
mod tests;

use configuration::{Configuration, Wrong};
use master::{Master, WORDS, Word};
use phase::Phase;
use sounds::{Player, Sound};
use stall::Stall;

/// Knots indicated and Mach number that the aircraft may not pass: the type certificate, `limits.vmo` and `limits.mmo`
/// of `data/do328-110.json`.
pub const VMO: f64 = 270.0;
/// See [`VMO`].
pub const MMO: f64 = 0.59;

/// The same two while the fuel system asks for less, `limits.vmo_fuel` and `limits.mmo_fuel`: QRH, PDF page 153.
pub const SLOW: [f64; 2] = [225.0, 0.49];

/// How the aircraft moves, and what more than one of the parts here asks for.
#[derive(Debug, Default, Clone)]
pub struct Flight {
    /// It stands on its wheels.
    pub on_ground: bool,
    /// Knots indicated.
    pub airspeed: f64,
    /// Mach number.
    pub mach: f64,
    /// Pressure altitude in feet.
    pub altitude: f64,
    /// Feet by the radio altimeter, None when it has no power.
    pub height: Option<f64>,
    /// Kilograms.
    pub weight: f64,
    /// Times its weight that the wing carries.
    pub load: f64,
    /// Degrees of the left and the right flaps.
    pub flaps: [f64; 2],
    /// Percent of the power levers' way.
    pub power: [f64; 2],
    /// Percent of torque, as the screens show it.
    pub torque: [f64; 2],
    /// The fuel system has lowered the highest speeds to [`SLOW`].
    pub slow: bool,
}

/// What the warnings feel.
#[derive(Debug, Default, Clone)]
pub struct Inputs {
    /// See [`Flight`].
    pub flight: Flight,
    /// By [`Word`], what the systems say. The take-off configuration is found here.
    pub causes: [bool; WORDS],
    /// The red panel has power.
    pub panel: bool,
    /// A tone generator has power.
    pub tones: bool,
    /// A MASTER button was pressed.
    pub pressed: bool,
    /// The screens have a new amber message.
    pub caution: bool,
    /// The ground proximity warning speaks.
    pub voice: bool,
    /// LAMPTEST is held.
    pub lamp_test: bool,
    /// What only the take-off needs.
    pub configuration: Configuration,
    /// The gear.
    pub gear: gear::Gear,
    /// The stall warning's tests.
    pub stall: stall::Inputs,
}

/// Their state.
#[derive(Debug, Default, Clone)]
pub struct Warnings {
    /// By [`Word`]: what is lit while the panel has power.
    pub words: [bool; WORDS],
    /// The MASTER buttons.
    pub master: Master,
    /// Whether the take-off phase holds chimes back.
    pub phase: Phase,
    /// What is wrong for a take-off.
    pub wrong: Wrong,
    /// The horn sounds or would, and the lamp in the gear lever flashes.
    pub gear: bool,
    /// The stick shakers and the pusher.
    pub stall: Stall,
    /// What is heard.
    pub player: Player,
    tested: bool,
}

impl Warnings {
    /// One step.
    pub fn step(&mut self, inputs: &Inputs, seconds: f64) {
        let flight = &inputs.flight;
        self.phase.step(flight, seconds);
        self.wrong = Wrong::look(flight, &inputs.configuration);
        self.gear = inputs.gear.warns(flight);
        self.stall.step(&inputs.stall, flight.on_ground, seconds);
        self.words = inputs.causes;
        self.words[Word::Configuration as usize] = self.wrong.any();
        let rings = self.master.step(&self.words, inputs.panel, inputs.pressed, self.phase.takeoff);
        self.sound(inputs, rings, seconds);
    }

    fn sound(&mut self, inputs: &Inputs, rings: bool, seconds: f64) {
        let flight = &inputs.flight;
        let [vmo, mmo] = if flight.slow { SLOW } else { [VMO, MMO] };
        if inputs.pressed {
            self.player.silence();
        }
        // LAMPTEST: the triple chime, and the bell after it
        let tested = std::mem::replace(&mut self.tested, inputs.lamp_test);
        let begins = inputs.lamp_test && !tested;
        if rings || begins {
            self.player.ask(Sound::Triple);
        }
        if inputs.caution {
            self.player.ask(Sound::Single);
        }
        let bell = self.master.bell || (inputs.lamp_test && !self.player.chimes());
        self.player.step(
            &[
                (Sound::Shaker, self.stall.shakes.contains(&true)),
                (Sound::Bell, bell),
                (Sound::Voice, inputs.voice),
                (Sound::Configuration, self.words[Word::Configuration as usize]),
                (Sound::Overspeed, flight.airspeed > vmo || flight.mach > mmo),
                (Sound::Gear, self.gear),
            ],
            inputs.tones,
            seconds,
        );
    }
}
