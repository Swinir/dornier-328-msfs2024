//! The flight guidance: autopilot, yaw damper and flight director. It decides which mode is flown and which pitch and
//! bank to fly; what moves the surfaces to get there is not here.
//!
//! The rules are those of the operating manual volume 2 of the turboprop, by PDF page, as issue #16 tells them. "Jet"
//! marks what is known from the training manual ATA 22 of the 328-300 alone: a first guess for the turboprop.
//!
//! Signs: nose up and right are positive. So far it has the panel, the basic modes and what takes the autopilot on and
//! off. HDG, VS, ALT and FLCH can be chosen but have no law yet: they fly wings level and the pitch of the moment.
use crate::faults::{Fault, Faults};
use crate::power::Power;

pub mod engage;
pub mod inputs;
pub mod lateral;
pub mod limits;
pub mod panel;
pub mod vertical;
pub mod words;
pub use engage::{Autopilot, Warning};
use engage::{Engage, Servos};
pub use inputs::{Button, Inputs};
use lateral::Lateral;
use panel::Panel;
use vertical::Vertical;

/// The breakers of the computer (IAC 1), of the panel, and of the servos of autopilot and yaw damper. That the whole
/// panel hangs on A16 is an estimate: the list, PDF page 291, has it for the left half.
const COMPUTER: &str = "A14";
const PANEL: &str = "A16";
const SERVOS: [&str; 2] = ["C5", "C6"];

/// Degrees to fly.
#[derive(Debug, Default, Clone, Copy, PartialEq)]
pub struct Attitude {
    /// Nose up.
    pub pitch: f64,
    /// Right wing down.
    pub bank: f64,
}

/// What the flight director's bars show. PDF pages 159, 166 and 518.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
#[allow(missing_docs)]
pub enum Bars {
    #[default]
    Hidden,
    Pitch,
    Both,
}

/// The state of the guidance.
#[derive(Debug, Default, Clone)]
pub struct Guidance {
    /// Autopilot and yaw damper.
    pub engage: Engage,
    /// The computer runs.
    pub alive: bool,
    /// The modes; those of a computer that has just got power until something is chosen.
    pub modes: Modes,
    panel: Panel,
}

/// What the computer forgets without power.
#[derive(Debug, Default, Clone)]
pub struct Modes {
    /// The mode in roll.
    pub lateral: Lateral,
    /// The mode in pitch.
    pub vertical: Vertical,
    /// The BANK button: 17 degrees in HDG instead of 27. High after power-up: jet, page 43.
    pub low_bank: bool,
    /// CPL: the right PFD is followed instead of the left one. The left one after power-up: PDF page 158.
    pub right: bool,
    /// The pitch and bank to fly now, on the way to those that the modes want.
    pub wanted: Attitude,
}

impl Modes {
    /// No mode is chosen, in roll or in pitch: STBY is lit.
    pub fn standby(&self) -> bool {
        self.lateral.mode == lateral::Mode::Basic && self.vertical.mode == vertical::Mode::Pitch
    }

    fn drop(&mut self, pitch: f64) {
        self.lateral.choose(lateral::Mode::Basic);
        self.vertical.choose(vertical::Mode::Pitch, pitch);
    }

    /// One press of a button that chooses a mode or a side.
    fn press(&mut self, button: Button, pitch: f64) {
        match button {
            Button::Heading => self.lateral.toggle(lateral::Mode::Heading),
            Button::LevelChange => self.vertical.toggle(vertical::Mode::LevelChange, pitch),
            Button::VerticalSpeed => self.vertical.toggle(vertical::Mode::Speed, pitch),
            Button::Altitude => self.vertical.toggle(vertical::Mode::Altitude, pitch),
            Button::Bank => self.low_bank = !self.low_bank,
            Button::Standby => self.drop(pitch),
            Button::Couple => {
                self.right = !self.right;
                self.drop(pitch);
            }
            // the radios' modes and those of the FMS are still to come; the rest is not about modes
            _ => {}
        }
    }
}

impl Guidance {
    /// One step, after the electrics.
    pub fn step(&mut self, inputs: &Inputs, power: Power, faults: Faults, seconds: f64) {
        self.alive = power.fed(COMPUTER) && !faults.has(Fault::Guidance);
        let servo = |i: usize, broken: &[Fault]| {
            self.alive && power.fed(SERVOS[i]) && !broken.iter().any(|&fault| faults.has(fault))
        };
        let servos = Servos {
            autopilot: servo(0, &[Fault::ServoAileron, Fault::ServoElevator]),
            yaw_damper: servo(1, &[Fault::ServoRudder]),
        };
        let news = self.panel.news(inputs, power.fed(PANEL));
        self.engage.step(&news, servos, inputs, seconds);
        if !self.alive {
            self.modes = Modes::default();
            return;
        }

        for button in Button::ALL {
            (0..news.pressed(button)).for_each(|_| self.modes.press(button, inputs.pitch));
        }
        let steering = inputs.tcs[0] || inputs.tcs[1];
        let modes = &mut self.modes;
        // nobody follows it: it stays with the aircraft, so that nothing jumps when somebody begins to
        let idle = !self.engage.on && modes.standby();
        if steering || idle {
            modes.lateral.follow(if steering { inputs.bank } else { 0.0 });
            modes.vertical.follow(inputs.pitch, if steering { limits::PITCH_TCS } else { limits::PITCH });
            modes.wanted = Attitude { pitch: inputs.pitch, bank: inputs.bank };
            return;
        }
        modes.vertical.turn(news.clicks);
        let bank = modes.lateral.step(inputs, seconds);
        modes.wanted.bank = limits::toward(modes.wanted.bank, bank, limits::roll_rate(modes.wanted.bank) * seconds);
        modes.wanted.pitch = limits::toward(modes.wanted.pitch, modes.vertical.pitch, limits::PITCH_RATE * seconds);
    }

    /// What the autopilot's light and the PFD show.
    pub fn autopilot(&self, inputs: &Inputs) -> Autopilot {
        match self.engage.on {
            false => Autopilot::Off,
            true if inputs.tcs[0] || inputs.tcs[1] => Autopilot::Steered,
            true => Autopilot::On,
        }
    }

    /// The pitch and bank that the servos must fly. None: they let go.
    pub fn orders(&self, inputs: &Inputs) -> Option<Attitude> {
        (self.autopilot(inputs) == Autopilot::On).then_some(self.modes.wanted)
    }

    /// The words of the flown modes, in roll and in pitch. None while neither autopilot nor flight director is used.
    pub fn words(&self) -> [&'static str; 2] {
        if !self.alive || !self.engage.on && self.modes.standby() {
            return [""; 2];
        }
        [self.modes.lateral.mode.word(), self.modes.vertical.mode.word()]
    }

    /// The flight director's bars: a mode in roll shows both, one in pitch alone only its own.
    pub fn bars(&self) -> Bars {
        let modes = &self.modes;
        match (modes.lateral.mode, modes.vertical.mode) {
            _ if !self.alive => Bars::Hidden,
            (lateral::Mode::Basic, vertical::Mode::Pitch) => Bars::Hidden,
            (lateral::Mode::Basic, _) => Bars::Pitch,
            _ => Bars::Both,
        }
    }
}

#[cfg(test)]
#[path = "guidance/tests.rs"]
mod tests;
