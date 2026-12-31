//! The landing gear, its emergency lowering and the steering of the nose wheel. AOM volume 2, PDF pages 717 to 728.
use super::supply::Supply;
use super::{Inputs, toward};
use crate::faults::{Fault, Faults};

/// Seconds for the whole way, estimate: the manuals give none. The simulator's own gear has the same in
/// `flight_model.cfg`, so that the two agree while the pressure is good.
const WAY: f64 = 6.0;
/// Pressures between which a leg gets from standing still to its full speed, estimate.
const PRESSURE: [f64; 2] = [300.0, 2000.0];
/// Litres that each leg needs for its whole way: nose, left, right. Estimates.
const LITRES: [f64; 3] = [0.3, 0.65, 0.65];
/// Seconds that a leg falls by its own weight, estimate.
const FALL: f64 = 9.0;
/// How far the main legs fall before the assist cylinders must push them into their locks, estimate.
const HANGING: f64 = 0.95;
/// Litres of the hand pump that open the uplocks, and that push both main legs home from [`HANGING`]; estimates.
const RELEASE: f64 = 0.03;
const ASSIST: f64 = 0.12;
/// Seconds after the nose wheel's touchdown until the steering acts, and until it has its full authority: AOM volume 2,
/// PDF page 717.
const STEER: [f64; 2] = [0.5, 2.0];
/// The least pressure for steering, estimate: under it the sensing valve has long cut it off.
const STEER_PRESSURE: f64 = 1500.0;

/// The legs: nose, left, right.
#[derive(Debug, Clone)]
pub struct Gear {
    /// How far each is out: 0 is locked up and 1 locked down.
    pub at: [f64; 3],
    /// How fast each moves, in ways a second.
    pub rate: [f64; 3],
    /// How much of the steering's authority is there, 0 to 1.
    pub steering: f64,
    /// The steering does not work though it should.
    pub steering_failed: bool,
    /// The steering is on although it should let the wheel turn freely, or could not do so.
    pub bypass_failed: bool,
    /// The control unit has not passed its test.
    pub start_failed: bool,
    /// The hand pump has opened the uplocks since the gear was last up.
    pub freed: bool,
    released: f64,
    ground: f64,
}

impl Default for Gear {
    /// Down.
    fn default() -> Self {
        Gear {
            at: [1.0; 3],
            rate: [0.0; 3],
            steering: 0.0,
            steering_failed: false,
            bypass_failed: false,
            start_failed: false,
            freed: false,
            released: 0.0,
            ground: 0.0,
        }
    }
}

impl Gear {
    /// All three are locked down.
    pub fn down(&self) -> bool {
        self.at.iter().all(|&at| at >= 1.0)
    }

    /// Moves the legs with the pressure of their line, and by hand with the litres from the hand pump. Gives the litres
    /// that it took from the line. The two marks are that the aircraft is told to stand, and that the proximity switch
    /// unit is dead: then the normal way may fail (QRH, PDF page 172), and that it does fail is an estimate.
    pub fn step(
        &mut self,
        (inputs, supply, (stands, dead), faults): (&Inputs, &Supply, (bool, bool), Faults),
        psi: f64,
        hand: f64,
        seconds: f64,
    ) -> f64 {
        let before = self.at;
        if inputs.cover {
            self.fall(hand, seconds);
        } else {
            self.released = 0.0;
            let coil = if inputs.lever_down { supply.extend } else { supply.retract };
            if coil && !dead && !faults.has(Fault::GearValve) {
                let speed = ((psi - PRESSURE[0]) / (PRESSURE[1] - PRESSURE[0])).clamp(0.0, 1.0) / WAY;
                let goal = f64::from(u8::from(inputs.lever_down));
                self.at = self.at.map(|at| toward(at, goal, speed * seconds));
            }
        }
        self.freed = (self.freed || self.released >= RELEASE) && self.at != [0.0; 3];
        self.rate = [0, 1, 2].map(|i| (self.at[i] - before[i]) / seconds);
        self.steer(inputs, supply, (psi, stands), faults, seconds);
        if inputs.cover { 0.0 } else { (0..3).map(|i| LITRES[i] * (self.at[i] - before[i]).abs()).sum() }
    }

    /// The open cover joins the cylinders to the return line. The first strokes open the uplocks, the weight and the
    /// wind do most, and more strokes push the main legs into their locks.
    fn fall(&mut self, hand: f64, seconds: f64) {
        self.released += hand;
        for (i, at) in self.at.iter_mut().enumerate() {
            let locked = *at <= 0.0 && self.released < RELEASE;
            let end = if i == 0 { 1.0 } else { HANGING };
            if !locked && *at < end {
                *at = toward(*at, end, seconds / FALL);
            } else if !locked && *at < 1.0 {
                *at = toward(*at, 1.0, hand / ASSIST * (1.0 - HANGING));
            }
        }
    }

    /// It needs the weight on the wheels: PDF page 728.
    fn steer(&mut self, inputs: &Inputs, supply: &Supply, (psi, stands): (f64, bool), faults: Faults, seconds: f64) {
        self.ground = if stands && self.at[0] >= 1.0 { self.ground + seconds } else { 0.0 };
        // the unit gets its power, and tests itself, when the nose gear is down and locked: PDF page 717
        let awake = supply.steering && inputs.steering && self.at[0] >= 1.0;
        self.start_failed = awake && faults.has(Fault::SteeringStart);
        // a valve that stays shut shows itself with the button out too: PDF page 707
        self.bypass_failed = faults.has(Fault::SteeringBypass);
        let able = supply.steering && !faults.has(Fault::Steering) && psi > STEER_PRESSURE;
        self.steering_failed = inputs.steering && self.at[0] >= 1.0 && !able;
        let wanted = (inputs.steering || self.bypass_failed) && !self.start_failed;
        self.steering = if able && wanted && self.ground > STEER[0] {
            (self.steering + seconds / (STEER[1] - STEER[0])).min(1.0)
        } else {
            0.0
        };
    }
}
