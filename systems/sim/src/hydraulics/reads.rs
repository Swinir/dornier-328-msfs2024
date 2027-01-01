//! What the hydraulics read: the simulator's variables, some of which they also correct, and our switches.
use do328_core::hydraulics::{Inputs, Priority, Standby};

use crate::vars::{Given, Own, Vars};

/// Where HIGH TAXI is on the condition levers' way, with some play: `CTL_CONDITION_L` in `data/cockpit-controls.json`.
const HIGH_TAXI: f64 = 77.5;
/// Where MIN is, with the same play.
const MIN: f64 = 41.0;

/// What of the simulator's the hydraulics read and correct.
pub struct Outside {
    /// Nose, left, right, then the left and the right flap: 0 to 1.
    pub parts: [Option<Given>; 5],
    pub lever: Option<Given>,
    pub flaps: Option<Given>,
    pub pedals: [Option<Given>; 2],
    pub parked: Option<Given>,
    pub steer: Option<Given>,
    /// The same, to read what stands there.
    pub steer_degrees: Option<Given>,
    pub tiller: Option<Given>,
    pub ailerons: [Option<Given>; 2],
    pub emergency: Option<Given>,
    pub ground: Option<Given>,
    pub altitude: Option<Given>,
    pub airspeed: Option<Given>,
    pub rolling: Option<Given>,
    pub heat: Option<Given>,
}

/// Our switches, `L:DO328_...`.
pub struct Switches {
    pub main_off: Own,
    pub standby: Own,
    pub valve: Own,
    pub brake: Own,
    pub steering_off: Own,
    pub skid_off: Own,
    pub condition: [Own; 2],
    pub pedals_off: Own,
    pub pedals_real: Own,
    pub cover: Own,
    pub charge: Own,
    pub hand: Own,
    pub release: Own,
}

/// All of them.
pub struct Reads {
    pub outside: Outside,
    pub switches: Switches,
    /// Where the pump's lever would be if a key instead of the lever works it.
    stroke: f64,
}

impl Reads {
    /// Finds them.
    pub fn new(vars: &mut impl Vars) -> Self {
        let part = |vars: &mut _, name: &str| Vars::given(vars, name, "percent over 100", None);
        let parts = [
            "GEAR CENTER POSITION",
            "GEAR LEFT POSITION",
            "GEAR RIGHT POSITION",
            "TRAILING EDGE FLAPS LEFT PERCENT",
            "TRAILING EDGE FLAPS RIGHT PERCENT",
        ];
        let outside = Outside {
            parts: parts.map(|name| part(vars, name)),
            lever: part(vars, "GEAR HANDLE POSITION"),
            flaps: vars.given("FLAPS HANDLE INDEX", "number", None),
            pedals: ["BRAKE LEFT POSITION", "BRAKE RIGHT POSITION"].map(|name| part(vars, name)),
            parked: vars.given("BRAKE PARKING POSITION", "bool", None),
            // The simulator holds degrees, whatever the SDK says. It is written as "radians", which passes the number
            // as it is, and read back as "degrees".
            steer: vars.given("NOSEWHEEL MAX STEERING ANGLE", "radians", None),
            steer_degrees: vars.given("NOSEWHEEL MAX STEERING ANGLE", "degrees", None),
            tiller: part(vars, "STEER INPUT CONTROL"),
            ailerons: ["AILERON LEFT DEFLECTION PCT", "AILERON RIGHT DEFLECTION PCT"]
                .map(|name| vars.given(name, "percent", None)),
            emergency: vars.given("GEAR EMERGENCY HANDLE POSITION", "bool", None),
            ground: vars.given("SIM ON GROUND", "bool", None),
            altitude: vars.given("PRESSURE ALTITUDE", "feet", None),
            airspeed: vars.given("AIRSPEED INDICATED", "knots", None),
            rolling: vars.given("GROUND VELOCITY", "knots", None),
            heat: vars.given("AMBIENT TEMPERATURE", "celsius", None),
        };
        let mut own = |name: &str| vars.own(&format!("DO328_{name}"));
        let switches = Switches {
            main_off: own("HYD_MAIN"),
            standby: own("HYD_STBY_PUMP"),
            valve: own("HYD_VALVE"),
            brake: own("BRAKE"),
            steering_off: own("NWS"),
            skid_off: own("ANTI_SKID"),
            condition: ["CONDITION_L", "CONDITION_R"].map(&mut own),
            pedals_off: own("TILLER_BUTTON"),
            pedals_real: own("PEDALS_REAL"),
            cover: own("HANDPUMP_COVER"),
            charge: own("HANDPUMP_SELECTOR"),
            hand: own("HANDPUMP_LEVER"),
            release: own("GEAR_LOCK_RELEASE"),
        };
        Reads { outside, switches, stroke: 0.0 }
    }

    /// The switches and the aircraft now. While the module itself presses the brakes, that is not the pilots' feet.
    pub fn inputs(&mut self, vars: &impl Vars, pressing: bool, seconds: f64) -> Inputs {
        let value = |given: Option<Given>| given.map_or(0.0, |given| vars.given_value(given));
        let own = |own: Own| vars.own_value(own);
        let lever = own(self.switches.brake).round();
        // the simulator's own handle, by a key, stands for the cover and for a pilot who pumps
        let by_key = value(self.outside.emergency) > 0.5;
        if by_key {
            self.stroke = (self.stroke + seconds).fract();
        }
        Inputs {
            main: own(self.switches.main_off) < 0.5,
            standby: match own(self.switches.standby).round() as i64 {
                0 => Standby::Off,
                2 => Standby::Manual,
                _ => Standby::Auto,
            },
            valve: match own(self.switches.valve).round() as i64 {
                0 => Priority::All,
                2 => Priority::Roll,
                _ => Priority::Auto,
            },
            lever_down: value(self.outside.lever) > 0.5,
            flaps: value(self.outside.flaps).clamp(0.0, 3.0).round() as usize,
            pedals: if pressing { [0.0; 2] } else { self.outside.pedals.map(value) },
            brake: if value(self.outside.parked) > 0.5 { 2 } else { lever.clamp(0.0, 2.0) as u8 },
            skid: own(self.switches.skid_off) < 0.5,
            steering: own(self.switches.steering_off) < 0.5,
            above_taxi: self.switches.condition.iter().any(|&lever| own(lever) > HIGH_TAXI),
            at_min: self.switches.condition.iter().all(|&lever| own(lever) < MIN),
            pedals_off: own(self.switches.pedals_off) > 0.5,
            pedals_real: own(self.switches.pedals_real) > 0.5,
            tiller: value(self.outside.tiller).abs(),
            // the left aileron is up when negative, the right one when positive: data/model-behaviours.json
            ailerons: [-value(self.outside.ailerons[0]), value(self.outside.ailerons[1])],
            cover: by_key || own(self.switches.cover) > 0.5,
            charge: !by_key && own(self.switches.charge) > 0.5,
            // 0 is the lever's place under the cover, 1 to the left, 2 to the right
            hand: if by_key { self.stroke } else { (own(self.switches.hand) - 1.0).clamp(0.0, 1.0) },
            on_ground: value(self.outside.ground) > 0.5,
            altitude: value(self.outside.altitude),
            airspeed: value(self.outside.airspeed),
            rolling: value(self.outside.rolling),
            outside: value(self.outside.heat),
        }
    }
}
