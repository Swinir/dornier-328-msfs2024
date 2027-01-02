//! The modes in pitch. AOM volume 2, PDF pages 164 to 170.
use super::feel::{self, Feel};
use super::inputs::{Inputs, Profile};
use super::laws::{altitude, speed};
use super::limits;
use super::panel::News;

/// Degrees, and feet a minute, for one click of the pitch wheel. Estimates: no manual gives them.
const CLICK: (f64, f64) = (0.5, 100.0);
/// Feet a minute at most that the wheel sets. Estimate.
const STEEPEST: f64 = 6000.0;
/// Feet a minute that count as climbing or descending. Estimate.
const MOVES: f64 = 100.0;
/// Feet by which an altitude may have been passed and is captured all the same. PDF page 169.
const LATE: f64 = 250.0;
/// Feet, and feet a minute, under which the capture is over. PDF page 169: 25 ft and 5 ft/s.
const THERE: (f64, f64) = (25.0, 300.0);
/// Knots a second at most in FLCH, and knots that the speed protection keeps to the limit. Estimates.
const FASTER: f64 = 1.0;
/// See [`FASTER`].
const MARGIN: f64 = 5.0;
/// Seconds without progress in FLCH after which the power does not fit. Estimate.
const STUCK: f64 = 10.0;
/// Feet from the path of the descent, or from an altitude, within which VNAV is on it. Estimate.
const ON_PATH: f64 = 100.0;
/// Feet a minute that VPTH adds to the sink for each foot above its path, and at most. Estimates.
const BACK: (f64, f64) = (5.0, 1000.0);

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
    /// ASEL: it levels off at the selected altitude.
    Capture,
    /// ALT.
    Altitude,
    /// GS: down the glideslope.
    Glide,
    /// VPTH: down the path of the FMS, in VNAV alone.
    Path,
    /// T/O: the pitch for the take-off.
    TakeOff,
    /// GA: the same after a missed approach.
    GoAround,
}

impl Mode {
    /// Its word on the PFD, one of [`super::words::VERTICAL`].
    pub fn word(self) -> &'static str {
        match self {
            Mode::Pitch => "PIT",
            Mode::Speed => "VS",
            Mode::LevelChange => "FLCH",
            Mode::Capture => "ASEL",
            Mode::Altitude => "ALT",
            Mode::Glide => "GS",
            Mode::Path => "VPTH",
            Mode::TakeOff => "T/O",
            Mode::GoAround => "GA",
        }
    }

    /// It follows an altitude or a speed, so it needs the air data.
    pub fn measures(self) -> bool {
        !self.launches() && self != Mode::Pitch
    }

    /// Take-off or go-around: a pitch of its own, with the wings level unless a mode in roll is chosen.
    pub fn launches(self) -> bool {
        matches!(self, Mode::TakeOff | Mode::GoAround)
    }
}

/// The mode in pitch, and what each of them holds.
#[derive(Debug, Default, Clone)]
pub struct Vertical {
    /// The one that is flown.
    pub mode: Mode,
    /// The selected altitude will be captured: ASEL in white.
    pub armed: bool,
    /// Degrees of pitch.
    pub pitch: f64,
    /// Feet a minute.
    pub climb: f64,
    /// Knots indicated.
    pub airspeed: f64,
    /// Feet, in ASEL and ALT; in FLCH how far it has come.
    pub altitude: f64,
    /// The speed protection flies: FGC OVSP PROTECT.
    pub limiting: bool,
    /// In FLCH the power does not take it to the selected altitude: FGC FLCH MISMANAGE.
    pub mismanaged: bool,
    /// There are no air data: no altitude is captured and no speed is kept.
    pub blind: bool,
    /// VNAV: the altitudes, the speed and the path come from the FMS, held back by the selector. PDF page 170.
    pub vnav: bool,
    /// In VFLCH a speed that the crew has given is kept instead of the FMS's: PDF page 167.
    own_speed: bool,
    /// The selector and the FMS both want us lower than we are: the path is taken once it is reached.
    lower: bool,
    before: Mode,
    left: Option<f64>,
    declined: bool,
    stuck: f64,
}

/// The selector and the FMS both want us lower.
fn lower(profile: &Profile, inputs: &Inputs) -> bool {
    let below = |altitude: f64| altitude < inputs.altitude - ON_PATH;
    below(inputs.selected) && below(profile.fall)
}

/// They do, and the path is reached.
fn descends(profile: &Profile, inputs: &Inputs) -> bool {
    inputs.altitude > profile.path - ON_PATH && lower(profile, inputs)
}

impl Vertical {
    /// Its word on the PFD, which in VNAV has a V.
    pub fn word(&self) -> &'static str {
        match self.mode {
            Mode::LevelChange if self.vnav => "VFLCH",
            Mode::Capture if self.vnav => "VASEL",
            Mode::Altitude if self.vnav => "VALT",
            mode => mode.word(),
        }
    }

    /// VPTH waits for the path: VNAV in white. PDF page 516.
    pub fn path_armed(&self) -> bool {
        self.lower && matches!(self.mode, Mode::Altitude | Mode::LevelChange)
    }

    /// VNAV pressed: on, from where the aircraft is on the profile, or off. Without a profile nothing happens.
    pub fn press_vnav(&mut self, inputs: &Inputs) {
        if self.vnav {
            self.choose(Mode::Pitch, inputs);
        } else if let Some(profile) = inputs.vnav {
            let mode = if descends(&profile, inputs) {
                Mode::Path
            } else if profile.climb.min(inputs.selected) > inputs.altitude + ON_PATH {
                Mode::LevelChange
            } else {
                Mode::Altitude
            };
            self.within(mode, inputs);
        }
    }

    /// Goes over to a mode of VNAV.
    fn within(&mut self, mode: Mode, inputs: &Inputs) {
        self.choose(mode, inputs);
        self.vnav = true;
    }

    /// The FLCH button in VNAV: VFLCH to the selector, at the speed of the moment. PDF page 167.
    pub fn press_level_change(&mut self, inputs: &Inputs) {
        if self.vnav {
            self.within(Mode::LevelChange, inputs);
            self.own_speed = true;
        } else {
            self.toggle(Mode::LevelChange, inputs);
        }
    }

    /// The button of another mode: in VNAV it always takes that mode, which ends VNAV.
    pub fn press(&mut self, mode: Mode, inputs: &Inputs) {
        if self.vnav {
            self.choose(mode, inputs);
        } else {
            self.toggle(mode, inputs);
        }
    }

    /// What VNAV does by itself: a climb that the FMS starts, and the path of the descent once it is reached.
    fn follow_profile(&mut self, profile: &Profile, inputs: &Inputs) {
        let waits = matches!(self.mode, Mode::Altitude | Mode::LevelChange);
        if waits && descends(profile, inputs) {
            self.within(Mode::Path, inputs);
        } else if self.mode == Mode::Altitude
            && profile.climb.min(inputs.selected) > self.altitude + ON_PATH
            && inputs.altitude < profile.path - ON_PATH
        {
            self.within(Mode::LevelChange, inputs);
        }
    }

    /// The altitude that a mode of VNAV makes for: the FMS's, never past the selector.
    fn goal(&self, profile: &Profile, inputs: &Inputs) -> f64 {
        if self.mode != Mode::Path && inputs.selected > inputs.altitude {
            profile.climb.min(inputs.selected)
        } else {
            profile.fall.max(inputs.selected)
        }
    }

    /// Goes over to a mode, from what the aircraft does now.
    pub fn choose(&mut self, mode: Mode, inputs: &Inputs) {
        let left = if matches!(self.mode, Mode::Capture | Mode::Altitude) { Some(self.altitude) } else { self.left };
        let declined = self.declined || self.mode == Mode::Capture;
        *self = Vertical { mode, left, declined, altitude: inputs.altitude, ..Default::default() };
        self.follow(inputs, limits::PITCH);
    }

    /// The button of a mode: takes it off when it is on.
    pub fn toggle(&mut self, mode: Mode, inputs: &Inputs) {
        self.choose(if self.mode == mode { Mode::Pitch } else { mode }, inputs);
    }

    /// Whatever is held becomes what the aircraft does now; the pitch up to `most` degrees.
    pub fn follow(&mut self, inputs: &Inputs, most: f64) {
        self.pitch = inputs.pitch.clamp(-most, most);
        self.climb = inputs.climb.clamp(-STEEPEST, STEEPEST);
        self.airspeed = inputs.airspeed;
        if self.mode != Mode::Capture {
            self.altitude = inputs.altitude;
        }
        (self.armed, self.limiting) = (false, false);
    }

    /// Degrees of pitch to fly. `slope` is the feet a minute that the glideslope asks for.
    pub fn step(&mut self, inputs: &Inputs, news: &News, feel: &Feel, slope: Option<f64>, seconds: f64) -> f64 {
        let mut inputs = inputs.clone();
        self.lower = false;
        if let Some(profile) = inputs.vnav
            && self.vnav
        {
            self.follow_profile(&profile, &inputs);
            self.lower = lower(&profile, &inputs);
            // what captures an altitude sees that of VNAV as the selected one
            inputs.selected = self.goal(&profile, &inputs);
            if self.mode == Mode::LevelChange && !self.own_speed && profile.speed > 0.0 {
                self.airspeed = profile.speed;
            }
        }
        let inputs = &inputs;
        self.turn(news, inputs);
        self.look(inputs, seconds);
        let fastest = limits::fastest(inputs.airspeed, inputs.mach, inputs.gear, inputs.slow);
        let along = |climb| feel::path(climb, inputs.true_speed);
        let path = match self.mode {
            Mode::Pitch => {
                self.limiting = false;
                return self.pitch;
            }
            // the sensors tell nothing of a path before the wheels are off, or without air data
            Mode::TakeOff | Mode::GoAround if inputs.on_ground || self.blind => {
                self.limiting = false;
                return limits::LAUNCH;
            }
            Mode::TakeOff | Mode::GoAround => limits::LAUNCH - feel.attack(inputs),
            Mode::Speed => along(self.climb),
            Mode::Glide => along(slope.unwrap_or(inputs.climb)),
            Mode::Path => along(inputs.vnav.map_or(inputs.climb, |profile| {
                let back = ((inputs.altitude - profile.path) * BACK.0).clamp(-BACK.1, BACK.1);
                (-profile.sink - back).min(0.0)
            })),
            Mode::Capture | Mode::Altitude => along(altitude::climb(self.altitude - inputs.altitude)),
            Mode::LevelChange => {
                let path = speed::path(inputs, feel, self.airspeed, FASTER);
                // never away from the selected altitude, whatever the speed does (PDF page 168): what it has reached
                // toward it, it does not give up again
                let (up, now) = (inputs.selected > inputs.altitude, inputs.altitude);
                self.altitude = if up { self.altitude.max(now) } else { self.altitude.min(now) };
                let held = along(altitude::climb(self.altitude - now));
                if up { path.max(held) } else { path.min(held) }
            }
        };
        let least = speed::path(inputs, feel, fastest - MARGIN, f64::INFINITY);
        self.limiting = least > path;
        (path.max(least) + feel.attack(inputs)).clamp(-limits::PITCH, limits::PITCH)
    }

    /// The ALT knob was turned, TCS held or not. A capture goes back to the mode before: jet, notes page 36.
    pub fn reselect(&mut self, inputs: &Inputs) {
        (self.left, self.declined) = (None, false);
        if self.mode == Mode::Capture {
            self.mode = self.before;
            self.pitch = inputs.pitch.clamp(-limits::PITCH, limits::PITCH);
        }
    }

    /// The pitch wheel and the speed knob. The wheel takes ASEL and ALT off: that VS follows is the jet's, notes page 33.
    /// FLCH does not mind it, as PDF page 166 says; page 168 says otherwise.
    fn turn(&mut self, news: &News, inputs: &Inputs) {
        self.airspeed += news.speed;
        self.own_speed |= news.speed != 0.0;
        if news.clicks == 0 {
            return;
        }
        let clicks = f64::from(news.clicks);
        if matches!(self.mode, Mode::Capture | Mode::Altitude) {
            self.choose(Mode::Speed, inputs);
        }
        match self.mode {
            Mode::Pitch => {
                // no further out than the limit, or than a pilot has set it with TCS
                let most = self.pitch.abs().max(limits::PITCH);
                self.pitch = (self.pitch + clicks * CLICK.0).clamp(-most, most);
            }
            Mode::Speed => {
                let round = (self.climb / CLICK.1).round() + clicks;
                self.climb = (round * CLICK.1).clamp(-STEEPEST, STEEPEST);
            }
            _ => {}
        }
    }

    /// Looks whether the selected altitude comes near, is there, or does not come. Down a glideslope none catches it.
    fn look(&mut self, inputs: &Inputs, seconds: f64) {
        if self.blind {
            (self.armed, self.mismanaged) = (false, false);
            return;
        }
        let above = inputs.selected - inputs.altitude;
        let nearer = inputs.climb * above.signum();
        if self.mode == Mode::Capture {
            let there = (self.altitude - inputs.altitude).abs() < THERE.0 && inputs.climb.abs() < THERE.1;
            self.mode = if there { Mode::Altitude } else { Mode::Capture };
        }
        if matches!(self.mode, Mode::Capture | Mode::Altitude | Mode::Glide) {
            (self.armed, self.mismanaged) = (false, false);
            return;
        }
        let change = self.mode == Mode::LevelChange;
        self.stuck = if change && nearer < MOVES { self.stuck + seconds } else { 0.0 };
        self.mismanaged = self.stuck >= STUCK;
        // whoever leaves an altitude that is still selected is not to be caught by it again at once
        let left = self.left.is_some_and(|left| (left - inputs.selected).abs() < 1.0);
        // a capture that was left is due again as usual once off its path, else at half the height (estimate)
        let due = altitude::climb(above.abs());
        self.declined &= left && nearer > due - MOVES;
        let due = if self.declined { altitude::climb(2.0 * above.abs()) } else { due };
        // climbing away from the ground none below is captured: our own rule
        let wrong = self.mode.launches() && above < 0.0;
        let coming = nearer > if left { MOVES } else { 0.0 } && nearer >= due;
        let passed = !left && nearer < -MOVES && above.abs() <= LATE;
        let changes = change || self.mode == Mode::Path;
        if !wrong && (coming || passed || changes && above.abs() < THERE.0) {
            self.before = if self.mode.launches() { Mode::Pitch } else { self.mode };
            (self.mode, self.altitude, self.armed, self.declined) = (Mode::Capture, inputs.selected, false, false);
            return;
        }
        self.armed = !wrong && nearer > if self.armed { 0.0 } else { MOVES };
    }
}
