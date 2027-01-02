//! The switches and levers of the hydraulics and their users.

/// The PRIO VALVE switch.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub enum Priority {
    /// All users get pressure, whatever the level.
    All,
    /// The level decides.
    #[default]
    Auto,
    /// The roll spoilers alone.
    Roll,
}

/// The STBY selector.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
#[allow(missing_docs)]
pub enum Standby {
    Off,
    #[default]
    Auto,
    Manual,
}

/// Switches, levers and what the hydraulics feel of the rest of the aircraft.
#[derive(Debug, Default, Clone)]
pub struct Inputs {
    /// The MAIN button is in.
    pub main: bool,
    /// The STBY selector.
    pub standby: Standby,
    /// The PRIO VALVE switch.
    pub valve: Priority,
    /// The gear lever is down.
    pub lever_down: bool,
    /// Place of the flap lever, 0 to 3.
    pub flaps: usize,
    /// How far each pedal is pushed for braking, 0 to 1.
    pub pedals: [f64; 2],
    /// The E/P BRAKE lever: 0 off, between 0 and 1 how far it is pulled toward MAX, 1 MAX, 2 PARK.
    pub brake: f64,
    /// The ANTI SKID button is in.
    pub skid: bool,
    /// The NWS button is in.
    pub steering: bool,
    /// A condition lever stands above HIGH TAXI: the tiller is dead, the pedals still steer.
    pub above_taxi: bool,
    /// Both stand at MIN or behind it: only then the tiller's button parts the pedals.
    pub at_min: bool,
    /// The button on the tiller is held: the pedals do not steer.
    pub pedals_off: bool,
    /// The pedals steer as on the real aircraft, and do not work the tiller: the tablet's option.
    pub pedals_real: bool,
    /// How far the tiller is turned, 0 to 1.
    pub tiller: f64,
    /// Percent of the way up of the left and the right aileron.
    pub ailerons: [f64; 2],
    /// The cover of the hand pump is open.
    pub cover: bool,
    /// The selector under it is at ACCU CHARGE instead of the gear's emergency extension.
    pub charge: bool,
    /// Where the hand pump's lever is, 0 to 1 from side to side.
    pub hand: f64,
    /// The main wheels stand.
    pub on_ground: bool,
    /// Feet of pressure altitude.
    pub altitude: f64,
    /// Knots.
    pub airspeed: f64,
    /// Knots over the ground.
    pub rolling: f64,
    /// Degrees Celsius outside.
    pub outside: f64,
}
