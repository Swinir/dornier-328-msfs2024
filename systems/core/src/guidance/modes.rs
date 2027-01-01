//! What the computer forgets without power: the modes, and what they want to be flown.
use super::beam::Beam;
use super::feel::Feel;
use super::glide::Glide;
use super::inputs::{Button, Inputs, Radio, Source};
use super::lateral::{self, Lateral};
use super::panel::News;
use super::vertical::{self, Vertical};
use super::watch::{Missing, Notes, WAITS, WAITS_BEAM, count};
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
    /// The radio mode that is armed or flown: what it has seen of its beam.
    pub beam: Beam,
    /// The glideslope, armed or flown.
    pub glide: Option<Glide>,
    /// What it has given up by itself.
    pub notes: Notes,
    missing: Missing,
    feel: Feel,
    /// The take-off was chosen in the step before, and the autopilot was on.
    takeoff: bool,
    used: bool,
}

impl Modes {
    /// No mode is chosen, in roll or in pitch: STBY is lit.
    pub fn standby(&self) -> bool {
        self.lateral.mode == lateral::Mode::Basic && self.vertical.mode == vertical::Mode::Pitch
    }

    /// The word of the flown mode in roll: over a VOR it is OS.
    pub fn roll_word(&self) -> &'static str {
        match self.lateral.mode {
            lateral::Mode::Vor if self.beam.station => "OS",
            lateral::Mode::VorApproach if self.beam.station => "*OS",
            mode => mode.word(),
        }
    }

    /// The dual approach track mode: localizer and glideslope are tracked, both receivers have the same frequency and
    /// a valid signal, both PFDs show a localizer and each is drawn by its own symbol generator (AOM volume 2, PDF
    /// page 165). That it begins only once both are tracked is an estimate.
    pub fn dual(&self, inputs: &Inputs) -> bool {
        let [left, right] = inputs.radios;
        let valid = |it: Radio| it.source == Source::Localizer && it.received && it.glide.is_some();
        self.lateral.mode == lateral::Mode::Ils
            && self.vertical.mode == vertical::Mode::Glide
            && !inputs.one_generator
            && valid(left)
            && valid(right)
            && (left.frequency - right.frequency).abs() < 0.005
    }

    /// The radio that is flown: that of the coupled side, and on a dual approach the mean of both.
    pub(super) fn flown(&self, inputs: &Inputs) -> Radio {
        let mut radio = inputs.radios[usize::from(self.right)];
        if self.dual(inputs) {
            let other = inputs.radios[usize::from(!self.right)];
            radio.deviation = (radio.deviation + other.deviation) / 2.0;
            radio.glide = radio.glide.zip(other.glide).map(|(one, two)| (one + two) / 2.0);
        }
        radio
    }

    /// NAV, APP or BC: arms what goes with the source of the coupled side, or takes it off.
    fn radio(&mut self, button: Button, inputs: &Inputs) {
        use lateral::Mode;
        let radio = inputs.radios[usize::from(self.right)];
        let mode = match (button, radio.source) {
            (Button::Navigation, Source::Vor) => Mode::Vor,
            (Button::Navigation, Source::Localizer) => Mode::Localizer,
            (Button::Approach, Source::Vor) => Mode::VorApproach,
            (Button::Approach, Source::Localizer) => Mode::Ils,
            (Button::BackCourse, Source::Localizer) => Mode::BackCourse,
            (Button::Navigation, Source::Fms) => Mode::Lnav,
            _ => {
                self.notes.source = true;
                return;
            }
        };
        if self.lateral.arm(mode) {
            self.beam = Beam::new(&radio);
            self.glide = (mode == Mode::Ils).then(Glide::default);
        }
    }

    /// A chosen mode has no sensor: CPL DATA INVALID.
    pub fn invalid(&self) -> bool {
        let Missing { heading, air, beam, glide } = self.missing;
        heading > 0.0 && self.lateral.mode != lateral::Mode::Basic
            || air > 0.0 && self.vertical.mode.measures()
            || beam > 0.0
            || glide > 0.0
    }

    /// Gives up what has been without its sensor for too long. True: a mode in roll.
    fn miss(&mut self, inputs: &Inputs, seconds: f64) -> bool {
        let side = usize::from(self.right);
        let radio = inputs.radios[side];
        let listens = self.lateral.armed.is_some() || self.lateral.mode.source().is_some() && !self.beam.station;
        let slides = self.glide.as_ref().is_some_and(|glide| glide.flown);
        let missing = &mut self.missing;
        count(&mut missing.heading, inputs.sensors.attitude_lost(side), seconds);
        count(&mut missing.air, inputs.sensors.air_lost(side), seconds);
        count(&mut missing.beam, listens && !radio.received, seconds);
        count(&mut missing.glide, slides && radio.glide.is_none(), seconds);
        let Missing { heading, air, beam, glide } = self.missing;
        self.vertical.blind = air > 0.0;
        if heading >= WAITS {
            self.notes.heading_hold |= self.lateral.lose();
        }
        if air >= WAITS && self.vertical.mode.measures() || glide >= WAITS_BEAM {
            self.glide = None;
            self.vertical.choose(vertical::Mode::Pitch, inputs);
            self.notes.vertical = true;
        }
        let flown = self.lateral.mode != lateral::Mode::Basic;
        // the FMS says itself that it does not steer, as in a holding pattern: no signal that may come back
        let waits = if self.lateral.mode == lateral::Mode::Lnav { WAITS } else { WAITS_BEAM };
        let lost = heading >= WAITS && flown || beam >= waits && self.lateral.armed.is_none();
        if lost {
            self.lateral.choose(lateral::Mode::Basic);
            self.notes.lateral = true;
        }
        lost
    }

    /// Ends what has lost its ground: a radio mode after another source or frequency, a glideslope without its approach.
    /// `lost`: the mode in roll was given up just now.
    fn check(&mut self, inputs: &Inputs, mut lost: bool) {
        let radio = inputs.radios[usize::from(self.right)];
        let (armed, flown) = (self.lateral.armed.is_some(), self.lateral.mode.source().is_some());
        if (armed || flown) && !self.beam.same(&radio) {
            self.notes.source = true;
            self.lateral.armed = None;
            if !armed {
                self.lateral.choose(lateral::Mode::Basic);
                (self.notes.lateral, lost) = (true, true);
            }
        }
        let approach = lateral::Mode::Ils;
        if self.lateral.mode != approach && self.lateral.armed != Some(approach) {
            self.glide = None;
        }
        // another mode in pitch has taken the glideslope's place
        if self.glide.as_ref().is_some_and(|glide| glide.flown) && self.vertical.mode != vertical::Mode::Glide {
            self.glide = None;
        }
        if self.glide.is_none() && self.vertical.mode == vertical::Mode::Glide {
            self.vertical.choose(vertical::Mode::Pitch, inputs);
            self.notes.vertical |= lost;
        }
    }

    /// Looks at the beams: what is armed is captured when its time has come.
    fn listen(&mut self, inputs: &Inputs, seconds: f64) {
        let radio = self.flown(inputs);
        if let Some(mode) = self.lateral.armed.or(self.lateral.mode.source().map(|_| self.lateral.mode)) {
            self.beam.step(inputs, &radio, mode, seconds);
            if self.lateral.armed.is_some() && self.beam.trips(inputs, &radio, mode) {
                self.lateral.choose(mode);
                self.beam.capture();
            }
        }
        let localizer = self.lateral.mode == lateral::Mode::Ils;
        if let Some(glide) = &mut self.glide
            && glide.step(&radio, localizer, seconds)
        {
            self.vertical.choose(vertical::Mode::Glide, inputs);
        }
    }

    fn drop(&mut self, inputs: &Inputs) {
        self.glide = None;
        self.lateral.choose(lateral::Mode::Basic);
        self.vertical.choose(vertical::Mode::Pitch, inputs);
    }

    /// Take-off or go-around: everything else goes. The bars stand there at once, as no servo follows them yet.
    fn launch(&mut self, mode: vertical::Mode, inputs: &Inputs) {
        self.drop(inputs);
        self.vertical.choose(mode, inputs);
        self.wanted = Attitude { pitch: limits::LAUNCH, bank: 0.0 };
    }

    /// The take-off mode comes with the reference data for it, on the ground alone (PDF page 539). That it goes when
    /// they are taken back there is an estimate.
    fn prepare(&mut self, inputs: &Inputs) {
        let chosen = inputs.takeoff && inputs.on_ground;
        if chosen && !self.takeoff {
            self.launch(vertical::Mode::TakeOff, inputs);
        } else if inputs.on_ground && !chosen && self.vertical.mode == vertical::Mode::TakeOff {
            self.vertical.choose(vertical::Mode::Pitch, inputs);
        }
        self.takeoff = chosen;
    }

    /// Whoever chooses again has read the messages, and a sensor that is gone gets its time again.
    fn answer(&mut self, button: Button) {
        use Button::*;
        let pitch = matches!(button, LevelChange | VerticalSpeed | Altitude | VerticalNavigation);
        let roll = matches!(button, Heading | Navigation | Approach | BackCourse);
        let all = matches!(button, Standby | Couple | GoAround);
        if pitch || all {
            (self.notes.vertical, self.missing.air) = (false, 0.0);
        }
        if roll || all {
            self.notes = Notes { vertical: self.notes.vertical, ..Default::default() };
            self.missing.heading = 0.0;
        }
    }

    /// One press of a button that chooses a mode or a side.
    fn press(&mut self, button: Button, inputs: &Inputs) {
        self.answer(button);
        match button {
            Button::Heading => self.lateral.toggle(lateral::Mode::Heading),
            Button::Navigation | Button::Approach | Button::BackCourse => self.radio(button, inputs),
            Button::LevelChange => self.vertical.toggle(vertical::Mode::LevelChange, inputs),
            Button::VerticalSpeed => self.vertical.toggle(vertical::Mode::Speed, inputs),
            Button::Altitude => self.vertical.toggle(vertical::Mode::Altitude, inputs),
            Button::Bank => self.low_bank = !self.low_bank,
            Button::Standby => self.drop(inputs),
            Button::Couple => {
                self.right = !self.right;
                self.drop(inputs);
            }
            // a runway's take-off is not a missed approach: our own rule
            Button::GoAround if inputs.on_ground && self.vertical.mode == vertical::Mode::TakeOff => {}
            Button::GoAround => self.launch(vertical::Mode::GoAround, inputs),
            // VNAV is still to come; the rest is not about modes
            _ => {}
        }
    }

    /// One step. `used` is whether the autopilot is on.
    pub(super) fn step(&mut self, inputs: &Inputs, news: &News, used: bool, seconds: f64) {
        self.feel.step(inputs, seconds);
        if used && !std::mem::replace(&mut self.used, used) {
            // the bars may have asked for more than was flown: the servos begin where the aircraft is
            self.wanted = Attitude { pitch: inputs.pitch, bank: inputs.bank };
        }
        self.used = used;
        self.prepare(inputs);
        for button in Button::ALL {
            (0..news.pressed(button)).for_each(|_| self.press(button, inputs));
        }
        if news.altitude {
            self.vertical.reselect(inputs);
        }
        if inputs.acknowledged {
            self.notes = Notes::default();
        }
        let lost = self.miss(inputs, seconds);
        self.check(inputs, lost);
        self.listen(inputs, seconds);
        let steering = inputs.tcs[0] || inputs.tcs[1];
        if steering && self.vertical.mode == vertical::Mode::GoAround {
            self.vertical.choose(vertical::Mode::Pitch, inputs); // PDF page 171
        }
        if steering || !used && self.standby() {
            // a pilot flies, or nobody follows: it stays with the aircraft, so that nothing jumps afterwards
            self.lateral.follow(if steering { inputs.bank } else { 0.0 });
            self.vertical.follow(inputs, if steering { limits::PITCH_TCS } else { limits::PITCH });
            self.wanted = Attitude { pitch: inputs.pitch, bank: inputs.bank };
            return;
        }
        let radio = self.flown(inputs);
        if self.vertical.mode.launches() {
            self.lateral.follow(0.0); // wings level, whatever the heading
        }
        let (bank, rate) = if self.lateral.mode.source().is_some() {
            self.beam.bank(inputs, &radio, self.lateral.mode)
        } else {
            let bug = inputs.bugs[usize::from(self.right)];
            let bank = self.lateral.step(inputs, bug, self.low_bank, seconds);
            let slow = self.low_bank && self.lateral.mode == lateral::Mode::Heading;
            (bank, limits::roll_rate(self.wanted.bank, slow))
        };
        let most =
            if self.wanted.bank.abs() > limits::BANK { limits::roll_rate(self.wanted.bank, false) } else { rate };
        self.wanted.bank = limits::toward(self.wanted.bank, bank, most * seconds);
        let slope = self.glide.as_ref().map(|glide| glide.climb(inputs));
        let pitch = self.vertical.step(inputs, news, &self.feel, slope, seconds);
        let held = self.vertical.mode == vertical::Mode::Pitch;
        let most = limits::pitch_rate(held, inputs.true_speed) * seconds;
        self.wanted.pitch = limits::toward(self.wanted.pitch, pitch, most);
    }
}
