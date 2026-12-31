//! What the electrics read: the simulator's variables, and ours, `L:DO328_...`, which are the switches of
//! `data/cockpit-controls.json` and the failures.
use do328_core::electrics::{Inputs, ac::Rectifier, breakers};
use do328_core::faults::{Fault, Faults};

use crate::failures::there;
use crate::vars::{Given, Own, Vars};

/// The sides in the names of variables.
pub const SIDES: [&str; 2] = ["LH", "RH"];

type Pair<T> = [T; 2];

/// The variables that the electrics read.
pub struct Reads {
    battery: Pair<Option<Given>>,
    generator: Pair<Option<Given>>,
    external: Pair<Option<Given>>,
    plugged: Pair<Option<Given>>,
    start: Pair<Option<Given>>,
    speed: Pair<Option<Given>>,
    propeller: Pair<Option<Given>>,
    ground: Option<Given>,
    outside: Option<Given>,
    fire: Pair<Own>,
    extra_off: Pair<Own>,
    alternator_off: Pair<Own>,
    inverter_off: Pair<Own>,
    tie: Own,
    tie_ac: Own,
    rectifier: Own,
    test: Own,
    com_hot: Own,
    faults: Vec<(Fault, Own)>,
    breakers: Vec<(&'static str, Own)>,
}

/// The variable of the breaker at a place: "A5" is `BREAKER_A05` on the ceiling, "F1" `BREAKER_WALL_L_F1` and "S1",
/// behind the seat, `BREAKER_REAR_S1`.
pub fn breaker(place: &str) -> String {
    let (row, number) = place.split_at(1);
    match row {
        "A" | "B" | "C" | "D" | "E" => format!("BREAKER_{row}{number:0>2}"),
        "F" | "G" | "I" | "K" | "L" => format!("BREAKER_WALL_L_{place}"),
        "M" | "N" | "O" | "P" | "Q" | "R" => format!("BREAKER_WALL_R_{place}"),
        _ => format!("BREAKER_REAR_{place}"),
    }
}

impl Reads {
    /// Finds them.
    pub fn new(vars: &mut impl Vars) -> Self {
        let mut both = |name: &str, unit: &str| [1, 2].map(|index| vars.given(name, unit, Some(index)));
        let battery = both("ELECTRICAL MASTER BATTERY", "bool");
        let generator = both("ELECTRICAL GENERATOR SWITCH", "bool");
        // 1 is direct and 2 alternating current: systems.cfg
        let external = both("EXTERNAL POWER ON", "bool");
        let plugged = both("EXTERNAL POWER AVAILABLE", "bool");
        let start = both("GENERAL ENG STARTER", "bool");
        let speed = both("TURB ENG N1", "percent");
        let propeller = both("PROP MAX RPM PERCENT", "percent");
        let mut sides = |name: &str| SIDES.map(|side| vars.own(&format!("DO328_{name}_{side}")));
        let (fire, alternator_off) = (sides("FIRE"), sides("ELEC_ALT"));
        let mut numbered = |name: &str| ["1", "2"].map(|n| vars.own(&format!("DO328_{name}_{n}")));
        let (extra_off, inverter_off) = (numbered("ELEC_NON_ESS"), numbered("ELEC_INV"));
        Reads {
            ground: vars.given("SIM ON GROUND", "bool", None),
            outside: vars.given("AMBIENT TEMPERATURE", "celsius", None),
            tie: vars.own("DO328_ELEC_DC_TIE"),
            tie_ac: vars.own("DO328_ELEC_AC_TIE"),
            rectifier: vars.own("DO328_ELEC_TRU"),
            test: vars.own("DO328_TEST_BAT"),
            com_hot: vars.own("DO328_COM1_HOT"),
            faults: Fault::ALL
                .iter()
                .map(|&fault| (fault, vars.own(&format!("DO328_FAIL_{}", fault.name()))))
                .collect(),
            breakers: breakers::ALL
                .iter()
                .map(|one| (one.place, vars.own(&format!("DO328_{}", breaker(one.place)))))
                .collect(),
            battery,
            generator,
            external,
            plugged,
            start,
            speed,
            propeller,
            fire,
            extra_off,
            alternator_off,
            inverter_off,
        }
    }

    /// The switches and the aircraft now. A lit OFF is a button that is out.
    pub fn inputs(&self, vars: &impl Vars) -> Inputs {
        let value = |given: Option<Given>| given.map_or(0.0, |given| vars.given_value(given));
        let on = |given: Option<Given>| value(given) > 0.5;
        let lit = |own: Own| vars.own_value(own) > 0.5;
        Inputs {
            battery: self.battery.map(on),
            generator: self.generator.map(on),
            external: on(self.external[0]),
            tie: lit(self.tie),
            extra: self.extra_off.map(|own| !lit(own)),
            alternator: self.alternator_off.map(|own| !lit(own)),
            external_ac: on(self.external[1]),
            tie_ac: lit(self.tie_ac),
            inverter: self.inverter_off.map(|own| !lit(own)),
            rectifier: match vars.own_value(self.rectifier).round() as i64 {
                0 => Rectifier::Left,
                2 => Rectifier::Right,
                _ => Rectifier::Normal,
            },
            plugged: on(self.plugged[0]),
            plugged_ac: on(self.plugged[1]),
            on_ground: on(self.ground),
            start: self.start.map(on),
            fire: self.fire.map(lit),
            speed: self.speed.map(value),
            propeller: self.propeller.map(value),
            outside: value(self.outside),
            test: lit(self.test),
            com_hot: lit(self.com_hot),
            // lib.rs and apu.rs fill these in
            motor: 0.0,
            unit: Default::default(),
            pulled: self.breakers.iter().filter(|&&(_, own)| lit(own)).map(|&(place, _)| place).collect(),
        }
    }

    /// What `L:DO328_FAIL_...` asks to fail: 1 for good, 2 until the crew resets it, see `failures.rs`.
    pub fn faults(&self, vars: &impl Vars) -> Faults {
        let mut faults = Faults::default();
        self.faults.iter().for_each(|&(fault, own)| faults.set(fault, there(vars.own_value(own))));
        faults
    }
}
