//! What the ground proximity warning says: AOM volume 2, PDF pages 888 to 898. How long the voices take and the
//! pauses between them are estimates.
use super::curves::Alert;

/// The voices. Their numbers are those of `L:DO328_GPWS_VOICE`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Voice {
    /// "Sink rate".
    SinkRate = 1,
    /// "Whoop whoop, pull up".
    PullUp,
    /// "Terrain".
    Terrain,
    /// "Don't sink".
    DontSink,
    /// "Too low, gear".
    TooLowGear,
    /// "Too low, terrain".
    TooLowTerrain,
    /// "Too low, flaps".
    TooLowFlaps,
    /// "Glideslope", softly.
    Glideslope,
    /// "Glideslope", loud.
    GlideslopeLoud,
    /// "One thousand".
    OneThousand,
    /// "Five hundred".
    FiveHundred,
    /// "Minimum".
    Minimum,
}

impl Voice {
    /// The one of an alert.
    pub fn of(alert: Alert) -> Voice {
        match alert {
            Alert::PullUp => Voice::PullUp,
            Alert::Rising | Alert::RisingFlaps => Voice::Terrain,
            Alert::Terrain => Voice::TooLowTerrain,
            Alert::Gear => Voice::TooLowGear,
            Alert::Flaps => Voice::TooLowFlaps,
            Alert::Sinks => Voice::SinkRate,
            Alert::Loses => Voice::DontSink,
            Alert::GlideHard => Voice::GlideslopeLoud,
            Alert::GlideSoft => Voice::Glideslope,
        }
    }

    /// Seconds that it takes.
    pub fn lasts(self) -> f64 {
        match self {
            Voice::PullUp => 2.0,
            Voice::TooLowGear | Voice::TooLowTerrain | Voice::TooLowFlaps => 1.4,
            Voice::Terrain | Voice::Minimum => 0.8,
            _ => 1.0,
        }
    }

    /// Seconds of silence after it. The loud "glideslope" comes faster than the soft one, page 896.
    fn pause(self) -> f64 {
        if self == Voice::Glideslope { 2.0 } else { 0.5 }
    }
}

/// Says one voice after the other.
#[derive(Debug, Default, Clone)]
pub struct Speaker {
    /// What is said now.
    pub voice: Option<Voice>,
    left: f64,
    quiet: f64,
}

impl Speaker {
    /// Begins a voice, whatever was said.
    pub fn say(&mut self, voice: Voice) {
        *self = Speaker { voice: Some(voice), left: voice.lasts(), quiet: 0.0 };
    }

    /// Whether the last voice and its pause are over.
    pub fn ready(&self) -> bool {
        self.voice.is_none() && self.quiet <= 0.0
    }

    /// Time goes by.
    pub fn step(&mut self, seconds: f64) {
        (self.left, self.quiet) = (self.left - seconds, self.quiet - seconds);
        if self.left <= 0.0
            && let Some(over) = self.voice.take()
        {
            self.quiet = over.pause();
        }
    }
}

/// The self test's short part, page 897: GPWS FAIL is there all the time, BELOW GLIDE with the first voice and GPWS with
/// the second.
const SHORT: [Voice; 2] = [Voice::Glideslope, Voice::PullUp];
/// What follows when the key was held long enough, page 898.
const LONG: [Voice; 13] = [
    Voice::SinkRate,
    Voice::PullUp,
    Voice::Terrain,
    Voice::PullUp,
    Voice::DontSink,
    Voice::TooLowTerrain,
    Voice::TooLowGear,
    Voice::TooLowFlaps,
    Voice::TooLowTerrain,
    Voice::Glideslope,
    Voice::OneThousand,
    Voice::FiveHundred,
    Voice::Minimum,
];
/// Seconds for which the key is held for the long part: page 897. Page 496 has 4.
const HELD: f64 = 3.0;

/// The self test while it runs.
#[derive(Debug, Default, Clone)]
pub struct Test {
    said: usize,
    held: f64,
    released: bool,
    speaker: Speaker,
}

impl Test {
    /// One step with the key held or not. False when it is over.
    pub fn step(&mut self, key: bool, seconds: f64) -> bool {
        self.released |= !key;
        if !self.released {
            self.held += seconds;
        }
        self.speaker.step(seconds);
        if !self.speaker.ready() {
            return true;
        }
        let long: &[Voice] = if self.held >= HELD { &LONG } else { &[] };
        let Some(&next) = SHORT.iter().chain(long).nth(self.said) else {
            return false;
        };
        self.said += 1;
        self.speaker.say(next);
        true
    }

    /// What it says.
    pub fn voice(&self) -> Option<Voice> {
        self.speaker.voice
    }

    /// Whether it shows BELOW GLIDE and GPWS.
    pub fn shows(&self) -> [bool; 2] {
        [self.said == 1, self.said == 2].map(|shows| shows && self.speaker.voice.is_some())
    }
}
