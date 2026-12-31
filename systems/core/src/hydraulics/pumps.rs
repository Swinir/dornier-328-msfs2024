//! The main pump and the standby pump. AOM volume 2, PDF pages 399, 409 and 411.
use super::supply::Supply;
use super::{Inputs, Standby};
use crate::faults::{Fault, Faults};

/// The pressures at which AUTO starts and stops the standby pump. AOM volume 2, PDF page 411.
pub const AUTO: [f64; 2] = [1958.0, 2886.0];
/// Where a pump stops giving, and how far under it that begins, psi: estimates around the 3,010 psi of PDF page 404.
const NOMINAL: (f64, f64) = (3010.0, 150.0);
/// Where it stops when its regulator is broken, estimate: above the 3,191 psi of HYD MAIN PRSS HIGH.
const RUNAWAY: f64 = 3600.0;
/// Where the standby pump stops at MAN: above the 3,191 psi of HYD MAIN PRSS HIGH, which QRH, PDF pages 164 and 165,
/// tells the crew to expect then. How far above is an estimate, under the relief valve.
const MANUAL: f64 = 3300.0;
/// Litres a second of the main and of the standby pump. Estimates: the main one moves the gear without the pressure
/// falling much, the standby one cannot (AOM volume 2, PDF page 413).
const MOST: [f64; 2] = [0.35, 0.06];
/// Amperes at 28 V of the standby pump's motor: turning, and more while it gives all it can. Estimates: 0.06 l/s at
/// 3,010 psi are 1.2 kW, and motor and pump make about 60 % of it. No manual gives its current.
const MOTOR: [f64; 2] = [8.0, 66.0];
/// Seconds to come up to speed, estimate.
const START: f64 = 1.0;

/// Why the standby pump runs.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub enum Reason {
    /// It stands.
    #[default]
    Off,
    /// At AUTO, because the pressure was low.
    Demand,
    /// At MAN, or with the priority valve at ROLL.
    Manual,
    /// Because the priority valve was moved for a low level.
    Level,
}

/// Both pumps.
#[derive(Debug, Default, Clone)]
pub struct Pumps {
    /// The main pump is switched on and has power.
    pub main: bool,
    /// The order to the standby pump.
    pub standby: Reason,
    speed: [f64; 2],
    runaway: bool,
}

impl Pumps {
    /// Decides which run. `roll` is the order to the priority valve, `psi` the pressure at the pumps.
    pub fn step(&mut self, inputs: &Inputs, supply: &Supply, roll: bool, psi: f64, faults: Faults, seconds: f64) {
        self.main = inputs.main && supply.main;
        let again = self.standby == Reason::Demand && psi < AUTO[1];
        self.standby = match inputs.standby {
            _ if roll && inputs.valve == super::Priority::Roll => Reason::Manual,
            _ if roll => Reason::Level,
            Standby::Auto if supply.auto && (again || psi < AUTO[0]) => Reason::Demand,
            Standby::Manual if supply.manual => Reason::Manual,
            _ => Reason::Off,
        };
        self.runaway = faults.has(Fault::HydRegulator);
        let turns = [
            self.main && !faults.has(Fault::HydMainPump),
            self.standby != Reason::Off && !faults.has(Fault::HydStandbyPump),
        ];
        for (speed, turns) in self.speed.iter_mut().zip(turns) {
            *speed = (*speed + if turns { seconds } else { -seconds } / START).clamp(0.0, 1.0);
        }
    }

    /// Litres a second that each gives against a pressure.
    pub fn give(&self, psi: f64) -> [f64; 2] {
        let manual = self.standby == Reason::Manual;
        let stops = [if self.runaway { RUNAWAY } else { NOMINAL.0 }, if manual { MANUAL } else { NOMINAL.0 }];
        [0, 1].map(|i| MOST[i] * self.speed[i] * ((stops[i] - psi) / NOMINAL.1).clamp(0.0, 1.0))
    }

    /// Amperes that the standby pump's motor takes against a pressure.
    pub fn draws(&self, psi: f64) -> f64 {
        self.speed[1] * MOTOR[0] + self.give(psi)[1] / MOST[1] * MOTOR[1]
    }

    /// Whether one is ordered to run.
    pub fn ordered(&self) -> bool {
        self.main || self.standby != Reason::Off
    }

    /// Whether the main pump turns.
    pub fn turning(&self) -> bool {
        self.speed[0] > 0.0
    }
}
