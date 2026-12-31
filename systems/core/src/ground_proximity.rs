//! The ground proximity warning: AOM volume 2, PDF pages 887 to 899. An option in that book, normal equipment in the
//! first volume. It looks at [`curves`], says what is wrong twice, and says it again when it has become 20 % worse; the
//! red GPWS on the primary flight displays stays for as long as the cause does.
pub mod curves;
mod flight;
#[cfg(test)]
mod tests;
pub mod voice;

use curves::{ALERTS, ALL, Alert};
use flight::Flight;
use voice::{Speaker, Test, Voice};

/// How often an alert is said, and how much worse it must be to be said anew: page 887.
const TWICE: u8 = 2;
const WORSE: f64 = 1.2;
/// Seconds for which a cause must be there, and gone, to count: estimate.
const COMES: f64 = 0.5;
const GOES: f64 = 1.0;
/// Feet of altitude to be gained after a "pull up" for rising ground: page 890. And the seconds after which it is over
/// all the same, when the ground falls away and nobody climbs: estimate.
const GAIN: f64 = 300.0;
const GAIN_LASTS: f64 = 45.0;
/// Feet above which GS CNCL no longer counts once the aircraft has climbed through them: page 897.
const REARMS: f64 = 1000.0;
/// Feet over the ground that are called, page 897, and those above which a new approach begins: the radio altimeter's
/// range, an estimate.
const CALLS: [(f64, Voice); 2] = [(1000.0, Voice::OneThousand), (500.0, Voice::FiveHundred)];
const ANEW: f64 = 2500.0;
/// Seconds after which a call that found no gap is not worth hearing any more: estimate.
const STALE: f64 = 2.0;
/// Feet between two steps that nobody flies: the simulator has put the aircraft elsewhere, and all begins anew.
const JUMP: f64 = 500.0;

/// What it feels.
#[derive(Debug, Default, Clone)]
pub struct Inputs {
    /// The computer has power.
    pub powered: bool,
    /// It has failed.
    pub broken: bool,
    /// Air data computer 1 and attitude reference 1 answer.
    pub sensors: bool,
    /// The buttons FLAPS OVRR and GS CNCL have power.
    pub buttons: bool,
    /// The aircraft stands on its wheels.
    pub on_ground: bool,
    /// Feet by radio altimeter 1, None when it does not answer.
    pub height: Option<f64>,
    /// Feet of pressure altitude.
    pub altitude: f64,
    /// Feet a minute of the descent.
    pub sink: f64,
    /// Knots indicated.
    pub airspeed: f64,
    /// All three legs are down and locked.
    pub gear: bool,
    /// The flaps are set for landing.
    pub flaps: bool,
    /// FLAPS OVRR is pressed in: the computer takes the flaps as set.
    pub flaps_button: bool,
    /// Dots below the glide slope, None when no instrument landing system is received.
    pub below: Option<f64>,
    /// The decision height that the crew has chosen, in feet.
    pub decision: Option<f64>,
    /// A GS CNCL button was pressed.
    pub cancel: bool,
    /// The key GPWS on the TEST menu of a multifunction display is held.
    pub test: bool,
}

/// One alert's past.
#[derive(Debug, Default, Clone, Copy)]
struct Told {
    there: bool,
    /// Seconds for which the cause has been the other way round.
    turning: f64,
    said: u8,
    /// How bad it was when it was first said.
    bad: f64,
}

/// Its state.
#[derive(Debug, Default, Clone)]
pub struct GroundProximity {
    /// GPWS FAIL.
    pub fail: bool,
    /// The red GPWS.
    pub warns: bool,
    /// The amber BELOW GLIDE.
    pub below_glide: bool,
    /// The lamps in the GS CNCL buttons: mode 5 is silent.
    pub cancelled: bool,
    /// What is said now.
    pub voice: Option<Voice>,
    flight: Flight,
    told: [Told; ALERTS],
    speaker: Speaker,
    /// Which alert the voice is for.
    says: Option<Alert>,
    /// After rising ground: the altitude at which it was left, and the seconds since.
    gains: Option<(f64, f64)>,
    /// The calls that were made on this approach, the last one is MINIMUM; and one that waits, with its seconds.
    called: [bool; 3],
    call: Option<(Voice, f64)>,
    test: Option<Test>,
    key: bool,
}

impl GroundProximity {
    /// One step.
    pub fn step(&mut self, inputs: &Inputs, seconds: f64) {
        let works = inputs.powered && !inputs.broken && inputs.sensors;
        let Some(height) = inputs.height.filter(|_| works) else {
            *self = GroundProximity { fail: true, ..Default::default() };
            return;
        };
        if self.flight.last().is_some_and(|last| (last - height).abs() > JUMP) {
            *self = GroundProximity::default();
        }
        let last = self.flight.last();
        let (now, news) = self.flight.step(inputs, height, seconds);
        self.buttons(inputs, news.landed || news.goes_around, last.is_some_and(|last| last <= REARMS), height);

        let mut bad = if inputs.on_ground { [0.0; ALERTS] } else { curves::alerts(&now) };
        if self.cancelled {
            (bad[Alert::GlideHard as usize], bad[Alert::GlideSoft as usize]) = (0.0, 0.0);
        }
        let pulled = self.told[Alert::Rising as usize];
        self.told.iter_mut().zip(bad).for_each(|(told, bad)| told.step(bad, seconds));
        self.gain(inputs, pulled, seconds);
        let there = |alert: Alert| self.told[alert as usize].there;
        self.below_glide = there(Alert::GlideHard) || there(Alert::GlideSoft);
        self.warns = ALL[..Alert::GlideHard as usize].iter().any(|&alert| there(alert)) || self.gains.is_some();

        let anew = inputs.on_ground || news.goes_around || height > ANEW;
        self.calls(inputs, anew || now.climb.is_some(), last, height);
        self.speak(&bad, seconds);
        self.voice = self.speaker.voice;
        self.fail = false;
        self.test(inputs, seconds);
    }

    /// Another sound was more important: what was not heard is said again. To be called after a step whose voice was lost.
    pub fn unheard(&mut self) {
        (self.speaker, self.voice) = (Speaker::default(), None);
        if let Some(alert) = self.says.take() {
            let told = &mut self.told[alert as usize];
            told.said = told.said.saturating_sub(1);
        }
    }

    /// GS CNCL: pressed again it lets go. A landing, a go-around and a climb through 1,000 ft let go by themselves.
    fn buttons(&mut self, inputs: &Inputs, over: bool, was_low: bool, height: f64) {
        self.cancelled ^= inputs.cancel;
        self.cancelled &= inputs.buttons && !over && !(was_low && height > REARMS);
    }

    /// Keeps the warning after a "pull up" for rising ground until enough altitude is gained.
    fn gain(&mut self, inputs: &Inputs, before: Told, seconds: f64) {
        let rising = self.told[Alert::Rising as usize];
        if before.there && !rising.there && before.said > TWICE {
            self.gains = Some((inputs.altitude, 0.0));
        }
        self.gains = self.gains.map(|(from, time)| (from, time + seconds)).filter(|&(from, time)| {
            !inputs.on_ground && !rising.there && inputs.altitude < from + GAIN && time < GAIN_LASTS
        });
    }

    /// The heights that are called once on each approach. `silent` while there is none.
    fn calls(&mut self, inputs: &Inputs, silent: bool, last: Option<f64>, height: f64) {
        if silent {
            (self.called, self.call) = ([false; 3], None);
            return;
        }
        let decision = inputs.decision.filter(|_| inputs.gear).map(|feet| (feet, Voice::Minimum));
        let calls = CALLS.into_iter().map(Some).chain([decision]);
        for (call, called) in calls.zip(&mut self.called) {
            if let Some((feet, voice)) = call
                && !*called
                && height <= feet
                && last.is_some_and(|last| last > feet)
            {
                (*called, self.call) = (true, Some((voice, 0.0)));
            }
        }
    }

    /// Chooses what is said next. "Pull up" does not wait for the end of another voice.
    fn speak(&mut self, bad: &[f64; ALERTS], seconds: f64) {
        self.speaker.step(seconds);
        self.call = self.call.map(|(voice, time)| (voice, time + seconds)).filter(|&(_, time)| time < STALE);
        if self.speaker.voice.is_none() {
            self.says = None;
        }
        let next = ALL.into_iter().find(|&alert| self.told[alert as usize].speaks(alert, bad[alert as usize]));
        let urgent = next == Some(Alert::PullUp) && self.says != next;
        if !self.speaker.ready() && !urgent {
            return;
        }
        // the calls go before the glide slope, and "terrain" while altitude is gained before both: estimate
        let red = next.filter(|&alert| (alert as usize) < Alert::GlideHard as usize);
        if red.is_none() && self.gains.is_some() {
            self.speaker.say(Voice::Terrain);
        } else if let Some((voice, _)) = self.call.take_if(|_| red.is_none()) {
            self.speaker.say(voice);
        } else if let Some(alert) = next {
            let pulls = alert == Alert::Rising && self.told[alert as usize].said >= TWICE;
            self.told[alert as usize].count(alert, bad[alert as usize]);
            self.says = Some(alert);
            self.speaker.say(if pulls { Voice::PullUp } else { Voice::of(alert) });
        }
    }

    /// The self test, on the ground alone. It shows GPWS FAIL all the time, page 897.
    fn test(&mut self, inputs: &Inputs, seconds: f64) {
        let held = std::mem::replace(&mut self.key, inputs.test);
        if inputs.test && !held && self.test.is_none() {
            self.test = Some(Test::default());
        }
        let runs = |test: &mut Test| inputs.on_ground && test.step(inputs.test, seconds);
        self.test = self.test.take().and_then(|mut test| runs(&mut test).then_some(test));
        if let Some(test) = &self.test {
            [self.below_glide, self.warns] = test.shows();
            (self.fail, self.voice) = (true, test.voice());
        }
    }
}

impl Told {
    /// Follows its cause, a little late both ways.
    fn step(&mut self, bad: f64, seconds: f64) {
        self.turning = if (bad >= 1.0) == self.there { 0.0 } else { self.turning + seconds };
        if self.turning >= if self.there { GOES } else { COMES } {
            *self = Told { there: !self.there, ..Default::default() };
        }
    }

    /// Whether it is to be said now. "Pull up" for rising ground goes on for as long as the ground rises: page 890.
    fn speaks(&self, alert: Alert, bad: f64) -> bool {
        self.there && bad >= 1.0 && (self.said < TWICE || alert == Alert::Rising || bad >= self.bad * WORSE)
    }

    /// Counts what is said. What has become worse begins anew; rising ground does not go back to "terrain".
    fn count(&mut self, alert: Alert, bad: f64) {
        if self.said == 0 || (self.said >= TWICE && alert != Alert::Rising) {
            (self.bad, self.said) = (bad, 0);
        }
        self.said = self.said.saturating_add(1);
    }
}
