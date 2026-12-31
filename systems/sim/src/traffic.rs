//! The traffic warning between the core and the simulator. The simulator tells of its traffic only to the pages in
//! JavaScript, so a screen passes it on: `avionics/src/kit/traffic.ts`. Its wiring: AOM volume 2, PDF page 868.
use do328_core::clock::STEP;
use do328_core::faults::{Fault, Faults};
use do328_core::power::Power;
use do328_core::traffic::{Inputs, MOST, Mode, Reading, Traffic};

use crate::vars::{Given, Own, Vars};

/// The number of the key TCAS on the TEST menu: `avionics/src/mfd/menu.ts`.
const KEY: f64 = 3.0;
/// The simulator's states of the transponder from which it tells its altitude, and the last one, "ground".
const TELLS: std::ops::Range<f64> = 3.5..5.5;

/// The warning with its variables.
pub struct Link {
    now: Traffic,
    /// Latitude, longitude, altitude, height, pressure altitude, climb, whether we stand, the transponder's state.
    ours: [Option<Given>; 8],
    /// The simulator's time of the last news.
    time: Own,
    read: f64,
    /// Number, latitude, longitude and altitude of each of the others, and what the screens make of it.
    others: [[Own; 5]; MOST],
    mode: Own,
    tests: [Own; 2],
    ground_voice: Own,
    lamps: [Own; 2],
    /// The state, the voice, the red band and the green one.
    results: [Own; 6],
}

impl Link {
    /// Finds and makes them.
    pub fn new(vars: &mut impl Vars) -> Self {
        let state = vars.given("TRANSPONDER STATE", "enum", Some(1));
        let mut one = |name: &str, unit: &str| vars.given(name, unit, None);
        let ours = [
            one("PLANE LATITUDE", "degrees"),
            one("PLANE LONGITUDE", "degrees"),
            one("PLANE ALTITUDE", "feet"),
            one("RADIO HEIGHT", "feet"),
            one("PRESSURE ALTITUDE", "feet"),
            one("VERTICAL SPEED", "feet per minute"),
            one("SIM ON GROUND", "bool"),
            state,
        ];
        let mut own = |name: &str| vars.own(&format!("DO328_{name}"));
        Link {
            now: Traffic::default(),
            ours,
            time: own("TCAS_TIME"),
            read: 0.0,
            others: std::array::from_fn(|i| {
                ["ID", "LAT", "LON", "ALT", "SEEN"].map(|what| own(&format!("TCAS_{}_{what}", i + 1)))
            }),
            mode: own("TCAS_MODE"),
            tests: ["TEST_MFD1", "TEST_MFD2"].map(&mut own),
            ground_voice: own("GPWS_VOICE"),
            lamps: ["TCAS_ALERT_L_TCAS", "TCAS_ALERT_R_TCAS"].map(&mut own),
            results: ["STATE", "VOICE", "RED_LOW", "RED_HIGH", "GREEN_LOW", "GREEN_HIGH"]
                .map(|name| own(&format!("TCAS_{name}"))),
        }
    }

    /// The steps that are due.
    pub fn steps(&mut self, vars: &mut impl Vars, due: u32, power: Power, faults: Faults) {
        let mut inputs = self.inputs(vars, power, faults);
        for _ in 0..due {
            self.now.step(&inputs, STEP);
            inputs.reading = None;
        }
        self.send(vars, &inputs);
    }

    fn inputs(&mut self, vars: &impl Vars, power: Power, faults: Faults) -> Inputs {
        let value = |own: Own| vars.own_value(own);
        let [north, east, altitude, height, pressure, climb, ground, state] =
            self.ours.map(|given| given.map_or(0.0, |given| vars.given_value(given)));
        // one of two units is enough. The breakers of the radio altimeters as in `warnings/reads.rs`
        let any = |units: &[(&str, Fault)]| units.iter().any(|&(place, fault)| power.fed(place) && !faults.has(fault));
        let (first, second) = (Fault::RadioAltimeter1, Fault::RadioAltimeter2);
        let radio = any(&[("B18", first), ("G9", first), ("P5", second)]);
        let air = any(&[("A15", Fault::AirData1), ("B28", Fault::AirData2)]);
        let answers = any(&[("B22", Fault::Atc1), ("O2", Fault::Atc2)]);
        let time = value(self.time);
        let news = time.to_bits() != self.read.to_bits();
        self.read = time;
        Inputs {
            powered: power.fed("S7"),
            // it asks the others through a transponder; that it fails without one is an estimate
            broken: faults.has(Fault::TrafficWarning) || !answers,
            mode: match value(self.mode) {
                _ if !TELLS.contains(&state) => Mode::Off,
                ..0.5 => Mode::Off,
                ..1.5 => Mode::TrafficOnly,
                _ => Mode::Full,
            },
            height: radio.then_some(height),
            pressure: air.then_some(pressure),
            on_ground: ground > 0.5,
            climb,
            muted: value(self.ground_voice) > 0.5,
            // only on the ground, as the key: the menu leaves it out in flight
            test: self.tests.iter().any(|&own| (value(own) - KEY).abs() < 0.5),
            reading: news.then(|| Reading {
                time,
                place: [north, east],
                altitude,
                others: self
                    .others
                    .iter()
                    .map(|one| one.map(value))
                    .filter(|one| one[0] > 0.5)
                    .map(|[id, north, east, altitude, _]| (id as u32, [north, east], altitude))
                    .collect(),
            }),
        }
    }

    fn send(&self, vars: &mut impl Vars, inputs: &Inputs) {
        let now = &self.now;
        for one in &self.others {
            // above or below 500 ft a minute there is an arrow: page 884
            let (seen, climb) = now.shown(vars.own_value(one[0]) as u32);
            let way = if climb.abs() < 500.0 { 0.0 } else { climb.signum() };
            vars.set_own(one[4], f64::from(seen as u8) + 10.0 * (way + 1.0));
        }
        let lamp = f64::from(u8::from(now.alerts()));
        self.lamps.into_iter().for_each(|own| vars.set_own(own, lamp));
        let [red, green] =
            [now.advice.map(|it| it.red), now.advice.and_then(|it| it.green)].map(Option::unwrap_or_default);
        let voice = now.voice(inputs).map_or(0.0, |voice| f64::from(voice as u8));
        let values = [f64::from(now.state as u8), voice, red[0], red[1], green[0], green[1]];
        self.results.into_iter().zip(values).for_each(|(own, value)| vars.set_own(own, value));
    }
}

#[cfg(test)]
mod tests;
