//! The flight guidance: autopilot, yaw damper and flight director. It decides which mode is flown and which pitch and
//! bank to fly; what moves the surfaces to get there is not here.
//!
//! The rules are those of the operating manual volume 2 of the turboprop, by PDF page, as issue #16 tells them. "Jet"
//! marks what is known from the training manual ATA 22 of the 328-300 alone: a first guess for the turboprop.
//!
//! Signs: nose up and right are positive. So far it has the panel, what takes the autopilot on and off, the basic modes,
//! HDG, VS, FLCH, ALT, the capture of an altitude (ASEL) and the radios' modes: VOR, localizer, back course and
//! glideslope, take-off and go-around, and what it notices by itself. The FMS follows.
use crate::faults::{Fault, Faults};
use crate::power::Power;

pub mod beam;
pub mod computer;
pub mod engage;
pub mod feel;
pub mod glide;
pub mod inputs;
pub mod lateral;
pub mod laws;
pub mod limits;
pub mod modes;
pub mod panel;
pub mod rate;
pub mod sensors;
pub mod vertical;
pub mod watch;
pub mod words;
use computer::Computer;
pub use engage::{Autopilot, Warning};
use engage::{Engage, Servos};
pub use inputs::{Button, Inputs, Profile, Radio, Source};
pub use modes::Modes;
use panel::Panel;
pub use sensors::Sensors;
use watch::Surfaces;

/// The breakers of the computer (IAC 1), of the panel, and of the servos of autopilot and yaw damper. That the whole
/// panel hangs on A16 is an estimate: the list, PDF page 291, has it for the left half.
const COMPUTER: &str = "A14";
const PANEL: &str = "A16";
const SERVOS: [&str; 2] = ["C5", "C6"];

/// Degrees to fly.
#[derive(Debug, Default, Clone, Copy, PartialEq)]
pub struct Attitude {
    /// Nose up.
    pub pitch: f64,
    /// Right wing down.
    pub bank: f64,
}

/// What the flight director's bars show. PDF pages 159, 166 and 518.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
#[allow(missing_docs)]
pub enum Bars {
    #[default]
    Hidden,
    Pitch,
    Both,
}

/// The state of the guidance.
#[derive(Debug, Default, Clone)]
pub struct Guidance {
    /// Autopilot and yaw damper.
    pub engage: Engage,
    /// The computer runs.
    pub alive: bool,
    /// What it does if not.
    pub computer: Computer,
    /// FGC DATA FAIL: it flies, but tells the screens nothing.
    pub mute: bool,
    /// What the autopilot finds at the surfaces.
    pub surfaces: Surfaces,
    /// The modes; those of a computer that has just got power until something is chosen.
    pub modes: Modes,
    panel: Panel,
}

impl Guidance {
    /// One step, after the electrics.
    pub fn step(&mut self, inputs: &Inputs, power: Power, faults: Faults, seconds: f64) {
        // it lives through the start of an engine, as the screens do
        let works = power.lit(COMPUTER) && !faults.has(Fault::Guidance) && !faults.has(Fault::Computer1);
        self.computer.step(works, inputs.on_ground, seconds);
        self.alive = self.computer == Computer::Runs;
        self.mute = self.alive && faults.has(Fault::GuidanceData);
        let sees = self.alive && !inputs.sensors.blind();
        let servo =
            |i: usize, broken: &[Fault]| sees && power.fed(SERVOS[i]) && !broken.iter().any(|&fault| faults.has(fault));
        let servos = Servos {
            // a jammed aileron stops its servo; with a jammed elevator the crew takes it off: handbook, page 241
            autopilot: servo(0, &[Fault::ServoAileron, Fault::ServoElevator]) && !inputs.jammed[0],
            yaw_damper: servo(1, &[Fault::ServoRudder]),
        };
        let news = self.panel.news(inputs, power.fed(PANEL));
        self.engage.step(&news, servos, inputs, seconds);
        if self.surfaces.no_trim && !self.engage.on {
            self.computer.reset();
            self.alive = false;
        }
        if !self.alive {
            (self.modes, self.surfaces) = Default::default();
            self.engage.dropped = false;
            self.engage.yaw_damper = false;
            return;
        }
        self.modes.step(inputs, &news, self.engage.on, seconds);
        let missed = self.modes.wanted.pitch - inputs.pitch;
        self.surfaces.step(inputs, self.autopilot(inputs) == Autopilot::On, missed, seconds);
    }

    /// The flight director works: it follows the attitude unit of the coupled side.
    pub fn director(&self, inputs: &Inputs) -> bool {
        self.alive && !inputs.sensors.attitude_lost(usize::from(self.modes.right))
    }

    /// What the autopilot's light and the PFD show.
    pub fn autopilot(&self, inputs: &Inputs) -> Autopilot {
        match self.engage.on {
            false => Autopilot::Off,
            true if inputs.tcs[0] || inputs.tcs[1] => Autopilot::Steered,
            true => Autopilot::On,
        }
    }

    /// The pitch and bank that the servos must fly. None: they let go.
    pub fn orders(&self, inputs: &Inputs) -> Option<Attitude> {
        (self.autopilot(inputs) == Autopilot::On).then_some(self.modes.wanted)
    }

    /// The words of the flown modes, in roll and in pitch. None while neither autopilot nor flight director is used.
    pub fn words(&self) -> [&'static str; 2] {
        if !self.alive || !self.engage.on && self.modes.standby() {
            return [""; 2];
        }
        [self.modes.roll_word(), self.modes.vertical.word()]
    }

    /// The word of the mode in roll that is armed. A VOR approach has its star only once it is flown (PDF page 162).
    pub fn armed_roll(&self) -> &'static str {
        match self.modes.lateral.armed {
            Some(lateral::Mode::VorApproach) => lateral::Mode::Vor.word(),
            armed => armed.map_or("", lateral::Mode::word),
        }
    }

    /// The word of the mode in pitch that is armed: an altitude, a glideslope, the path of VNAV, or the altitude with
    /// one of the other two.
    pub fn armed(&self) -> &'static str {
        let vertical = &self.modes.vertical;
        let glide = self.modes.glide.as_ref().is_some_and(|glide| !glide.flown);
        match (vertical.armed, glide, vertical.path_armed()) {
            (true, true, _) => "AL-GS",
            (false, true, _) => vertical::Mode::Glide.word(),
            (true, false, true) => "AL-VN",
            (true, false, false) if vertical.vnav => "VASEL",
            (true, false, false) => vertical::Mode::Capture.word(),
            (false, false, true) => "VNAV",
            (false, false, false) => "",
        }
    }

    /// The flight director's bars: a mode in roll shows both, one in pitch alone only its own.
    pub fn bars(&self, inputs: &Inputs) -> Bars {
        let modes = &self.modes;
        match (modes.lateral.mode, modes.vertical.mode) {
            _ if !self.director(inputs) => Bars::Hidden,
            (_, vertical) if vertical.launches() => Bars::Both,
            (lateral::Mode::Basic, vertical::Mode::Pitch) => Bars::Hidden,
            (lateral::Mode::Basic, _) => Bars::Pitch,
            _ => Bars::Both,
        }
    }
}

#[cfg(test)]
#[path = "guidance/tests.rs"]
mod tests;
