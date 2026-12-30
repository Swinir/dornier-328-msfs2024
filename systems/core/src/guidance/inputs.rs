//! What the guidance is told: the panel, the buttons on the wheels and how the aircraft flies.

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
}

impl Button {
    /// All of them.
    pub const ALL: [Button; 14] = [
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
        }
    }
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
}
