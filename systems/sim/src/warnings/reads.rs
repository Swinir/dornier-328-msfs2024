//! What the crew warnings read: the simulator's aircraft, our switches, and what our other systems have written before.
//! Buses and breakers: AOM volume 2, PDF pages 292 to 296.
use do328_core::electrics::Bus;
use do328_core::power::Power;
use do328_core::warnings::configuration::Configuration;
use do328_core::warnings::master::{WORDS, Word};
use do328_core::warnings::{Flight, Inputs, gear::Gear, stall};

use crate::reads::SIDES;
use crate::vars::{Given, Own, Vars};

type Pair<T> = [T; 2];

/// Psi under which OIL PRS is lit: `engine.oil_pressure_min_ground_idle` of `data/do328-110.json`.
const OIL: f64 = 40.0;
/// Percent of a door's way that still counts as shut.
const SHUT: f64 = 1.0;
/// Of a gear leg's way, from which it is down and locked.
const LOCKED: f64 = 0.999;
/// Degrees of the elevator's trim tabs at the simulator's 100 percent up and down: `avionics/src/kit/trim.ts`.
const TAB: Pair<f64> = [15.0, 5.0];

struct Outside {
    ground: Option<Given>,
    speed: Option<Given>,
    mach: Option<Given>,
    altitude: Option<Given>,
    height: Option<Given>,
    weight: Option<Given>,
    load: Option<Given>,
    trim: Option<Given>,
    parked: Option<Given>,
    column: Option<Given>,
    apu_fire: Option<Given>,
    /// Ours, from `L:DO328_FAIL_APU_FIRE`.
    apu_burns: Own,
    fire: Pair<Option<Given>>,
    power: Pair<Option<Given>>,
    flaps: Pair<Option<Given>>,
    gear: [Option<Given>; 3],
    doors: [Option<Given>; 3],
}

/// All that they read.
pub struct Reads {
    outside: Outside,
    /// The fire panel's TEST switches, left, right, APU: 2 is FIRE SQUIB.
    fire_test: [Own; 3],
    oil: Pair<Own>,
    torque: Pair<Own>,
    /// BAT1 OVHT, BAT2 OVHT, OXYGEN and CAB ALT, which their systems write.
    words: [(Word, Own); 4],
    panel: Own,
    pressed: Own,
    caution: Own,
    lamp_test: Own,
    condition: Pair<Own>,
    autofeather: Own,
    configuration_test: Own,
    gear_test: Own,
    horns: Pair<Own>,
    stall_test: Pair<Own>,
    pusher_off: Own,
    slow: Own,
}

impl Reads {
    /// Finds them.
    pub fn new(vars: &mut impl Vars) -> Self {
        let both = |vars: &mut _, name: &str, unit: &str| [1, 2].map(|n| Vars::given(vars, name, unit, Some(n)));
        let fire = both(vars, "ENG ON FIRE", "bool");
        let power = both(vars, "GENERAL ENG THROTTLE LEVER POSITION", "percent");
        let doors = [0, 1, 2].map(|n| vars.given("INTERACTIVE POINT OPEN", "percent", Some(n)));
        let apu_burns = vars.own("DO328_APU_BURNS");
        let mut one = |name: &str, unit: &str| vars.given(name, unit, None);
        let outside = Outside {
            ground: one("SIM ON GROUND", "bool"),
            speed: one("AIRSPEED INDICATED", "knots"),
            mach: one("AIRSPEED MACH", "mach"),
            altitude: one("PRESSURE ALTITUDE", "feet"),
            height: one("RADIO HEIGHT", "feet"),
            weight: one("TOTAL WEIGHT", "kilograms"),
            load: one("G FORCE", "gforce"),
            trim: one("ELEVATOR TRIM PCT EX2", "percent"),
            parked: one("BRAKE PARKING POSITION", "bool"),
            column: one("YOKE Y POSITION", "percent"),
            apu_fire: one("APU ON FIRE DETECTED", "bool"),
            apu_burns,
            flaps: ["LEFT", "RIGHT"].map(|side| one(&format!("TRAILING EDGE FLAPS {side} ANGLE"), "degrees")),
            gear: ["CENTER", "LEFT", "RIGHT"].map(|leg| one(&format!("GEAR {leg} POSITION"), "percent over 100")),
            fire,
            power,
            doors,
        };
        let mut own = |name: &str| vars.own(&format!("DO328_{name}"));
        let mut sides = |name: &str| SIDES.map(|side| own(&format!("{name}_{side}")));
        let (oil, torque) = (sides("ENG_OIL_PRESS"), sides("ENG_TORQUE"));
        let (horns, stall_test) = (sides("ICE_HORNS"), sides("TEST_STALL"));
        Reads {
            outside,
            oil,
            torque,
            horns,
            stall_test,
            fire_test: ["LH", "RH", "APU"].map(|side| own(&format!("FIRE_TEST_{side}"))),
            words: [
                (Word::Battery1, own("WARN_L_OIL_PRS_LOWER_BAT1_OVHT")),
                (Word::Battery2, own("WARN_R_OIL_PRS_LOWER_BAT2_OVHT")),
                (Word::Oxygen, own("WARN_OXYGEN_OXYGEN")),
                (Word::Cabin, own("WARN_CAB_ALT_CAB_ALT")),
            ],
            panel: own("POWER_WARN_PANEL"),
            pressed: own("MASTER_PRESSED"),
            caution: own("NEW_CAUTION"),
            lamp_test: own("LAMP_TEST"),
            condition: ["CONDITION_L", "CONDITION_R"].map(&mut own),
            autofeather: own("FEATHER_AUTO"),
            configuration_test: own("TEST_TO_CONF"),
            gear_test: own("GEAR_LAMP_TEST"),
            pusher_off: own("STICK_PUSHER"),
            slow: own("FUEL_VMO_LOW"),
        }
    }

    /// The MASTER buttons and the screens set their variable to 1, and we take it back.
    pub fn take(&self, vars: &mut impl Vars) {
        [self.pressed, self.caution].into_iter().for_each(|own| vars.set_own(own, 0.0));
    }

    /// The aircraft now.
    pub fn inputs(&self, vars: &impl Vars, power: Power) -> Inputs {
        let value = |given: Option<Given>| given.map_or(0.0, |given| vars.given_value(given));
        let on = |given: Option<Given>| value(given) > 0.5;
        let lit = |own: Own| vars.own_value(own) > 0.5;
        let outside = &self.outside;
        // the first has two places in the list, on two buses: that either feeds it is an estimate
        let radio = ["B18", "G9", "P5"].iter().any(|place| power.fed(place));
        let trim = value(outside.trim);
        Inputs {
            flight: Flight {
                on_ground: on(outside.ground),
                airspeed: value(outside.speed),
                mach: value(outside.mach),
                altitude: value(outside.altitude),
                height: outside.height.filter(|_| radio).map(|height| vars.given_value(height)),
                weight: value(outside.weight),
                load: value(outside.load),
                flaps: outside.flaps.map(value),
                power: outside.power.map(value),
                torque: self.torque.map(|own| vars.own_value(own)),
                slow: lit(self.slow),
            },
            causes: self.causes(vars, power),
            panel: lit(self.panel),
            tones: power.fed("A17") || power.fed("N2"),
            pressed: lit(self.pressed),
            caution: lit(self.caution),
            // ground.rs asks for it
            voice: false,
            lamp_test: lit(self.lamp_test),
            configuration: Configuration {
                trim: trim / 100.0 * TAB[usize::from(trim < 0.0)],
                condition: self.condition.map(|own| vars.own_value(own)),
                parked: on(outside.parked),
                autofeather: lit(self.autofeather),
                test: lit(self.configuration_test),
            },
            gear: Gear {
                // a leg that the simulator does not know cannot be up
                down: outside.gear.iter().flatten().all(|&leg| vars.given_value(leg) > LOCKED),
                test: lit(self.gear_test),
                ice: self.horns.into_iter().any(lit),
            },
            stall: stall::Inputs {
                test: self.stall_test.map(lit),
                powered: ["A19", "N5"].map(|place| power.fed(place)),
                pusher: !lit(self.pusher_off) && power.fed("N8") && power.fed("N9"),
                column: value(outside.column),
            },
        }
    }

    fn causes(&self, vars: &impl Vars, power: Power) -> [bool; WORDS] {
        let value = |given: Option<Given>| given.map_or(0.0, |given| vars.given_value(given));
        let mut causes = [false; WORDS];
        let fires = [
            (Word::FireLeft, self.outside.fire[0], "C17"),
            (Word::FireRight, self.outside.fire[1], "C21"),
            (Word::FireApu, self.outside.apu_fire, "C19"),
        ];
        for ((word, burns, breaker), test) in fires.into_iter().zip(self.fire_test) {
            let found = value(burns) > 0.5 || vars.own_value(test).round() == 2.0;
            causes[word as usize] = found && power.fed(breaker);
        }
        causes[Word::FireApu as usize] |= vars.own_value(self.outside.apu_burns) > 0.5 && power.fed("C19");
        for (word, oil) in [Word::OilLeft, Word::OilRight].into_iter().zip(self.oil) {
            causes[word as usize] = vars.own_value(oil) < OIL;
        }
        for (word, own) in self.words {
            causes[word as usize] = vars.own_value(own) > 0.5;
        }
        causes[Word::Doors as usize] = self.outside.doors.iter().any(|&door| value(door) > SHUT);
        // CHECK DU on both sides. Without failures of their own: both breakers out while the buses live, an estimate
        let dark = [(Bus::Essential, "A11"), (Bus::Bus2, "A27")];
        causes[Word::Displays as usize] =
            dark.iter().all(|&(bus, place)| power.electrics.live(bus) && power.pulled.has(place));
        causes
    }
}
