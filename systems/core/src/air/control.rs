//! What drives the two outflow valves: the automatic controller the rear one, the pilots' knob the front one.
//! AOM volume 2, PDF pages 119 to 126 and 143 to 145.
use super::sky::{PSI, altitude, pressure};
use super::{Inputs, SIDES};
use crate::engines::parts::along;
use crate::faults::{Fault, Faults};
use crate::power::Power;

/// The most feet a minute that the controller asks for: less than the 550 of PDF page 143, for the valve swings a
/// little; how much less is an estimate.
pub const RATE: f64 = 480.0;
/// Seconds in which it comes to that rate, gently for the ears: estimate.
const GENTLE: f64 = 15.0;
/// The schedule, feet outside and inside: QRH, PDF page 231. Volume 2 has 5,325 ft in its fifth row, PDF page 143.
const SCHEDULE: [(f64, f64); 7] = [
    (5_000.0, 0.0),
    (10_000.0, 1_000.0),
    (15_000.0, 2_100.0),
    (20_000.0, 3_400.0),
    (25_000.0, 5_300.0),
    (30_000.0, 7_600.0),
    (31_000.0, 8_000.0),
];
/// The most that the controller allows between inside and outside, psi: PDF page 143.
pub const MOST: f64 = 6.75;
/// Before the take-off the cabin goes so many feet under the field: the manual says that it does, how far is an
/// estimate. It begins when an engine turns faster than this percentage, for the page does not say when: estimate.
const BEFORE: (f64, f64) = (150.0, 88.0);
/// How far the valve opens for a pascal too much when the cabin is this many pascal over the outside, and the seconds
/// in which it takes away what is left: estimates that make the pressure follow within a few seconds without swinging.
/// With less pressure behind it the valve must move further.
const ANSWER: (f64, f64) = (1.5e-4, 46_000.0);
const PATIENCE: f64 = 4.0;
/// The knob's place in percent up to which it stands at AUTO, below DN: estimate.
const DETENT: f64 = 3.0;
/// Feet a minute at DN and at UP: PDF page 143.
const HAND: [f64; 2] = [-1500.0, 2500.0];
/// How far the front valve moves in a second for a foot a minute of difference: estimate.
const HAND_ANSWER: f64 = 8e-6;

/// The cabin altitude for an altitude of the aircraft, in feet.
pub fn schedule(outside: f64) -> f64 {
    along(&SCHEDULE, outside)
}

/// Both controls.
#[derive(Debug, Clone, Default)]
pub struct Control {
    /// The pressure that the controller holds now, pascal. It creeps to its goal.
    pub held: f64,
    /// The controller works.
    pub works: bool,
    learned: f64,
    pace: f64,
}

impl Control {
    /// Where the rear valve goes, 0 to 1, in the automatic mode. `cabin` is the pressure inside in pascal.
    pub fn automatic(&mut self, inputs: &Inputs, power: Power, faults: Faults, cabin: f64, seconds: f64) -> f64 {
        self.works = (power.fed("D5") || power.fed("X6")) && !faults.has(Fault::CabinControl);
        if !self.works || inputs.pressure_manual {
            // it takes over from the pressure that it finds
            (self.held, self.learned, self.pace) = (cabin, 0.0, 0.0);
            return 0.0;
        }
        let (outside, fast) = (inputs.pressure, inputs.speed.iter().any(|&speed| speed > BEFORE.1));
        // in the air it holds the cabin at the schedule, so on a high field pressure stays after the landing: CAB DUMP
        // takes it away, QRH, PDF page 179
        let on_ground = inputs.on_ground && !inputs.air_mode;
        let goal = if on_ground {
            if fast { pressure(altitude(outside) - BEFORE.0) } else { outside }
        } else {
            let wanted = schedule(altitude(outside)).max(inputs.landing.unwrap_or(f64::NEG_INFINITY));
            pressure(wanted).min(outside + MOST * PSI).max(outside)
        };
        let (now, most) = (altitude(self.held), RATE / 60.0);
        let left = altitude(goal) - now;
        let harder = most / GENTLE * seconds;
        self.pace += (left.clamp(-most, most) - self.pace).clamp(-harder, harder);
        let step = (self.pace * seconds).clamp(left.min(0.0), left.max(0.0));
        self.held = pressure(now + step).min(outside + MOST * PSI);
        if on_ground && !fast && self.held <= outside + 30.0 {
            self.learned = 1.0;
            return 1.0;
        }
        let off = cabin - self.held;
        let answer = ANSWER.0 * (ANSWER.1 / (cabin - outside).max(500.0)).sqrt();
        self.learned = (self.learned + answer * off * seconds / PATIENCE).clamp(0.0, 1.0);
        (answer * off + self.learned).clamp(0.0, 1.0)
    }
}

/// Where the front valve goes from `place` when the cabin climbs with `rate` feet a minute. The knob asks for a rate;
/// in its detent it shuts the valve.
pub fn by_hand(knob: f64, place: f64, rate: f64, seconds: f64) -> f64 {
    if knob <= DETENT {
        return 0.0;
    }
    let wanted = HAND[0] + (HAND[1] - HAND[0]) * (knob - DETENT) / (100.0 - DETENT);
    (place + HAND_ANSWER * (wanted - rate) * seconds).clamp(0.0, 1.0)
}

/// Feet that the two sensors may differ, feet a minute, and seconds until it is told: PDF page 122.
const APART: (f64, f64, f64) = (600.0, 600.0, 20.0);
/// What the backup sensor's line says without power: 0 volt is 550 millibar, the jet's training manual 21, page 61.
const SILENT: f64 = 55_000.0;

/// Cabin altitude in feet above which the red panel warns: PDF page 121.
const WARNS: f64 = 9500.0;

/// The backup sensor, which feeds the red panel, and its comparison with the controller's own. That the screens take its
/// word while the controller is dead is an estimate.
#[derive(Debug, Clone, Default)]
pub struct Backup {
    /// Feet and feet a minute that it tells.
    pub told: [f64; SIDES],
    /// Both sensors differ for too long.
    pub differs: bool,
    /// CAB ALT on the red panel.
    pub warns: bool,
    late: f64,
}

impl Backup {
    /// One step with the true pressure and rate.
    pub fn step(&mut self, power: Power, cabin: f64, rate: f64, seconds: f64) {
        let fed = power.fed("D26");
        self.told = if fed { [altitude(cabin), rate] } else { [altitude(SILENT), 0.0] };
        // the line of the warning is open without power, the same page
        self.warns = fed && self.told[0] > WARNS;
        let apart = (self.told[0] - altitude(cabin)).abs() > APART.0 || (self.told[1] - rate).abs() > APART.1;
        self.late = if apart { self.late + seconds } else { 0.0 };
        self.differs = self.late > APART.2;
    }
}
