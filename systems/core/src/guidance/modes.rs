//! What the computer forgets without power: the modes, and what they want to be flown.
use super::feel::Feel;
use super::inputs::{Button, Inputs};
use super::lateral::{self, Lateral};
use super::panel::News;
use super::vertical::{self, Vertical};
use super::{Attitude, limits};

/// The modes; those of a computer that has just got power until something is chosen.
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
    feel: Feel,
}

impl Modes {
    /// No mode is chosen, in roll or in pitch: STBY is lit.
    pub fn standby(&self) -> bool {
        self.lateral.mode == lateral::Mode::Basic && self.vertical.mode == vertical::Mode::Pitch
    }

    fn drop(&mut self, inputs: &Inputs) {
        self.lateral.choose(lateral::Mode::Basic);
        self.vertical.choose(vertical::Mode::Pitch, inputs);
    }

    /// One press of a button that chooses a mode or a side.
    fn press(&mut self, button: Button, inputs: &Inputs) {
        match button {
            Button::Heading => self.lateral.toggle(lateral::Mode::Heading),
            Button::LevelChange => self.vertical.toggle(vertical::Mode::LevelChange, inputs),
            Button::VerticalSpeed => self.vertical.toggle(vertical::Mode::Speed, inputs),
            Button::Altitude => self.vertical.toggle(vertical::Mode::Altitude, inputs),
            Button::Bank => self.low_bank = !self.low_bank,
            Button::Standby => self.drop(inputs),
            Button::Couple => {
                self.right = !self.right;
                self.drop(inputs);
            }
            // the radios' modes and those of the FMS are still to come; the rest is not about modes
            _ => {}
        }
    }

    /// One step. `used` is whether the autopilot is on.
    pub(super) fn step(&mut self, inputs: &Inputs, news: &News, used: bool, seconds: f64) {
        self.feel.step(inputs, seconds);
        for button in Button::ALL {
            (0..news.pressed(button)).for_each(|_| self.press(button, inputs));
        }
        if news.altitude {
            self.vertical.reselect(inputs);
        }
        let steering = inputs.tcs[0] || inputs.tcs[1];
        if steering || !used && self.standby() {
            // a pilot flies, or nobody follows: it stays with the aircraft, so that nothing jumps afterwards
            self.lateral.follow(if steering { inputs.bank } else { 0.0 });
            self.vertical.follow(inputs, if steering { limits::PITCH_TCS } else { limits::PITCH });
            self.wanted = Attitude { pitch: inputs.pitch, bank: inputs.bank };
            return;
        }
        let bug = inputs.bugs[usize::from(self.right)];
        let bank = self.lateral.step(inputs, bug, self.low_bank, seconds);
        let slow = self.low_bank && self.lateral.mode == lateral::Mode::Heading;
        let most = limits::roll_rate(self.wanted.bank, slow) * seconds;
        self.wanted.bank = limits::toward(self.wanted.bank, bank, most);
        let pitch = self.vertical.step(inputs, news, &self.feel, seconds);
        let held = self.vertical.mode == vertical::Mode::Pitch;
        let most = limits::pitch_rate(held, inputs.true_speed) * seconds;
        self.wanted.pitch = limits::toward(self.wanted.pitch, pitch, most);
    }
}
