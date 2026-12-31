//! The traffic alert and collision avoidance system (TCAS): AOM volume 2, PDF pages 866 to 885. That book says what the
//! crew sees and hears. When it does so comes from the FAA's booklet "Introduction to TCAS II, version 7.1", table 2 and
//! the chapter on its logic. The words are those of the book, which are older than that version. The others' own systems
//! do not answer ours: the simulator's traffic knows nothing of it.
pub mod advice;
#[cfg(test)]
mod tests;
mod threat;
mod tracks;
pub mod voice;

use advice::{Advice, Adviser};
use threat::Level;
use tracks::Tracks;
pub use tracks::{Reading, Seen, Track};
use voice::{Speaker, Voice};

/// How many others it can show: page 884.
pub const MOST: usize = 12;
/// Seconds of its self test: page 871. The first voice is heard at once, the last one after it.
const TEST: f64 = 8.0;
/// Seconds without news of the traffic after which its receiver counts as dead: estimate.
const LOST: f64 = 10.0;
/// Feet over the ground under which it gives no commands and is silent, and under which it asks for no descent. Each in
/// the descent and in the climb: page 879.
const SILENT: [f64; 2] = [900.0, 1100.0];
const NO_DESCENT: [f64; 2] = [1000.0, 1200.0];
/// Feet of the radio altimeter under which our aircraft counts as on the ground: the booklet's page 28.
const STANDS: f64 = 50.0;

/// What the crew has chosen on the radio management units.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub enum Mode {
    /// The transponder gives it nothing: TCAS OFF.
    #[default]
    Off,
    /// Traffic only.
    TrafficOnly,
    /// Traffic and commands.
    Full,
}

/// What the screens say about it. The numbers are those of `L:DO328_TCAS_STATE`.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub enum State {
    /// TCAS OFF.
    #[default]
    Off,
    /// TA ONLY.
    TrafficOnly,
    /// It works in full, and nothing is written.
    Full,
    /// TCAS TEST.
    Test,
    /// TCAS FAIL.
    Fail,
}

/// What it feels.
#[derive(Debug, Default, Clone)]
pub struct Inputs {
    /// The computer has power.
    pub powered: bool,
    /// It has failed.
    pub broken: bool,
    /// The chosen mode.
    pub mode: Mode,
    /// Feet over the ground, None when no radio altimeter answers.
    pub height: Option<f64>,
    /// Feet of pressure altitude, None when no air data computer answers.
    pub pressure: Option<f64>,
    /// The aircraft stands on its wheels.
    pub on_ground: bool,
    /// Feet a minute of our own climb.
    pub climb: f64,
    /// The ground proximity warning speaks, which is more important.
    pub muted: bool,
    /// The key TCAS on a TEST menu is held.
    pub test: bool,
    /// Where we are, and the others: only when there is news of them.
    pub reading: Option<Reading>,
}

/// Its state.
#[derive(Debug, Default, Clone)]
pub struct Traffic {
    /// What the screens say.
    pub state: State,
    /// The command to the crew.
    pub advice: Option<Advice>,
    /// Too low for commands, and for a descent.
    low: [bool; 2],
    tracks: Tracks,
    adviser: Adviser,
    speaker: Speaker,
    /// Seconds since the last news.
    old: f64,
    /// Seconds since the self test began.
    test: Option<f64>,
    key: bool,
}

impl Traffic {
    /// One step.
    pub fn step(&mut self, inputs: &Inputs, seconds: f64) {
        self.old = if inputs.reading.is_some() { 0.0 } else { self.old + seconds };
        if !inputs.powered {
            *self = Traffic { state: State::Fail, old: self.old, key: inputs.test, ..Default::default() };
            return;
        }
        self.speaker.step(seconds);
        let height = inputs.height.filter(|_| !inputs.broken && self.old < LOST && inputs.pressure.is_some());
        self.testing(inputs.test, height.is_some(), seconds);
        let Some(height) = height else {
            (self.state, self.advice) = (State::Fail, None);
            (self.tracks, self.adviser) = Default::default();
            return;
        };
        self.state = match (self.test, inputs.mode) {
            (Some(_), _) => State::Test,
            (_, Mode::Off) => State::Off,
            (_, Mode::TrafficOnly) => State::TrafficOnly,
            (_, Mode::Full) => State::Full,
        };
        if matches!(self.state, State::Off | State::Test) {
            (self.tracks, self.adviser) = Default::default();
        } else if let Some(reading) = &inputs.reading {
            self.look(inputs, reading, height);
        }
        self.advice = if self.state == State::Test { Some(Advice::TEST) } else { self.adviser.advice };
    }

    /// Once a second, as the real one.
    fn look(&mut self, inputs: &Inputs, reading: &Reading, height: f64) {
        self.tracks.take(reading);
        for (low, limits) in self.low.iter_mut().zip([SILENT, NO_DESCENT]) {
            *low = height < limits[usize::from(*low)];
        }
        let [low, near] = self.low;
        let level = Level::of(height, inputs.pressure.unwrap_or_default());
        let commands = inputs.mode == Mode::Full && !low;
        let ground = threat::ground(height, reading.altitude);
        let stands = inputs.on_ground || height < STANDS;
        let news = self.tracks.judge(level, inputs.climb, ground, stands, commands);
        let threats: Vec<Track> = self.tracks.seen(Seen::Threat).copied().collect();
        let said = self.adviser.step(&threats, level, inputs.climb, (height, near), commands);
        if low {
            return;
        }
        if let Some(voice) = said {
            self.speaker.say(voice);
        } else if news && threats.is_empty() {
            self.speaker.say(Voice::Traffic);
        }
    }

    fn testing(&mut self, key: bool, passes: bool, seconds: f64) {
        if key && !self.key && self.test.is_none() {
            self.test = Some(0.0);
            self.speaker.say(Voice::Test);
        }
        self.key = key;
        let Some(time) = &mut self.test else { return };
        *time += seconds;
        if *time >= TEST {
            self.test = None;
            self.speaker.say(if passes { Voice::TestPass } else { Voice::TestFail });
        }
    }

    /// What is said now.
    pub fn voice(&self, inputs: &Inputs) -> Option<Voice> {
        self.speaker.voice.filter(|_| !inputs.muted)
    }

    /// The lamps in the TCAS ALERT buttons: page 885.
    pub fn alerts(&self) -> bool {
        self.state == State::Test || self.tracks.all().any(|track| track.seen >= Seen::Alert)
    }

    /// What the screens show of the other one with this number. Those that matter less are left out as long as one
    /// alerts: page 884.
    pub fn shown(&self, id: u32) -> (Seen, f64) {
        let one = self.tracks.all().find(|track| track.id == id);
        let hidden = |seen: Seen| seen == Seen::Other && self.alerts();
        one.filter(|track| !hidden(track.seen)).map_or((Seen::Not, 0.0), |track| (track.seen, track.climb))
    }
}
