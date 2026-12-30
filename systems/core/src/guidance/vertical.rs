//! The modes in pitch. AOM volume 2, PDF pages 166 to 170.
use super::limits;

/// Degrees for one click of the pitch wheel. Estimate: no manual gives it.
const CLICK: f64 = 0.5;

/// What is flown.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub enum Mode {
    /// None is chosen: the pitch is held.
    #[default]
    Pitch,
    /// VS.
    Speed,
    /// FLCH.
    LevelChange,
    /// ALT.
    Altitude,
}

impl Mode {
    /// Its word on the PFD, one of [`super::words::VERTICAL`].
    pub fn word(self) -> &'static str {
        match self {
            Mode::Pitch => "PIT",
            Mode::Speed => "VS",
            Mode::LevelChange => "FLCH",
            Mode::Altitude => "ALT",
        }
    }
}

/// The mode in pitch.
#[derive(Debug, Default, Clone)]
pub struct Vertical {
    /// The one that is flown.
    pub mode: Mode,
    /// Degrees of pitch to fly. For the modes other than pitch hold their laws come with task 3 of issue #16.
    pub pitch: f64,
}

impl Vertical {
    /// Goes over to a mode, from the pitch of the moment.
    pub fn choose(&mut self, mode: Mode, pitch: f64) {
        *self = Vertical { mode, pitch: pitch.clamp(-limits::PITCH, limits::PITCH) };
    }

    /// The button of a mode: takes it off when it is on.
    pub fn toggle(&mut self, mode: Mode, pitch: f64) {
        self.choose(if self.mode == mode { Mode::Pitch } else { mode }, pitch);
    }

    /// A pilot sets the pitch, up to `most` degrees.
    pub fn follow(&mut self, pitch: f64, most: f64) {
        self.pitch = pitch.clamp(-most, most);
    }

    /// The pitch wheel. It moves the held pitch, and takes ALT off: jet, notes page 33, for the change to VS. FLCH does
    /// not mind it, as page 166 says; page 168 says otherwise.
    pub fn turn(&mut self, clicks: i32) {
        match self.mode {
            _ if clicks == 0 => {}
            Mode::Pitch => {
                // no further out than the limit, or than a pilot has set it with TCS
                let most = self.pitch.abs().max(limits::PITCH);
                self.pitch = (self.pitch + f64::from(clicks) * CLICK).clamp(-most, most);
            }
            Mode::Altitude => self.mode = Mode::Speed,
            Mode::Speed | Mode::LevelChange => {}
        }
    }
}
