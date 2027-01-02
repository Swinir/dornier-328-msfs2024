//! The modes in roll. AOM volume 2, PDF pages 159 to 164.
use super::inputs::{Inputs, Source};
use super::laws::heading;
use super::limits;

/// Degrees of bank from which a bank set with TCS is held. With less the wings are levelled.
const HOLDS: f64 = 6.0;
/// Under this many degrees of bank, for this many seconds, the heading of the moment is held.
const LEVEL: (f64, f64) = (3.0, 10.0);

/// What is flown.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub enum Mode {
    /// None is chosen: wings level, then heading hold, or the bank that a pilot set with TCS.
    #[default]
    Basic,
    /// HDG.
    Heading,
    /// To a VOR, chosen with NAV.
    Vor,
    /// To a VOR, chosen with APP: it follows more closely.
    VorApproach,
    /// To a localizer, chosen with NAV: no glideslope.
    Localizer,
    /// To a localizer, chosen with APP: the glideslope follows.
    Ils,
    /// The back course of a localizer.
    BackCourse,
    /// Along the route of the FMS, chosen with NAV. PDF page 162.
    Lnav,
}

impl Mode {
    /// Its word on the PFD, one of [`super::words::LATERAL`].
    pub fn word(self) -> &'static str {
        match self {
            Mode::Basic => "ROL",
            Mode::Heading => "HDG",
            Mode::Vor => "VOR",
            Mode::VorApproach => "*VOR",
            Mode::Localizer | Mode::Ils => "LOC",
            Mode::BackCourse => "BC",
            Mode::Lnav => "LNAV",
        }
    }

    /// The source that a navigation mode flies to; None for the other modes.
    pub fn source(self) -> Option<Source> {
        match self {
            Mode::Vor | Mode::VorApproach => Some(Source::Vor),
            Mode::Localizer | Mode::Ils | Mode::BackCourse => Some(Source::Localizer),
            Mode::Lnav => Some(Source::Fms),
            Mode::Basic | Mode::Heading => None,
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
    /// A radio mode that waits for its beam, while HDG is flown.
    pub armed: Option<Mode>,
}

impl Default for Lateral {
    fn default() -> Self {
        Lateral { mode: Mode::Basic, basic: Basic::Level(0.0), armed: None }
    }
}

impl Lateral {
    /// Goes over to a mode. The basic one begins with level wings.
    pub fn choose(&mut self, mode: Mode) {
        *self = Lateral { mode, ..Default::default() };
    }

    /// The button of a mode: takes it off when it is on. HDG while a radio mode waits takes that one off.
    pub fn toggle(&mut self, mode: Mode) {
        if mode == Mode::Heading && self.mode != Mode::Lnav && self.armed.take().is_some() {
            return;
        }
        self.choose(if self.mode == mode { Mode::Basic } else { mode });
    }

    /// The button of a radio mode: arms it with HDG flown, or takes it off. True: it was armed now. LNAV goes on being
    /// flown until what was previewed beside it is captured: PDF page 166.
    pub fn arm(&mut self, mode: Mode) -> bool {
        if self.armed == Some(mode) {
            self.armed = None;
        } else if self.mode == mode {
            self.choose(Mode::Basic);
        } else {
            if self.mode != Mode::Lnav {
                self.choose(Mode::Heading);
            }
            self.armed = Some(mode);
            return true;
        }
        false
    }

    /// A pilot sets the bank; it is held afterwards, unless a mode is chosen.
    pub fn follow(&mut self, bank: f64) {
        let roll = bank.abs() >= HOLDS;
        self.basic = if roll { Basic::Roll(bank.clamp(-limits::BANK, limits::BANK)) } else { Basic::Level(0.0) };
    }

    /// The heading is gone: wings that are level stay so, and a heading that was held is given up, which is the answer.
    pub fn lose(&mut self) -> bool {
        let held = self.mode == Mode::Basic && matches!(self.basic, Basic::Heading(_));
        if !matches!(self.basic, Basic::Roll(_)) {
            self.basic = Basic::Level(0.0);
        }
        held
    }

    /// Degrees of bank to fly in HDG and in the basic mode. `bug` is the heading bug of the coupled side, `low` the BANK
    /// button.
    pub fn step(&mut self, inputs: &Inputs, bug: f64, low: bool, seconds: f64) -> f64 {
        let to = |heading, most| heading::bank(inputs.heading, heading, inputs.true_speed, most);
        if self.mode == Mode::Heading {
            return to(bug, limits::BANKS_HEADING[usize::from(low)]);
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
            Basic::Heading(held) => to(held, limits::BANKS_HEADING[0]),
        }
    }
}
