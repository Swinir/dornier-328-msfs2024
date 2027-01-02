//! What the guidance is told: the panel, the buttons on the wheels and how the aircraft flies.
use super::sensors::Sensors;

/// The buttons whose presses are counted. A count cannot get lost between two steps, as a short pulse can.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[allow(missing_docs)]
pub enum Button {
    Heading,
    Navigation,
    Approach,
    BackCourse,
    Bank,
    Standby,
    LevelChange,
    VerticalSpeed,
    Altitude,
    VerticalNavigation,
    Autopilot,
    YawDamper,
    Couple,
    /// The autopilot disconnect button of either wheel.
    Disconnect,
    /// The go-around button of either power lever.
    GoAround,
}

impl Button {
    /// All of them.
    pub const ALL: [Button; 15] = [
        Button::Heading,
        Button::Navigation,
        Button::Approach,
        Button::BackCourse,
        Button::Bank,
        Button::Standby,
        Button::LevelChange,
        Button::VerticalSpeed,
        Button::Altitude,
        Button::VerticalNavigation,
        Button::Autopilot,
        Button::YawDamper,
        Button::Couple,
        Button::Disconnect,
        Button::GoAround,
    ];

    /// The name by which the cockpit's side knows it: `L:DO328_<NAME>_PRESSED` counts its presses.
    pub fn name(self) -> &'static str {
        match self {
            Button::Heading => "AP_HDG",
            Button::Navigation => "AP_NAV",
            Button::Approach => "AP_APP",
            Button::BackCourse => "AP_BC",
            Button::Bank => "AP_BANK",
            Button::Standby => "AP_STBY",
            Button::LevelChange => "AP_FLCH",
            Button::VerticalSpeed => "AP_VS",
            Button::Altitude => "AP_ALT",
            Button::VerticalNavigation => "AP_VNAV",
            Button::Autopilot => "AP_ENGAGE",
            Button::YawDamper => "YD_ENGAGE",
            Button::Couple => "CPL",
            Button::Disconnect => "AP_DISC",
            Button::GoAround => "GA",
        }
    }
}

/// What the PFD navigates by.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub enum Source {
    /// Nothing that a mode can fly.
    #[default]
    Other,
    /// A VOR.
    Vor,
    /// A localizer, with or without a glideslope.
    Localizer,
    /// The route of the FMS.
    Fms,
}

/// What the PFD of one side shows of its navigation source. 75 mV are one dot (general knowledge).
#[derive(Debug, Default, Clone, Copy, PartialEq)]
pub struct Radio {
    /// The kind of station.
    pub source: Source,
    /// Megahertz: another one ends the radio's mode.
    pub frequency: f64,
    /// The signal is there.
    pub received: bool,
    /// Degrees of the course set; for a localizer the runway's, also on the back course.
    pub course: f64,
    /// Millivolts of the course deviation, positive: the needle is to the right.
    pub deviation: f64,
    /// Millivolts of the glideslope, positive: the beam is above. None: not received.
    pub glide: Option<f64>,
    /// The flag shows FROM.
    pub from: bool,
    /// Miles of the DME.
    pub distance: Option<f64>,
    /// FMS only: miles to the right of the line to fly. Its course is `course`, and `received` says that it steers.
    pub aside: f64,
}

/// What the FMS asks of VNAV, in feet, feet a minute and knots (`avionics/src/small/fms_perf.ts`).
#[derive(Debug, Default, Clone, Copy, PartialEq)]
pub struct Profile {
    /// To climb to.
    pub climb: f64,
    /// That the descent goes down to.
    pub fall: f64,
    /// Where the path of the descent is over the place where we are.
    pub path: f64,
    /// The sink that keeps to the path at the speed over the ground.
    pub sink: f64,
    /// Knots to fly, 0 for none.
    pub speed: f64,
}

/// Switches, and what the guidance feels of the aircraft.
#[derive(Debug, Default, Clone)]
pub struct Inputs {
    /// How often each button was pressed, by [`Button`].
    pub pressed: [u32; Button::ALL.len()],
    /// Clicks of the pitch wheel, more for nose up.
    pub wheel: i32,
    /// The touch control steering button of each wheel is held.
    pub tcs: [bool; 2],
    /// A pilot moves the elevator's trim, or the standby trim has taken it over.
    pub trimmed: bool,
    /// The take-off is chosen in the EICAS menu and its three speeds are set.
    pub takeoff: bool,
    /// A stick shaker shakes.
    pub shaker: bool,
    /// Degrees, nose up positive.
    pub pitch: f64,
    /// Degrees, right wing down positive.
    pub bank: f64,
    /// Degrees of the heading.
    pub heading: f64,
    /// The main wheels stand.
    pub on_ground: bool,
    /// The gear is down, or on its way.
    pub gear: bool,
    /// The fuel system asks for lower highest speeds.
    pub slow: bool,
    /// Knots indicated.
    pub airspeed: f64,
    /// Knots of true airspeed.
    pub true_speed: f64,
    /// Mach number.
    pub mach: f64,
    /// Feet, as the altimeter of the coupled side reads.
    pub altitude: f64,
    /// Feet a minute.
    pub climb: f64,
    /// Degrees of the heading bugs, left and right.
    pub bugs: [f64; 2],
    /// Feet, what the ALT knob holds.
    pub selected: f64,
    /// Knots, what the IAS knob holds. Only its turns count: FLCH begins with the speed of the moment.
    pub speed_knob: f64,
    /// The radio of each side.
    pub radios: [Radio; 2],
    /// The SG knob of the reversionary panel is off NORM: one symbol generator draws both PFDs.
    pub one_generator: bool,
    /// The radio that the PFD of each side previews beside the FMS, PDF page 526.
    pub previews: [Option<Radio>; 2],
    /// Feet of the radio altimeter. None: too high for it, or it does not work.
    pub radio_altitude: Option<f64>,
    /// Which units tell all this.
    pub sensors: Sensors,
    /// The crew has acknowledged the messages.
    pub acknowledged: bool,
    /// How far aileron and elevator are out, -1 to 1: right and nose up are positive.
    pub efforts: [f64; 2],
    /// Where the elevator's trim stands on its way, 0 to 1.
    pub trim: f64,
    /// Aileron and elevator are jammed, and their disconnect unit has not opened.
    pub jammed: [bool; 2],
    /// What the FMS asks of VNAV. None: it has no profile.
    pub vnav: Option<Profile>,
}
