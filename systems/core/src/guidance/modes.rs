//! What the computer forgets without power: the modes, and what they want to be flown.
use super::beam::Beam;
use super::feel::Feel;
use super::glide::Glide;
use super::inputs::{Button, Inputs, Source};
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
    /// The radio mode that is armed or flown: what it has seen of its beam.
    pub beam: Beam,
    /// The glideslope, armed or flown.
    pub glide: Option<Glide>,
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
            _ => return,
        };
        if self.lateral.arm(mode) {
            self.beam = Beam::new(&radio);
            self.glide = (mode == Mode::Ils).then(Glide::default);
        }
    }

    /// Ends what has lost its ground: a radio mode after another source or frequency, a glideslope without its approach.
    fn check(&mut self, inputs: &Inputs) {
        let radio = inputs.radios[usize::from(self.right)];
        if !self.beam.same(&radio) && self.lateral.armed.take().is_none() && self.lateral.mode.source().is_some() {
            self.lateral.choose(lateral::Mode::Basic);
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
        }
    }

    /// Looks at the beams: what is armed is captured when its time has come.
    fn listen(&mut self, inputs: &Inputs, seconds: f64) {
        let radio = inputs.radios[usize::from(self.right)];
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

    /// One press of a button that chooses a mode or a side.
    fn press(&mut self, button: Button, inputs: &Inputs) {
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
            // the modes of the FMS are still to come; the rest is not about modes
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
        self.check(inputs);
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
        let radio = inputs.radios[usize::from(self.right)];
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
