//! What air, ice protection and oxygen read. The switches are those of `data/cockpit-controls.json`: a toggle is 1 when
//! its first word is lit, which is OFF for most, so 0 is a button that is in.
use do328_core::air;
use do328_core::ice::{self, Cycle, Heat};
use do328_core::oxygen;

use crate::reads::SIDES;
use crate::vars::{Given, Own, Vars};

type Pair<T> = [T; 2];

/// The variables.
pub struct Reads {
    speed: Pair<Option<Given>>,
    propeller: Pair<Option<Given>>,
    bleed: Pair<Option<Given>>,
    intake: Pair<Option<Given>>,
    apu_bleed: Own,
    dump: Option<Given>,
    ground: Option<Given>,
    airspeed: Option<Given>,
    pressure: Option<Given>,
    outside: Option<Given>,
    cloud: Option<Given>,
    ice: Option<Given>,
    probes: [Option<Given>; 3],
    doors: [Option<Given>; 3],
    exits: Pair<Own>,
    pack_off: Pair<Own>,
    by_hand: Pair<Own>,
    knobs: Pair<Own>,
    boots_off: Pair<Own>,
    propeller_heat: Pair<Own>,
    horns: Pair<Own>,
    screens_off: Pair<Own>,
    cross: Own,
    high: Own,
    recirculation_off: Own,
    efis_fan_off: Own,
    avionic_fan_off: Own,
    manual: Own,
    manual_knob: Own,
    landing: Own,
    landing_set: Own,
    cycle: Own,
    single: Own,
    test: Own,
    oxygen_off: Own,
    drop: Own,
    /// MIC / MASK of both audio panels: 0 is MASK.
    masks: [Own; 2],
}

impl Reads {
    /// Finds them.
    pub fn new(vars: &mut impl Vars) -> Self {
        let mut both = |name: &str, unit: &str| [1, 2].map(|index| vars.given(name, unit, Some(index)));
        let (speed, propeller) = (both("TURB ENG N1", "percent"), both("PROP MAX RPM PERCENT", "percent"));
        let (bleed, intake) = (both("BLEED AIR ENGINE", "bool"), both("ENG ANTI ICE", "bool"));
        let probes = [1, 2, 3].map(|index| vars.given("PITOT HEAT SWITCH", "enum", Some(index)));
        let doors = [0, 1, 2].map(|index| vars.given("INTERACTIVE POINT OPEN", "percent", Some(index)));
        let mut one = |name: &str, unit: &str| vars.given(name, unit, None);
        let (dump, ground) = (one("PRESSURIZATION DUMP SWITCH", "bool"), one("SIM ON GROUND", "bool"));
        let (airspeed, pressure) = (one("AIRSPEED INDICATED", "knots"), one("AMBIENT PRESSURE", "millibars"));
        let (outside, cloud) = (one("TOTAL AIR TEMPERATURE", "celsius"), one("AMBIENT IN CLOUD", "bool"));
        let ice = one("STRUCTURAL ICE PCT", "percent");
        let mut own = |name: &str| vars.own(&format!("DO328_{name}"));
        let mut sides = |name: &str| SIDES.map(|side| own(&format!("{name}_{side}")));
        let (pack_off, boots_off) = (sides("AIR_PACK"), sides("ICE_BLEED"));
        let (propeller_heat, horns, screens_off) = (sides("ICE_PROP"), sides("ICE_HORNS"), sides("ICE_WINDSHIELD"));
        Reads {
            exits: ["DOOR_EXIT_LEFT", "DOOR_EXIT_RIGHT"].map(&mut own),
            by_hand: ["AIR_CABIN", "AIR_COCKPIT"].map(&mut own),
            knobs: ["AIR_TEMP_CABIN", "AIR_TEMP_COCKPIT"].map(&mut own),
            cross: own("AIR_XBLEED"),
            apu_bleed: own("AIR_BLEED_APU"),
            high: own("AIR_FLOW_MODE"),
            recirculation_off: own("AIR_RECIRC"),
            efis_fan_off: own("AIR_EFIS_FAN"),
            avionic_fan_off: own("AIR_AVIONIC_FAN"),
            manual: own("PRESS_AUTO_MAN"),
            manual_knob: own("PRESS_MAN_CAB_ALT"),
            landing: own("LAND_ELEV"),
            landing_set: own("LAND_ELEV_SET"),
            cycle: own("ICE_CYCLE"),
            single: own("ICE_SINGLE"),
            test: own("ICE_DETECTOR_TEST"),
            oxygen_off: own("OXY_PAX_SUPPLY"),
            drop: own("OXY_DROP_OUT"),
            masks: ["MIC_MASK_L", "MIC_MASK_R"].map(&mut own),
            speed,
            propeller,
            bleed,
            intake,
            dump,
            ground,
            airspeed,
            pressure,
            outside,
            cloud,
            ice,
            probes,
            doors,
            pack_off,
            boots_off,
            propeller_heat,
            horns,
            screens_off,
        }
    }

    /// The switches and the aircraft now. The cabin altitude in the oxygen's inputs is not known yet.
    pub fn inputs(&self, vars: &impl Vars) -> (air::Inputs, ice::Inputs, oxygen::Inputs) {
        let value = |given: Option<Given>| given.map_or(0.0, |given| vars.given_value(given));
        let on = |given: Option<Given>| value(given) > 0.5;
        let lit = |own: Own| vars.own_value(own) > 0.5;
        let dark = |own: Own| !lit(own);
        let pressure = value(self.pressure) * 100.0;
        let (speed, outside, airspeed) = (self.speed.map(value), value(self.outside), value(self.airspeed));
        let air = air::Inputs {
            speed,
            bleed: self.bleed.map(on),
            pack: self.pack_off.map(dark),
            cross: lit(self.cross),
            apu_bleed: lit(self.apu_bleed),
            // the unit's own link tells it
            apu_ready: false,
            // the hydraulics know it
            air_mode: false,
            high: lit(self.high),
            by_hand: self.by_hand.map(lit),
            knob: self.knobs.map(|own| vars.own_value(own)),
            recirculation: dark(self.recirculation_off),
            efis_fan: dark(self.efis_fan_off),
            avionic_fan: dark(self.avionic_fan_off),
            pressure_manual: lit(self.manual),
            manual_knob: vars.own_value(self.manual_knob),
            dump: on(self.dump),
            landing: lit(self.landing_set).then(|| vars.own_value(self.landing)),
            on_ground: on(self.ground),
            door: self.doors.iter().any(|&door| value(door) > 1.0) || self.exits.into_iter().any(lit),
            airspeed,
            // before the simulator knows it, that at sea level
            pressure: if pressure > 1000.0 { pressure } else { air::sky::SEA },
            outside,
        };
        let ice = ice::Inputs {
            cycle: match vars.own_value(self.cycle).round() as i64 {
                0 => Cycle::Slow,
                1 => Cycle::Off,
                _ => Cycle::Fast,
            },
            single: lit(self.single),
            bleed: self.boots_off.map(dark),
            intake: self.intake.map(on),
            propeller_heat: self.propeller_heat.map(|own| match vars.own_value(own).round() as i64 {
                0 => Heat::Cold,
                1 => Heat::Off,
                _ => Heat::Mild,
            }),
            horns: self.horns.map(lit),
            windshield: self.screens_off.map(dark),
            probes: self.probes.map(on),
            test: lit(self.test),
            speed,
            propeller: self.propeller.map(value),
            pressure: air.pressure,
            outside,
            airspeed,
            cloud: on(self.cloud),
            ice: value(self.ice),
        };
        // the crew that puts its masks on speaks through them: QRH, PDF page 218. That who speaks so wears one is an
        // estimate, as the cockpit has no masks to take
        let pilots = self.masks.into_iter().filter(|&own| dark(own)).count() as f64;
        let oxygen = oxygen::Inputs { shut: lit(self.oxygen_off), drop: lit(self.drop), pilots, ..Default::default() };
        (air, ice, oxygen)
    }

    /// The SINGLE button is held in by its timer and springs out after the turn.
    pub fn release_single(&self, vars: &mut impl Vars, runs: bool) {
        if runs != (vars.own_value(self.single) > 0.5) {
            vars.set_own(self.single, f64::from(u8::from(runs)));
        }
    }
}
