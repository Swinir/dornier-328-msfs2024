//! The temperatures in the cabin and in the cockpit, and the two controls that hold them. AOM volume 2, PDF pages 133
//! to 136: the right pack feeds the cockpit and gives what is left to the cabin, the left one feeds the cabin.
use super::packs::Packs;
use super::{Inputs, SIDES};
use crate::electrics::Bus;
use crate::power::Power;

/// Place of the cabin in the arrays here. The left pack is its own.
pub const CABIN: usize = 0;
/// Place of the cockpit.
pub const COCKPIT: usize = 1;

/// Joule per kilogram and kelvin of air.
const AIR: f64 = 1005.0;
/// Joule per kelvin of each room with its linings and seats, watt per kelvin through its walls, and watt of the people
/// and boxes in it: estimates, so that a cold cabin gets warm in a quarter of an hour.
const ROOMS: [(f64, f64, f64); SIDES] = [(250_000.0, 110.0, 1800.0), (45_000.0, 35.0, 700.0)];
/// Kilograms a second from the right pack that stay in the cockpit, and that each recirculation fan moves between both
/// rooms: estimates. The fans turn faster in the economy mode, PDF page 133.
const COCKPIT_FLOW: f64 = 0.07;
const MIXED: [f64; 2] = [0.05, 0.025];
/// The selectors' ends in degrees Celsius: estimates.
const CHOICE: [f64; 2] = [18.0, 30.0];
/// The hottest air that a duct may bring: PDF page 135.
const HOTTEST: f64 = 80.0;
/// How strongly the control answers to a degree of difference, and the seconds in which it takes away what is left:
/// estimates.
const ANSWER: f64 = 5.0;
const PATIENCE: f64 = 120.0;

/// Both rooms, cabin first.
#[derive(Debug, Clone, Default)]
pub struct Rooms {
    /// Degrees Celsius inside.
    pub heat: [f64; SIDES],
    /// Degrees of the air that comes from the packs.
    pub supply: [f64; SIDES],
    learned: [f64; SIDES],
}

impl Rooms {
    /// One step.
    pub fn step(&mut self, inputs: &Inputs, power: Power, packs: &Packs, seconds: f64) {
        let fed = [power.fed("E4"), power.bus(Bus::Extra2)];
        for room in [CABIN, COCKPIT] {
            let pack = &packs.packs[room];
            let limits = [pack.coldest.min(HOTTEST), HOTTEST];
            let knob = (inputs.knob[room] / 100.0).clamp(0.0, 1.0);
            // the mixing valve stays where it is without power
            if !fed[room] {
                continue;
            }
            self.supply[room] = if inputs.by_hand[room] {
                limits[0] + (limits[1] - limits[0]) * knob
            } else {
                let goal = CHOICE[0] + (CHOICE[1] - CHOICE[0]) * knob;
                let off = goal - self.heat[room];
                let wanted = goal + ANSWER * off + self.learned[room];
                let held = wanted.clamp(limits[0], limits[1]);
                if held == wanted && pack.flow > 0.0 {
                    self.learned[room] += ANSWER * off * seconds / PATIENCE;
                }
                held
            };
        }
        let [left, right] = packs.used();
        let front = right.min(COCKPIT_FLOW);
        let fan = if inputs.high { MIXED[1] } else { MIXED[0] };
        let mixed = packs.mixing.iter().filter(|&&runs| runs).count() as f64 * fan;
        let [cabin, cockpit] = self.heat;
        let gains = [
            left * (self.supply[CABIN] - cabin)
                + (right - front) * (self.supply[COCKPIT] - cabin)
                + (mixed + front) * (cockpit - cabin),
            front * (self.supply[COCKPIT] - cockpit) + mixed * (cabin - cockpit),
        ];
        for (room, (holds, walls, people)) in ROOMS.into_iter().enumerate() {
            let people = if power.electrics.live(Bus::Essential) { people } else { 0.0 };
            let watts = AIR * gains[room] + walls * (inputs.outside - self.heat[room]) + people;
            self.heat[room] += watts * seconds / holds;
        }
    }

    /// Puts both rooms at a temperature, for the start.
    pub fn begin(&mut self, celsius: f64) {
        self.heat = [celsius; SIDES];
        self.supply = self.heat;
    }
}
