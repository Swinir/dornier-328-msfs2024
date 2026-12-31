//! One player for all sounds, so that two never run over each other. The kinds are those of AOM volume 1, PDF page 196,
//! and volume 2, pages 315, 363, 682 and 719. Their order and the lengths of the chimes are estimates.

/// The sounds, the most important first.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Sound {
    /// The stick shaker's rattle.
    Shaker,
    /// The fire bell.
    Bell,
    /// The voice of the ground proximity warning, which itself says which: `ground_proximity/voice.rs`.
    Voice,
    /// The horn of the take-off configuration.
    Configuration,
    /// Too fast.
    Overspeed,
    /// The gear horn, high and low.
    Gear,
    /// Three strokes: a red word.
    Triple,
    /// One stroke: an amber message.
    Single,
}

/// Seconds that each chime takes, and that are quiet after it.
const TRIPLE: f64 = 3.45;
const SINGLE: f64 = 0.65;
const PAUSE: f64 = 0.3;
/// Seconds after which a single chime that found no gap is not worth hearing any more.
const STALE: f64 = 5.0;

/// The player.
#[derive(Debug, Default, Clone)]
pub struct Player {
    /// What is heard now.
    pub heard: Option<Sound>,
    left: f64,
    pause: f64,
    triple: bool,
    single: f64,
}

impl Player {
    /// Asks for a chime. Others are given to [`Player::step`] for as long as they last.
    pub fn ask(&mut self, chime: Sound) {
        match chime {
            Sound::Triple => self.triple = true,
            _ => self.single = STALE,
        }
    }

    /// A MASTER button: no chime follows.
    pub fn silence(&mut self) {
        (self.triple, self.single, self.left) = (false, 0.0, 0.0);
    }

    /// Whether the triple chime is heard, about to be, or just over.
    pub fn chimes(&self) -> bool {
        self.triple || self.heard == Some(Sound::Triple) || self.pause > 0.0
    }

    /// One step. `lasting` has those that are asked for now, the most important first. They cut a chime off. The voice
    /// does not come from the tone generators, `powered`, but from a computer of its own: volume 2, page 899.
    pub fn step(&mut self, lasting: &[(Sound, bool)], powered: bool, seconds: f64) {
        if !powered {
            let speaks = lasting.contains(&(Sound::Voice, true));
            *self = Player { heard: speaks.then_some(Sound::Voice), ..Default::default() };
            return;
        }
        (self.single, self.pause) = ((self.single - seconds).max(0.0), (self.pause - seconds).max(0.0));
        if let Some(&(sound, _)) = lasting.iter().find(|one| one.1) {
            (self.heard, self.left, self.pause) = (Some(sound), 0.0, 0.0);
            return;
        }
        self.left = (self.left - seconds).max(0.0);
        if self.left > 0.0 && !(self.triple && self.heard == Some(Sound::Single)) {
            return;
        }
        if matches!(self.heard.take(), Some(Sound::Triple | Sound::Single)) {
            self.pause = PAUSE;
        }
        if self.pause > 0.0 {
            return;
        }
        if std::mem::take(&mut self.triple) {
            (self.heard, self.left) = (Some(Sound::Triple), TRIPLE);
        } else if std::mem::take(&mut self.single) > 0.0 {
            (self.heard, self.left) = (Some(Sound::Single), SINGLE);
        }
    }
}
