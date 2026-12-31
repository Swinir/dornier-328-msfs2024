//! What is kept warm with electricity: propellers, the horns of the elevator and the rudder, windshields, probes.
//! AOM volume 2, PDF pages 425 to 431 and 453 to 459; breakers on page 295.
use super::{Heat, Inputs, SIDES};
use crate::faults::{Fault, Faults};
use crate::power::Power;

/// Seconds of a turn, and when each half of the blades is warmed: PDF pages 456 and 457. The text gives the long heat
/// to BELOW -10, the headings of the tables give it to ABOVE -10. The text is taken: colder blades need more heat.
const COLD: (f64, [(f64, f64); 2]) = (85.0, [(0.0, 25.0), (42.5, 67.5)]);
const MILD: (f64, [(f64, f64); 2]) = (72.0, [(0.0, 7.0), (36.0, 43.0)]);
/// Percent of the propeller's speed that the heaters need, and degrees above which the cold setting is off: page 430.
const TURNS: f64 = 46.0;
const WARM: f64 = 10.0;
/// On the ground in air above so many degrees the windshields' heat may show a failure until it was off: QRH, PDF page
/// 296. That it takes so many seconds is an estimate, and that slower than so many knots is on the ground.
const SUMMER: f64 = 35.0;
const SOAKS: f64 = 120.0;
const SLOW: f64 = 60.0;

/// The heaters. Arrays are by side, left first. A heater that is `failed` is asked for and does not work.
#[derive(Debug, Clone, Default)]
pub struct Heaters {
    /// Which blades of a propeller are warmed now: 0 none, 1 the first three, 2 the others.
    pub blades: [u8; SIDES],
    /// See the type.
    pub propeller_failed: [bool; SIDES],
    /// The left button warms the left elevator's and the rudder's horn, the right one the right elevator's.
    pub horns: [bool; SIDES],
    /// See the type.
    pub horn_failed: [bool; SIDES],
    /// The windshields in front.
    pub front: [bool; SIDES],
    /// See the type.
    pub front_failed: [bool; SIDES],
    /// The side windows.
    pub side: [bool; SIDES],
    /// See the type.
    pub side_failed: [bool; SIDES],
    /// The pitot probes: left, right, standby.
    pub pitot: [bool; 3],
    /// See the type.
    pub pitot_failed: [bool; 3],
    /// The vanes for the angle of attack.
    pub vane_failed: [bool; SIDES],
    /// The probe for the air temperature, on the button of the standby pitot probe.
    pub thermometer_failed: bool,
    clocks: [f64; SIDES],
    soaked: [f64; SIDES],
}

impl Heaters {
    /// One step.
    pub fn step(&mut self, inputs: &Inputs, power: Power, faults: Faults, seconds: f64) {
        for i in 0..SIDES {
            let has = |pair: [Fault; SIDES]| faults.has(pair[i]);
            let mains = power.heat(i);
            let set = inputs.propeller_heat[i];
            let allowed = inputs.propeller[i] >= TURNS && !(set == Heat::Cold && inputs.outside > WARM);
            let works = power.fed(["E9", "E28"][i]) && mains && !has([Fault::PropellerHeat1, Fault::PropellerHeat2]);
            self.propeller_failed[i] = set != Heat::Off && !(allowed && works);
            let runs = set != Heat::Off && !self.propeller_failed[i];
            let (turn, halves) = if set == Heat::Cold { COLD } else { MILD };
            self.clocks[i] = if runs { (self.clocks[i] + seconds) % turn } else { 0.0 };
            let warm = |half: (f64, f64)| runs && (half.0..half.1).contains(&self.clocks[i]);
            self.blades[i] = if warm(halves[0]) { 1 } else { 2 * u8::from(warm(halves[1])) };

            let works = power.fed(["E12", "W8"][i]) && mains && !has([Fault::HornHeat1, Fault::HornHeat2]);
            (self.horns[i], self.horn_failed[i]) = asked(inputs.horns[i], works);

            // each button warms its windshield and the side window across, from its own alternating current bus
            let far = 1 - i;
            let hot = self.soaked[i] >= SOAKS || inputs.outside > SUMMER && inputs.airspeed < SLOW;
            self.soaked[i] = if inputs.windshield[i] && hot { self.soaked[i] + seconds } else { 0.0 };
            let cool = self.soaked[i] < SOAKS;
            let works = power.fed(["E24", "W5"][i]) && mains && !has([Fault::ScreenHeat1, Fault::ScreenHeat2]);
            let works = works && cool;
            (self.front[i], self.front_failed[i]) = asked(inputs.windshield[i], works);
            let works = power.fed(["E8", "E25"][far]) && mains;
            (self.side[far], self.side_failed[far]) = asked(inputs.windshield[i], works);

            self.vane_failed[i] = inputs.probes[i] && !power.fed(["E11", "R9"][i]);
        }
        let fed = ["E13", "R8", "W6"].map(|place| power.fed(place));
        let broken = [Fault::PitotHeat1, Fault::PitotHeat2, Fault::PitotHeat3].map(|fault| faults.has(fault));
        for i in 0..3 {
            (self.pitot[i], self.pitot_failed[i]) = asked(inputs.probes[i], fed[i] && !broken[i]);
        }
        self.thermometer_failed = inputs.probes[2] && !power.fed("E23");
    }
}

/// Whether a heater is warm, and whether it is asked for in vain.
fn asked(on: bool, works: bool) -> (bool, bool) {
    (on && works, on && !works)
}
