//! What the guidance is told. The simulator has nose down and left bank positive; the core has it the other way round.
use do328_core::faults::{Fault, Faults};
use do328_core::guidance::sensors::WRONG;
use do328_core::guidance::{Button, Inputs, Profile, Radio, Sensors, Source};
use do328_core::power::Power;

use crate::vars::{Given, Own, Vars};

/// Feet up to which a radio altimeter reads. As on the PFD, `avionics/src/pfd/altitude.ts`.
const RADIO: f64 = 2500.0;
/// The simulator's needles at full scale, and the millivolts that the core has there: two dots, 10 degrees beside a VOR
/// and 2.5 beside a localizer.
const FULL: (f64, f64, f64) = (127.0, 119.0, 150.0);
/// The ends of the elevator's trim in degrees, as in `trims.rs`.
const TRIM: (f64, f64) = (-5.0, 15.0);
/// The trim switch of a wheel at rest.
const RESTS: f64 = 1.0;

/// The number of the take-off in `L:DO328_REF_RATING`: `avionics/src/eicas/refs.ts`.
const TAKE_OFF: f64 = 1.0;

const FLIGHT: [(&str, &str); 10] = [
    ("PLANE PITCH DEGREES", "degrees"),
    ("PLANE BANK DEGREES", "degrees"),
    ("PLANE HEADING DEGREES MAGNETIC", "degrees"),
    ("SIM ON GROUND", "bool"),
    ("GEAR HANDLE POSITION", "percent over 100"),
    ("AIRSPEED INDICATED", "knots"),
    ("AIRSPEED TRUE", "knots"),
    ("AIRSPEED MACH", "mach"),
    ("VERTICAL SPEED", "feet per minute"),
    ("RADIO HEIGHT", "feet"),
];
const NAV: [(&str, &str); 11] = [
    ("NAV HAS NAV", "bool"),
    ("NAV HAS LOCALIZER", "bool"),
    ("NAV HAS GLIDE SLOPE", "bool"),
    ("NAV GS FLAG", "bool"),
    ("NAV CDI", "number"),
    ("NAV GSI", "number"),
    ("NAV OBS", "degrees"),
    ("NAV TOFROM", "enum"),
    ("NAV HAS DME", "bool"),
    ("NAV DME", "nautical miles"),
    ("NAV ACTIVE FREQUENCY", "MHz"),
];

/// The variables.
pub struct Reads {
    counts: [Own; Button::ALL.len()],
    slow: Own,
    /// Presses that came from the simulator and not from the cockpit.
    more: [u32; Button::ALL.len()],
    wheel: Own,
    tcs: [Own; 2],
    trims: [Own; 2],
    standby_trim: Own,
    /// The part of the flight that the EICAS menu has chosen, 1 for the take-off, and V1, VR and V2, 0 while not set.
    takeoff: [Own; 4],
    shakers: [Own; 2],
    bugs: [Own; 2],
    selected: Own,
    /// What each PFD shows: 1 and 2 a radio, 3 the FMS, 0 nothing told yet.
    sources: [Own; 2],
    /// Whether the PFD of each side previews its radio beside the FMS.
    previews: [Own; 2],
    flight: [Option<Given>; FLIGHT.len()],
    altitudes: [Option<Given>; 2],
    radios: [[Option<Given>; NAV.len()]; 2],
    /// The knobs of the reversionary panel, for attitude and for air data: 0 is unit 1, 1 NORM, 2 unit 2.
    reversion: [Own; 2],
    /// Its knob for the symbol generators, likewise.
    generator: Own,
    /// How far aileron and elevator are out, and the elevator's trim.
    surfaces: [Option<Given>; 2],
    trim: Option<Given>,
    /// The disconnect units of ailerons and elevators have opened.
    open: [Own; 2],
    /// The FMS: whether it steers, the course of the line, and the miles right of it (`kit/flown.ts`).
    route: [Own; 3],
    /// Its vertical profile for VNAV: whether it has one, and the values of `Profile` in their order.
    vnav: [Own; 6],
    /// A MASTER button.
    master: Own,
    acknowledged: bool,
    begun: bool,
}

/// Localizers have the odd tenths from 108.1 to 111.9 MHz: `localizer` in `avionics/src/pfd/radio.ts`.
fn localizer(megahertz: f64) -> bool {
    (108.0..112.0).contains(&megahertz) && (megahertz * 10.0 + 0.01) as u32 % 2 == 1
}

impl Reads {
    /// Finds them.
    pub fn new(vars: &mut impl Vars) -> Self {
        let mut own = |name: &str| vars.own(&format!("DO328_{name}"));
        Reads {
            counts: Button::ALL.map(|button| own(&format!("{}_PRESSED", button.name()))),
            more: Default::default(),
            wheel: own("PITCH_WHEEL"),
            tcs: ["TCS_L", "TCS_R"].map(&mut own),
            trims: ["TRIM_L", "TRIM_R"].map(&mut own),
            standby_trim: own("ELEVATOR_TRIM_RESET"),
            slow: own("FUEL_VMO_LOW"),
            takeoff: ["REF_RATING", "V1", "VR", "V2"].map(&mut own),
            shakers: ["SHAKER_LH", "SHAKER_RH"].map(&mut own),
            bugs: ["HDG_BUG_L", "HDG_BUG_R"].map(&mut own),
            selected: own("ALT_SELECT"),
            sources: ["NAV_SOURCE_L", "NAV_SOURCE_R"].map(&mut own),
            previews: ["NAV_PREVIEW_L", "NAV_PREVIEW_R"].map(&mut own),
            reversion: ["SOURCE_ATT_HDG", "SOURCE_ADC"].map(&mut own),
            generator: own("SOURCE_SG"),
            open: ["AIL_DISCONNECT", "ELEV_DISCONNECT"].map(&mut own),
            master: own("MASTER_PRESSED"),
            route: ["FMS_STEER", "FMS_STEER_TRK", "FMS_STEER_XTK"].map(&mut own),
            vnav: ["", "_CLIMB", "_FALL", "_PATH", "_SINK", "_SPEED"].map(|end| own(&format!("FMS_VNAV{end}"))),
            flight: FLIGHT.map(|(name, unit)| vars.given(name, unit, None)),
            altitudes: [1, 2].map(|n| vars.given("INDICATED ALTITUDE", "feet", Some(n))),
            radios: [1, 2].map(|n| NAV.map(|(name, unit)| vars.given(name, unit, Some(n)))),
            surfaces: ["AILERON POSITION", "ELEVATOR POSITION"].map(|name| vars.given(name, "position", None)),
            trim: vars.given("ELEVATOR TRIM POSITION", "degrees", None),
            acknowledged: false,
            begun: false,
        }
    }

    /// The trim switches are at rest when a flight begins; the cockpit tells of them only once they were used.
    pub fn rest(&mut self, vars: &mut impl Vars) {
        if !std::mem::replace(&mut self.begun, true) {
            self.trims.iter().for_each(|&trim| vars.set_own(trim, RESTS));
        }
    }

    /// Before the warnings, which take the press of a MASTER button back.
    pub fn hear(&mut self, vars: &impl Vars) {
        self.acknowledged = vars.own_value(self.master) > 0.5;
    }

    /// A button that was pressed somewhere else than in the cockpit.
    pub fn press(&mut self, button: Button) {
        self.more[button as usize] += 1;
    }

    /// All of it. `speed` is how far the IAS knob was turned, `side` the coupled one.
    pub fn inputs(&self, vars: &impl Vars, speed: f64, side: usize, power: Power, faults: Faults) -> Inputs {
        let value = |given: Option<Given>| given.map_or(0.0, |given| vars.given_value(given));
        let on = |own: Own| vars.own_value(own) > 0.5;
        let [pitch, bank, heading, ground, gear, airspeed, true_speed, mach, climb, height] = self.flight.map(value);
        let sensors = Sensors::find(power, faults, self.reversion.map(|knob| vars.own_value(knob)));
        let (air, turn) = (sensors.air[side], sensors.attitude[side]);
        let wrong = |is: bool, by: f64| if is { by } else { 0.0 };
        let (faster, higher) = (wrong(sensors.wrong_air[air], WRONG.0), wrong(sensors.wrong_air[air], WRONG.1));
        let jams = [Fault::JamAileron, Fault::JamElevator];
        Inputs {
            pressed: std::array::from_fn(|i| vars.own_value(self.counts[i]) as u32 + self.more[i]),
            wheel: vars.own_value(self.wheel) as i32,
            tcs: self.tcs.map(on),
            trimmed: on(self.standby_trim) || self.trims.iter().any(|&trim| (vars.own_value(trim) - RESTS).abs() > 0.5),
            takeoff: {
                let [rating, speeds @ ..] = self.takeoff.map(|own| vars.own_value(own));
                rating.round() == TAKE_OFF && speeds.iter().all(|&speed| speed > 0.0)
            },
            shaker: self.shakers.iter().any(|&shaker| on(shaker)),
            pitch: -pitch,
            bank: -bank,
            heading: (heading + wrong(sensors.wrong_attitude[turn], WRONG.2)).rem_euclid(360.0),
            on_ground: ground > 0.5,
            gear: gear > 0.5,
            slow: vars.own_value(self.slow) > 0.5,
            airspeed: airspeed + faster,
            true_speed,
            mach,
            altitude: value(self.altitudes[air]) + higher,
            climb,
            bugs: self.bugs.map(|bug| vars.own_value(bug)),
            selected: vars.own_value(self.selected),
            speed_knob: speed,
            radios: [0, 1].map(|side| self.radio(vars, side, faults)),
            // a reversionary panel that has failed leaves both on their own
            one_generator: !faults.has(Fault::Reversion) && vars.own_value(self.generator).round() != 1.0,
            previews: [0, 1].map(|side| self.preview(vars, side, faults)),
            radio_altitude: (!sensors.no_height && height < RADIO).then_some(height),
            sensors,
            acknowledged: self.acknowledged,
            efforts: self.surfaces.map(value),
            trim: (value(self.trim) - TRIM.0) / (TRIM.1 - TRIM.0),
            jammed: [0, 1].map(|i| faults.has(jams[i]) && !on(self.open[i])),
            vnav: self.profile(vars),
        }
    }

    /// What the FMS asks of VNAV, if it has a profile.
    fn profile(&self, vars: &impl Vars) -> Option<Profile> {
        let [has, climb, fall, path, sink, speed] = self.vnav.map(|own| vars.own_value(own));
        (has > 0.5).then_some(Profile { climb, fall, path, sink, speed })
    }

    /// What the PFD of a side shows of the radio that is chosen there.
    fn radio(&self, vars: &impl Vars, side: usize, faults: Faults) -> Radio {
        let which = match vars.own_value(self.sources[side]).round() as u8 {
            1 => 0,
            2 => 1,
            3 => {
                let [steers, course, aside] = self.route.map(|own| vars.own_value(own));
                return Radio { source: Source::Fms, received: steers > 0.5, course, aside, ..Default::default() };
            }
            _ => side,
        };
        self.tuned(vars, which, faults)
    }

    /// The radio of its own that the PFD of a side previews beside the FMS.
    fn preview(&self, vars: &impl Vars, side: usize, faults: Faults) -> Option<Radio> {
        let shown = vars.own_value(self.sources[side]).round() as u8 == 3;
        (shown && vars.own_value(self.previews[side]) > 0.5).then(|| self.tuned(vars, side, faults))
    }

    /// What a radio receives.
    fn tuned(&self, vars: &impl Vars, which: usize, faults: Faults) -> Radio {
        let [has, localizes, slopes, flag, needle, glide, course, to_from, measures, miles, frequency] =
            self.radios[which].map(|given| given.map_or(0.0, |given| vars.given_value(given)));
        let received = has > 0.5 && !faults.has([Fault::Nav1, Fault::Nav2][which]);
        let beam = if received { localizes > 0.5 } else { localizer(frequency) };
        Radio {
            source: if beam { Source::Localizer } else { Source::Vor },
            frequency,
            received,
            course,
            deviation: needle / FULL.0 * FULL.2,
            // the simulator's needle is positive below the aircraft
            glide: (received && beam && slopes > 0.5 && flag > 0.5).then(|| -glide / FULL.1 * FULL.2),
            from: to_from > 1.5,
            distance: (received && measures > 0.5).then_some(miles),
            ..Default::default()
        }
    }
}
