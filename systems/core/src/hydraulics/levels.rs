//! The three reservoirs and the proximity switches that watch them. AOM volume 2, PDF pages 400, 401, 409 and 416.
use super::supply::Supply;
use crate::faults::{Fault, Faults};

/// Litres of the main, the standby and the auxiliary reservoir when full, estimates. The standby one stands in the main.
pub const FULL: [f64; 3] = [6.0, 1.2, 1.0];
/// Litres at which the switches of the main and of the auxiliary one tell a low level, estimates. The standby reservoir
/// is filled from the main one down to the same level.
const LOW: [f64; 2] = [2.5, 0.5];
/// Seconds that a switch must tell it, so that oil that sloshes does not count; estimate.
const SURE: f64 = 2.0;

/// Oil without pressure.
#[derive(Debug, Clone)]
pub struct Levels {
    /// Litres in the main reservoir.
    pub main: f64,
    /// In the standby one.
    pub standby: f64,
    /// In the auxiliary one.
    pub aux: f64,
    /// Which proximity switches have failed or have no power: A, B, C.
    pub failed: [bool; 3],
    low: [f64; 2],
}

impl Default for Levels {
    fn default() -> Self {
        Levels { main: FULL[0], standby: FULL[1], aux: FULL[2], failed: [false; 3], low: [0.0; 2] }
    }
}

impl Levels {
    /// Reads the switches and lets the oil find its way: the auxiliary reservoir runs over into the main one, that one
    /// fills the standby one, and the standby one, which stands in it, runs over into it again.
    pub fn step(&mut self, supply: &Supply, faults: Faults, seconds: f64) {
        let broken = [Fault::ProxiA, Fault::ProxiB, Fault::ProxiC];
        self.failed = [0, 1, 2].map(|i| !supply.proxi[i] || faults.has(broken[i]));
        if faults.has(Fault::AuxLeak) {
            self.aux = (self.aux - 0.01 * seconds).max(0.0); // litres a second, estimate
        }
        let over = (self.aux - FULL[2]).max(0.0);
        self.aux -= over;
        self.main = (self.main + over).min(FULL[0]);
        let spilt = (self.standby - FULL[1]).max(0.0);
        self.standby -= spilt;
        self.main += spilt;
        let filled = (FULL[1] - self.standby).clamp(0.0, (self.main - LOW[0]).max(0.0));
        self.standby += filled;
        self.main -= filled;
        for (time, there) in self.low.iter_mut().zip([self.main < LOW[0] + 0.01, self.aux < LOW[1]]) {
            *time = if there { *time + seconds } else { 0.0 };
        }
    }

    /// Switch A or B tells that the main reservoir is low.
    pub fn critical(&self) -> bool {
        self.low[0] > SURE && !(self.failed[0] && self.failed[1])
    }

    /// The low level as the messages have it: from switch A for the main and from C for the auxiliary reservoir.
    pub fn low(&self) -> [bool; 2] {
        [self.low[0] > SURE && !self.failed[0], self.low[1] > SURE && !self.failed[2]]
    }
}
