//! Autopilot and yaw damper, on and off. AOM volume 2, PDF page 158, page 171 for the go-around, and page 516 for the red AP.
use super::inputs::{Button, Inputs};
use super::panel::News;

/// Seconds that the red AP flashes after a normal disconnect.
const FLASHES: f64 = 2.0;

/// What the autopilot does.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub enum Autopilot {
    /// Nothing.
    #[default]
    Off,
    /// It flies.
    On,
    /// Its servos have let go while a pilot holds TCS.
    Steered,
}

/// How the autopilot went off.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub enum Warning {
    /// It did not, or that is over.
    #[default]
    None,
    /// By a pilot: over by itself.
    Normal,
    /// By itself: until a pilot presses the disconnect button.
    Abnormal,
}

/// Whether the servos can work: computer, power, an attitude, no failure.
#[derive(Debug, Clone, Copy)]
pub struct Servos {
    /// Those of aileron and elevator.
    pub autopilot: bool,
    /// That of the rudder.
    pub yaw_damper: bool,
}

/// Autopilot and yaw damper.
#[derive(Debug, Default, Clone)]
pub struct Engage {
    /// The autopilot is on.
    pub on: bool,
    /// The yaw damper is on.
    pub yaw_damper: bool,
    /// How the autopilot went off.
    pub warning: Warning,
    /// YD OFF: the yaw damper went off by itself, and nobody has answered yet.
    pub dropped: bool,
    since: f64,
}

impl Engage {
    /// One step: first what drops out by itself, then the buttons.
    pub(super) fn step(&mut self, news: &News, servos: Servos, inputs: &Inputs, seconds: f64) {
        self.since += seconds;
        if self.warning == Warning::Normal && self.since >= FLASHES {
            self.warning = Warning::None;
        }
        self.dropped |= self.yaw_damper && !servos.yaw_damper;
        self.dropped &= !inputs.acknowledged;
        self.yaw_damper &= servos.yaw_damper;
        // no autopilot without the yaw damper: jet, pages 27 to 29
        if !servos.autopilot || !servos.yaw_damper || inputs.shaker {
            self.off(Warning::Abnormal);
        }
        if inputs.trimmed {
            self.off(Warning::Normal);
        }
        for _ in 0..news.pressed(Button::Autopilot) {
            if self.on {
                self.off(Warning::Normal);
            } else if servos.autopilot && servos.yaw_damper && !inputs.on_ground && !inputs.shaker && !inputs.trimmed {
                // not on the ground: jet, page 36
                *self = Engage { on: true, yaw_damper: true, ..Default::default() };
            }
        }
        for _ in 0..news.pressed(Button::YawDamper) {
            if self.yaw_damper {
                self.off(Warning::Normal);
            }
            self.yaw_damper = !self.yaw_damper && servos.yaw_damper;
            self.dropped &= !self.yaw_damper;
        }
        if news.pressed(Button::Disconnect) > 0 {
            self.warning = Warning::None;
            self.off(Warning::Normal);
        }
        if news.pressed(Button::GoAround) > 0 {
            self.off(Warning::Normal);
            self.yaw_damper = false;
        }
    }

    fn off(&mut self, warning: Warning) {
        if self.on {
            (self.on, self.warning, self.since) = (false, warning, 0.0);
        }
    }
}
