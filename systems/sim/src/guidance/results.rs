//! What the guidance tells the screens and the lamps: `L:DO328_FGC_...`, read by `avionics/src/pfd/ours.ts` and by the
//! lamps of `data/model-behaviours.json`. Angles have the core's signs, nose up and right positive.
use do328_core::guidance::computer::Computer;
use do328_core::guidance::lateral::Mode as Roll;
use do328_core::guidance::vertical::Mode as Pitch;
use do328_core::guidance::{Guidance, Inputs, words};
use do328_core::power::Power;

use crate::vars::{Own, Vars};

const NAMES: [&str; 48] = [
    "AP",
    "AP_WARNING",
    "YD",
    "LOW_BANK",
    "STANDBY",
    "COUPLED",
    "LATERAL",
    "LATERAL_ARMED",
    "VERTICAL",
    "VERTICAL_ARMED",
    "LATERAL_AGE",
    "VERTICAL_AGE",
    "BARS",
    "PITCH",
    "BANK",
    "IAS",
    "VS",
    "LIMITING",
    "FAIL",
    "FD_FAIL",
    "FD",
    "LAMP_HDG",
    "LAMP_NAV",
    "LAMP_APP",
    "LAMP_BC",
    "LAMP_FLCH",
    "LAMP_VS",
    "LAMP_ALT",
    "LAMP_VNAV",
    "NOTE_OVSP_PROTECT",
    "NOTE_FLCH_MISMANAGE",
    "NOTE_SERVO_PWR_OFF",
    "DATA_FAIL",
    "NOTE_HDG_HLD_OFF",
    "NOTE_LAT_MODE_OFF",
    "NOTE_VERT_MODE_OFF",
    "NOTE_YD_OFF",
    "NOTE_EL_TRIM_FAIL",
    "NOTE_EL_MISTRIM",
    "NOTE_AIL_MISTRIM",
    "NOTE_ELEV_LOAD",
    "NOTE_FD_GONE",
    "NOTE_CPL_INVALID",
    "NOTE_ATT_DATA",
    "NOTE_ADC_DATA",
    "NOTE_NAV_SOURCE",
    "NOTE_TEST",
    // the side whose PFD is to show, instead of the FMS, the radio that was captured: 1 left, 2 right
    "NAV_TAKEOVER",
];
/// The modes and the bars, which the screens hear over the avionics bus.
const SCREENS: [&str; 6] = ["LATERAL", "LATERAL_ARMED", "VERTICAL", "VERTICAL_ARMED", "BARS", "LIMITING"];
/// Seconds of a mode that was chosen and not captured: long enough not to flash on the PFD.
const OLD: f64 = 99.0;
/// The breakers of the servos, as in the core.
const SERVOS: [&str; 2] = ["C5", "C6"];

/// A word on the PFD, whether it was armed before, and for how long it has been flown.
#[derive(Debug, Default, Clone, Copy)]
struct Word {
    flown: &'static str,
    armed: &'static str,
    age: f64,
}

impl Word {
    /// A word that was armed a moment ago is captured now. AL-GS arms both of its modes.
    fn step(&mut self, flown: &'static str, armed: &'static str, seconds: f64) {
        self.age += seconds;
        if flown != self.flown {
            let waited = match self.armed {
                "AL-GS" => flown == "ASEL" || flown == "GS",
                // a VOR approach waits without its star
                "VOR" => flown == "VOR" || flown == "*VOR",
                word => flown == word,
            };
            self.age = if waited { 0.0 } else { OLD };
        }
        (self.flown, self.armed) = (flown, armed);
    }
}

/// The variables.
pub struct Results {
    each: [Own; NAMES.len()],
    roll: Word,
    pitch: Word,
    asked: Own,
}

impl Results {
    /// Makes them.
    pub fn new(vars: &mut impl Vars) -> Self {
        Results {
            each: NAMES.map(|name| vars.own(&format!("DO328_FGC_{name}"))),
            roll: Word::default(),
            pitch: Word::default(),
            asked: vars.own("DO328_IAS_SELECT"),
        }
    }

    /// Nothing is flown by us.
    pub fn clear(&mut self, vars: &mut impl Vars) {
        (self.roll, self.pitch) = (Word::default(), Word::default());
        self.each.iter().for_each(|&own| vars.set_own(own, 0.0));
    }

    /// Tells all of it.
    pub fn send(&mut self, vars: &mut impl Vars, now: &Guidance, inputs: &Inputs, power: Power, seconds: f64) {
        let is = |state: bool| f64::from(u8::from(state));
        let number = |words: &[&str], word| words::number(words, word).unwrap_or(0) as f64;
        let [roll, pitch] = now.words();
        let modes = &now.modes;
        let (lateral, vertical, notes) = (&modes.lateral, &modes.vertical, &modes.notes);
        self.roll.step(roll, now.armed_roll(), seconds);
        self.pitch.step(pitch, now.armed(), seconds);
        let rolls = |wanted: &[Roll]| {
            is(now.alive
                && (wanted.contains(&lateral.mode) || lateral.armed.is_some_and(|armed| wanted.contains(&armed))))
        };
        // in VNAV its lamp alone is lit
        let pitches = |wanted: Pitch| is(now.alive && !vertical.vnav && vertical.mode == wanted);
        let values = [
            f64::from(now.autopilot(inputs) as u8),
            f64::from(now.engage.warning as u8),
            is(now.engage.yaw_damper),
            is(modes.low_bank),
            is(now.alive && modes.standby()),
            // 2 is both: the dual approach
            if modes.dual(inputs) { 2.0 } else { is(modes.right) },
            number(&words::LATERAL, roll),
            number(&words::LATERAL, self.roll.armed),
            number(&words::VERTICAL, pitch),
            number(&words::VERTICAL, self.pitch.armed),
            self.roll.age,
            self.pitch.age,
            f64::from(now.bars(inputs) as u8),
            modes.wanted.pitch,
            modes.wanted.bank,
            vars.own_value(self.asked),
            vertical.climb,
            is(vertical.limiting),
            is(now.computer.failed()),
            is(now.computer.failed()),
            is(now.director(inputs)),
            // HDG is flown while a radio mode waits, and both lamps are lit
            rolls(&[Roll::Heading]),
            rolls(&[Roll::Vor, Roll::Localizer, Roll::Lnav]),
            rolls(&[Roll::VorApproach, Roll::Ils]),
            rolls(&[Roll::BackCourse]),
            pitches(Pitch::LevelChange),
            pitches(Pitch::Speed),
            pitches(Pitch::Altitude),
            is(now.alive && vertical.vnav),
            is(vertical.limiting),
            is(vertical.mismanaged),
            is(now.alive && SERVOS.iter().any(|place| !power.fed(place))),
            is(now.mute),
            is(notes.heading_hold),
            is(notes.lateral),
            is(notes.vertical),
            is(now.engage.dropped),
            is(now.surfaces.no_trim),
            f64::from(now.surfaces.pitch),
            f64::from(now.surfaces.roll),
            is(now.surfaces.load),
            is(now.alive && !now.director(inputs) && !now.engage.on && !now.engage.yaw_damper),
            is(now.alive && modes.invalid()),
            is(now.alive && inputs.sensors.no_attitude.contains(&true)),
            is(now.alive && inputs.sensors.no_air.contains(&true)),
            is(notes.source),
            is(matches!(now.computer, Computer::Tests(_))),
            if modes.takes_over() { 1.0 + is(modes.right) } else { 0.0 },
        ];
        // what comes over the avionics bus; the lamps and the autopilot's own state have their own wires
        let silent = |name: &str| now.mute && (name.starts_with("NOTE_") || SCREENS.contains(&name));
        let values = std::array::from_fn::<f64, { NAMES.len() }, _>(|i| if silent(NAMES[i]) { 0.0 } else { values[i] });
        for (&own, value) in self.each.iter().zip(values) {
            vars.set_own(own, value);
        }
    }
}
