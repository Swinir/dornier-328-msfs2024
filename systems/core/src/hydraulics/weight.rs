//! What the aircraft is told of the weight on its wheels. Each leg has two proximity switches, one for system 1 and one
//! for system 2, and the proximity switch unit listens to them: AOM volume 2, PDF pages 699, 701 and 719.
use crate::faults::{Fault, Faults};

/// Feet above the field from which a system that still tells the ground has failed: PDF page 672.
const CLIMBED: f64 = 400.0;

/// The two systems and the unit.
#[derive(Debug, Default, Clone)]
pub struct Weight {
    /// What systems 1 and 2 tell: the aircraft stands.
    pub told: [bool; 2],
    /// WOW 1 INOP and WOW 2 INOP, which only come on the ground: PDF page 672.
    pub inoperative: [bool; 2],
    /// The proximity switch unit gives nothing. None of its signals is there, so all takes the aircraft to fly: the
    /// steps of the QRH, PDF page 172, fit nothing else, but it is an estimate.
    pub dead: bool,
    /// The unit has found a switch that it cannot trust, or its two systems disagree: PDF page 708.
    pub doubted: bool,
    /// What they tell is not so: it stands and is told to fly, or the other way round.
    pub wrong: bool,
    /// They told the ground in the air, on the last flight.
    late: [bool; 2],
    field: f64,
}

impl Weight {
    /// One step with the truth, and the feet of the pressure altitude. `fed` is whether the unit has power.
    pub fn step(&mut self, on_ground: bool, altitude: f64, fed: bool, faults: Faults) {
        self.dead = !fed || faults.has(Fault::ProximityUnit);
        let stays = [Fault::Weight1, Fault::Weight2].map(|fault| faults.has(fault));
        for (told, stays) in self.told.iter_mut().zip(stays) {
            *told = if self.dead {
                false
            } else if stays {
                *told
            } else {
                on_ground
            };
        }
        self.doubted = !self.dead && (faults.has(Fault::ProxiWeight) || self.told[0] != self.told[1]);
        if on_ground {
            self.field = altitude;
        } else if altitude > self.field + CLIMBED {
            self.late = self.told;
        }
        self.wrong = self.stands() != on_ground;
        self.inoperative = [0, 1].map(|i| on_ground && (!self.told[i] || self.late[i]));
    }

    /// Whether brakes, steering, cabin and warnings take the aircraft to stand. For the brakes one switch of a main leg
    /// that tells otherwise is enough against it (PDF page 723). That the others ask alike is an estimate, after the
    /// steps of the QRH for a single switch, PDF page 179; and so is that a failed one tells that the aircraft flies.
    pub fn stands(&self) -> bool {
        self.told == [true; 2] && !self.doubted
    }

    /// The gear lever is locked at DN until both switches of each leg tell that it flies: PDF page 719.
    pub fn locks_lever(&self) -> bool {
        self.told.contains(&true)
    }
}
