//! The modes in roll. AOM volume 2, PDF pages 159 and 160.
use super::inputs::Inputs;
use super::limits;

/// Degrees of bank from which a bank set with TCS is held. With less the wings are levelled.
const HOLDS: f64 = 6.0;
/// Under this many degrees of bank, for this many seconds, the heading of the moment is held.
const LEVEL: (f64, f64) = (3.0, 10.0);
/// Degrees of bank for each degree off the held heading. Estimate, until the law of HDG comes.
const GAIN: f64 = 1.0;

/// What is flown.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub enum Mode {
    /// None is chosen: wings level, then heading hold, or the bank that a pilot set with TCS.
    #[default]
    Basic,
    /// HDG.
    Heading,
}

impl Mode {
    /// Its word on the PFD, one of [`super::words::LATERAL`].
    pub fn word(self) -> &'static str {
        match self {
            Mode::Basic => "ROL",
            Mode::Heading => "HDG",
        }
    }
}

/// What the basic mode does.
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum Basic {
    /// It levels the wings, and they have been nearly level for so many seconds.
    Level(f64),
    /// It holds this heading.
    Heading(f64),
    /// It holds this bank.
    Roll(f64),
}

/// The mode in roll.
#[derive(Debug, Clone)]
pub struct Lateral {
    /// The one that is flown.
    pub mode: Mode,
    /// What the basic mode does.
    pub basic: Basic,
}

impl Default for Lateral {
    fn default() -> Self {
        Lateral { mode: Mode::Basic, basic: Basic::Level(0.0) }
    }
}

impl Lateral {
    /// Goes over to a mode. The basic one begins with level wings.
    pub fn choose(&mut self, mode: Mode) {
        *self = Lateral { mode, ..Default::default() };
    }

    /// The button of a mode: takes it off when it is on.
    pub fn toggle(&mut self, mode: Mode) {
        self.choose(if self.mode == mode { Mode::Basic } else { mode });
    }

    /// A pilot sets the bank; it is held afterwards, unless a mode is chosen.
    pub fn follow(&mut self, bank: f64) {
        let roll = bank.abs() >= HOLDS;
        self.basic = if roll { Basic::Roll(bank.clamp(-limits::BANK, limits::BANK)) } else { Basic::Level(0.0) };
    }

    /// Degrees of bank to fly.
    pub fn step(&mut self, inputs: &Inputs, seconds: f64) -> f64 {
        if self.mode != Mode::Basic {
            return 0.0; // its law comes with task 3 of issue #16
        }
        if let Basic::Level(since) = &mut self.basic {
            *since = if inputs.bank.abs() < LEVEL.0 { *since + seconds } else { 0.0 };
            if *since >= LEVEL.1 {
                self.basic = Basic::Heading(inputs.heading);
            }
        }
        match self.basic {
            Basic::Level(_) => 0.0,
            Basic::Roll(bank) => bank,
            Basic::Heading(held) => {
                let most = limits::BANK_HEADING;
                (limits::turn(inputs.heading, held) * GAIN).clamp(-most, most)
            }
        }
    }
}
