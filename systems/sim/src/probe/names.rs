//! The names of the variables of the probe, and their places in these lists.

/// What the tablet sets: which way to steer (0 is off), the pitch and bank asked for, whether to turn a sign round, and
/// how many degrees to move the trim from where it was.
pub const ORDERS: [&str; 6] = ["WAY", "PITCH", "BANK", "TURN_PITCH", "TURN_BANK", "TRIM"];
/// What the probe tells: `Watch::results` of both angles, why it ended (`End`), how often somebody else switched the
/// autopilot, how far the trim is from where it was put, and the pictures in the last second and in the slowest.
pub const RESULTS: [&str; 15] = [
    "PITCH_GONE",
    "PITCH_REACHED",
    "PITCH_OVER",
    "PITCH_SWING",
    "BANK_GONE",
    "BANK_REACHED",
    "BANK_OVER",
    "BANK_SWING",
    "END",
    "OTHERS",
    "TRIM_AWAY",
    "PICTURES",
    "SLOWEST",
    "PITCH_ORDER",
    "BANK_ORDER",
];
/// The simulator's variables, with their units.
pub const GIVEN: [(&str, &str); 9] = [
    ("PLANE PITCH DEGREES", "degrees"),
    ("PLANE BANK DEGREES", "degrees"),
    ("AUTOPILOT MASTER", "bool"),
    ("SIM ON GROUND", "bool"),
    ("AUTOPILOT PITCH HOLD REF", "degrees"),
    ("AUTOPILOT BANK HOLD REF", "degrees"),
    ("AUTOPILOT PITCH HOLD", "bool"),
    ("AUTOPILOT BANK HOLD", "bool"),
    ("ELEVATOR TRIM POSITION", "degrees"),
];

// places in ORDERS
pub const WAY: usize = 0;
pub const PITCH: usize = 1; // the bank stands after it
pub const TURN_PITCH: usize = 3;
pub const TURN_BANK: usize = 4;
pub const TRIM: usize = 5;
// places in GIVEN
pub const PITCH_IS: usize = 0;
pub const BANK_IS: usize = 1;
pub const MASTER: usize = 2;
pub const GROUND: usize = 3;
pub const PITCH_REF: usize = 4;
pub const BANK_REF: usize = 5;
pub const PITCH_HOLD: usize = 6;
pub const BANK_HOLD: usize = 7;
pub const TRIM_IS: usize = 8;
