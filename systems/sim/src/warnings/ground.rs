//! The ground proximity warning between the core and the simulator: what it reads, and what it tells the primary flight
//! displays, the messages, the buttons and the sound. Its wiring: AOM volume 2, PDF page 899.
use do328_core::faults::{Fault, Faults};
use do328_core::ground_proximity::{GroundProximity, Inputs};
use do328_core::power::Power;
use do328_core::warnings;

use crate::vars::{Given, Own, Vars};

/// Degrees of flaps from which they are set for landing: position 20 of the wiring, and a little less for a flap that
/// stands not quite there, an estimate.
const LANDING: f64 = 19.0;
/// The needle of the glide slope at its end, and the dots that it shows there: `avionics/src/pfd/radio.ts`.
const NEEDLE: f64 = 119.0;
const DOTS: f64 = 2.0;
/// Degrees of two dots, the half width of a glide slope: beyond the needle's end the angle itself counts. Estimate.
const WIDE: f64 = 0.7;
/// The number of the key GPWS on the TEST menu: `avionics/src/mfd/menu.ts`.
const KEY: f64 = 5.0;

/// A receiver: whether it has a glide slope, whether that is valid, the needle, and the degrees beside it.
type Receiver = [Option<Given>; 4];

/// The warning with its variables.
pub struct Ground {
    now: GroundProximity,
    height: Option<Given>,
    climb: Option<Given>,
    receivers: [Receiver; 2],
    decision: [Own; 2],
    tests: [Own; 2],
    flaps_button: Own,
    /// The GS CNCL buttons turn theirs over at a push. Both show what the computer holds.
    cancel: [Own; 2],
    results: [Own; 5],
}

impl Ground {
    /// Finds and makes them.
    pub fn new(vars: &mut impl Vars) -> Self {
        let receivers = [1, 2].map(|n| {
            [("NAV HAS GLIDE SLOPE", "bool"), ("NAV GS FLAG", "bool"), ("NAV GSI", "number")]
                .into_iter()
                .chain([("NAV GLIDE SLOPE ERROR", "degrees")])
                .map(|(name, unit)| vars.given(name, unit, Some(n)))
                .collect::<Vec<_>>()
                .try_into()
                .expect("four")
        });
        let (height, climb) =
            (vars.given("RADIO HEIGHT", "feet", None), vars.given("VERTICAL SPEED", "feet per minute", None));
        let mut own = |name: &str| vars.own(&format!("DO328_{name}"));
        Ground {
            now: GroundProximity::default(),
            height,
            climb,
            receivers,
            decision: ["DH_SET_L", "DH_SET_R"].map(&mut own),
            tests: ["TEST_MFD1", "TEST_MFD2"].map(&mut own),
            flaps_button: own("FLAPS_OVERRIDE"),
            cancel: ["GS_CNCL_L", "GS_CNCL_R"].map(&mut own),
            results: ["GPWS_FAIL", "GPWS_WARNING", "GPWS_BELOW_GLIDE", "GPWS_FLAPS_OVERRIDE", "GPWS_VOICE"].map(own),
        }
    }

    /// What it feels now. It has much in common with the other warnings.
    pub fn inputs(&self, vars: &impl Vars, all: &warnings::Inputs, power: Power, faults: Faults) -> Inputs {
        let value = |given: Option<Given>| given.map_or(0.0, |given| vars.given_value(given));
        let lit = |own: Own| vars.own_value(own) > 0.5;
        let any = |places: &[&str]| places.iter().any(|place| power.fed(place));
        // radio altimeter 1 alone; its breaker has two places, and attitude reference 1 has two feeds
        let radio = any(&["B18", "G9"]) && !faults.has(Fault::RadioAltimeter1);
        let height = self.height.filter(|_| radio).map(|height| vars.given_value(height));
        // the page draws one decision height for both sides: the higher one, an estimate
        let decision = self.decision.map(|own| vars.own_value(own)).into_iter().fold(0.0, f64::max);
        let units = [Fault::AirData1, Fault::Attitude1];
        Inputs {
            powered: power.fed("S5"),
            broken: faults.has(Fault::GroundProximity),
            sensors: power.fed("A15") && any(&["A25", "F1"]) && units.iter().all(|&unit| !faults.has(unit)),
            buttons: power.fed("U3"),
            on_ground: all.flight.on_ground,
            height,
            altitude: all.flight.altitude,
            sink: -value(self.climb),
            airspeed: all.flight.airspeed,
            gear: all.gear.down,
            flaps: all.flight.flaps.iter().all(|&degrees| degrees >= LANDING),
            flaps_button: lit(self.flaps_button),
            // the first receiver that has a glide slope: estimate
            below: self.receivers.iter().find_map(|receiver| below(receiver.map(value))),
            decision: (decision > 0.0).then_some(decision),
            cancel: self.cancel.iter().any(|&own| lit(own) != self.now.cancelled),
            test: self.tests.iter().any(|&own| vars.own_value(own).round() == KEY),
        }
    }

    /// One step. Whether a voice is asked for.
    pub fn step(&mut self, inputs: &mut Inputs, seconds: f64) -> bool {
        self.now.step(inputs, seconds);
        inputs.cancel = false;
        self.now.voice.is_some()
    }

    /// A more important sound was heard instead of the voice.
    pub fn unheard(&mut self) {
        self.now.unheard();
    }

    /// Tells what came of it.
    pub fn send(&self, vars: &mut impl Vars, inputs: &Inputs) {
        let is = |state: bool| f64::from(u8::from(state));
        let now = &self.now;
        let voice = now.voice.map_or(0.0, |voice| f64::from(voice as u8));
        let lamp = is(inputs.flaps_button && inputs.buttons);
        let values = [is(now.fail), is(now.warns), is(now.below_glide), lamp, voice];
        self.results.into_iter().zip(values).for_each(|(own, value)| vars.set_own(own, value));
        self.cancel.into_iter().for_each(|own| vars.set_own(own, is(now.cancelled)));
    }
}

/// Dots below the glide slope of a receiver, None when it has none. The needle goes up when the aircraft is too low.
fn below([has, valid, needle, degrees]: [f64; 4]) -> Option<f64> {
    let shown = -needle / NEEDLE * DOTS;
    // at its end the needle says no more
    let ends = shown.abs() > 0.95 * DOTS;
    let dots = if ends { shown.abs().max(degrees.abs() / WIDE * DOTS).copysign(shown) } else { shown };
    (has > 0.5 && valid > 0.5).then_some(dots)
}
