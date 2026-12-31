//! What the screens are told, with the times and pressures of the message tables: AOM volume 2, PDF pages 400 to 402 and
//! 707. Which of them wait during take-off or landing, the engine display decides.
use super::{Hydraulics, Inputs, pumps::Reason};
use crate::faults::{Fault, Faults};

/// Pressure under which the system and the normal brakes count as low, and above which it is high.
const LIMITS: [f64; 2] = [1740.0, 3191.0];
/// Under this the emergency and parking brake's accumulator counts as low. Estimate: one use of a full one shows it, and
/// five uses are left then (PDF page 723).
const PARK: f64 = 2400.0;

/// How long something has been so, in seconds.
#[derive(Debug, Default, Clone)]
struct Times {
    main: f64,
    helped: f64,
    high: f64,
    low: f64,
    standby: f64,
    brakes: f64,
}

/// The conditions of the messages.
#[derive(Debug, Default, Clone)]
#[allow(missing_docs)]
pub struct Notes {
    pub accumulator_low: bool,
    pub cover_open: bool,
    /// Proximity switch A, of the main reservoir, or C, of the auxiliary one, has failed.
    pub quantity_failed: [bool; 2],
    pub quantity_low: [bool; 2],
    pub pump_failed: bool,
    pub pump_off: bool,
    pub pressure_high: bool,
    pub pressure_low: bool,
    pub standby_failed: bool,
    pub standby_off: bool,
    pub brakes_low: bool,
    /// The proximity switches of the levels, the locks, the weight on the wheels and the steering's bypass have failed.
    pub proximity: [bool; 4],
    /// How many of them all.
    pub switches: usize,
    /// The unit that listens to them is dead: it says so, and nothing else of what it should tell. QRH, PDF page 172.
    pub unit: bool,
    pub uplock: bool,
    times: Times,
}

impl Notes {
    /// Looks at the state. `standby` is whether the standby pump has power for what its selector says.
    pub(super) fn step(&mut self, now: &Hydraulics, inputs: &Inputs, standby: bool, faults: Faults, seconds: f64) {
        let psi = now.line.psi();
        let t = &mut self.times;
        let since = |time: &mut f64, there: bool, most: f64| {
            *time = if there { *time + seconds } else { 0.0 };
            *time > most
        };
        let low = psi < LIMITS[0];
        // a dead sensor makes both pumps look failed, but the handbook does not name PRSS LOW with it: QRH, PDF page 182
        let idle = low || faults.has(Fault::HydSensor);
        self.pump_failed = since(&mut t.main, now.pumps.main && idle, 15.0)
            | since(&mut t.helped, now.pumps.main && now.pumps.standby == Reason::Demand, 20.0);
        self.pressure_high = since(&mut t.high, psi > LIMITS[1], 10.0);
        self.pressure_low = since(&mut t.low, now.pumps.ordered() && low, 10.0);
        // the manual names no time for the standby system: estimate
        self.standby_failed = since(&mut t.standby, now.pumps.standby != Reason::Off && idle, 15.0);
        self.brakes_low = since(&mut t.brakes, now.brakes.normal.psi() < LIMITS[0], 2.0);
        self.pump_off = !now.pumps.main;
        self.standby_off = now.pumps.standby == Reason::Off && !standby;
        self.accumulator_low = now.brakes.park.psi() < PARK;
        self.cover_open = inputs.cover;
        self.quantity_failed = [now.levels.failed[0], now.levels.failed[2]];
        self.quantity_low = now.levels.low();
        let gear = [faults.has(Fault::ProxiLock), now.weight.doubted, faults.has(Fault::ProxiBypass)];
        self.proximity = [now.levels.failed.contains(&true), gear[0], gear[1], gear[2]];
        self.switches = now.levels.failed.iter().chain(&gear).filter(|&&failed| failed).count();
        // the hand pump may free it: QRH, PDF page 211
        self.uplock = faults.has(Fault::GearUplock) && now.gear.down() && !now.gear.freed;
        self.unit = now.weight.dead;
        if self.unit {
            (self.quantity_failed, self.quantity_low, self.uplock) = ([false; 2], [false; 2], false);
            (self.proximity, self.switches) = ([false; 4], 0);
        }
    }
}
