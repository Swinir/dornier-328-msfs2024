//! The auxiliary power unit: a small gas turbine in the tail that turns a generator and gives air. Its own electronic
//! control (ECU) starts it, watches it and shuts it down.
//!
//! The operating manual volume 2 leaves its section 19 empty, so what it does is from the quick reference handbook, PDF
//! pages 54 to 61, called QRH here. What is not in it is marked as an estimate where it stands. Its generator is in
//! `electrics/unit.rs`, its air in `air/bleed.rs`.
use crate::electrics::Bus;
use crate::faults::{Fault, Faults};
use crate::fuel::valve::Valve;
use crate::power::Power;

/// Percent of its speed from which it gives power and air. Estimate.
pub const READY: f64 = 95.0;
/// Percent under which the control is ready for a new start: QRH, PDF page 56.
const RESETS: f64 = 10.0;
/// Percent at which the control shuts it down: QRH, PDF page 57.
const OVERSPEED: f64 = 108.0;
/// Degrees Celsius of the exhaust at which it does so in a start and in running: QRH, PDF page 57.
const TOO_HOT: [f64; 2] = [974.0, 720.0];
/// Degrees from which a start counts as hot: QRH, PDF page 55.
const HOT_START: f64 = 960.0;
/// Feet above which it does not start and does not run: QRH, PDF page 56. That its fire goes out there is an estimate.
const CEILING: [f64; 2] = [20_000.0, 30_000.0];
/// Seconds with MASTER off that it needs after an automatic shutdown or a hot start: QRH, PDF page 56.
const REST: f64 = 120.0;
/// Degrees that a start is hotter when it did not rest or its control was reset too early. The handbook only says high,
/// pages 56 and 58: estimate, in the range in which the crew must stop it.
const LOW_ENERGY: f64 = 210.0;
/// Degrees that the fault of a hot start adds. Estimate.
const TOO_RICH: f64 = 400.0;
/// Seconds after which the control gives a start up. Estimate.
const LONGEST: f64 = 60.0;
/// Percent at which the fire is lit and up to which the starter helps. Estimates.
const LIGHTS: f64 = 10.0;
const STARTED: f64 = 50.0;
/// Percent a second that the starter alone gives, percent where it comes to rest, and percent a second with fire: a
/// start takes about half a minute. Estimates.
const CRANKS: (f64, f64) = (4.0, 22.0);
const SPEEDS_UP: f64 = 3.6;
/// The slowing down without fire, a share of the speed and percent a second: 10 percent after half a minute. Estimates.
const COASTS: (f64, f64) = (0.06, 0.5);
/// Percent that it turns without its governor. Estimate.
const RUNAWAY: f64 = 115.0;
/// Degrees of the exhaust while it speeds up, in running without load, and what all of its power and all of its air add.
/// Estimates that stay under the limits on a hot day.
const EXHAUST: (f64, f64, f64, f64) = (760.0, 420.0, 90.0, 130.0);
/// Pounds of fuel an hour: without load, for all of its power and for all of its air. Estimates.
const BURNS: (f64, f64, f64) = (60.0, 25.0, 60.0);
/// Amperes and kilograms of air a second that count as all: the generator's 400 A, and both packs in the economy mode.
const LOAD: (f64, f64) = (400.0, 0.34);
/// Seconds in which the exhaust follows with fire, and without. Estimates.
const FOLLOWS: (f64, f64) = (2.0, 90.0);
/// Volts that keep the control awake, also while a starter pulls the buses down. Estimate.
const AWAKE: f64 = 10.0;
/// Volts under which the starter does not turn it. Estimate.
const TURNS: f64 = 12.0;
/// Seconds that it runs on what stands in its line. Estimate.
const LINE: f64 = 1.0;

/// What it does.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub enum Phase {
    /// It stands, or turns out without having been started.
    #[default]
    Off,
    /// START was pushed.
    Starting,
    /// It gives what it is asked for.
    Running,
    /// It runs down.
    Stopping,
}

/// Why the control has shut it down.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Trip {
    /// Too fast.
    Speed,
    /// The exhaust too hot.
    Heat,
    /// Too little oil pressure.
    Oil,
    /// The start took too long.
    Slow,
    /// The fire has gone out.
    FlameOut,
    /// The fire button.
    Fire,
}

/// The switches, and what it feels of the rest of the aircraft.
#[derive(Debug, Default, Clone)]
pub struct Inputs {
    /// MASTER is in.
    pub master: bool,
    /// START and STOP are pushed in this step.
    pub start: bool,
    /// See `start`.
    pub stop: bool,
    /// The fire button is out.
    pub fire: bool,
    /// The bottle's button has been pushed.
    pub bottle: bool,
    /// There is pressure in the right side's fuel pipe, which feeds it: the right electric pump stays on AUTO for it,
    /// AOM volume 1, PDF page 178.
    pub fuel: bool,
    /// Feet of pressure altitude.
    pub altitude: f64,
    /// Degrees Celsius outside.
    pub outside: f64,
    /// Kilograms of air a second that are taken from it.
    pub air: f64,
}

/// Its state.
#[derive(Debug, Default, Clone)]
pub struct Apu {
    /// Percent of its speed.
    pub speed: f64,
    /// Degrees Celsius of the exhaust.
    pub heat: f64,
    /// What it does.
    pub phase: Phase,
    /// Why it was shut down, until MASTER goes off.
    pub trip: Option<Trip>,
    /// Its fuel shut-off valve.
    pub valve: Valve,
    /// It has fire in its burner.
    pub lit: bool,
    /// There is a fire where none should be.
    pub burning: bool,
    awake: bool,
    begun: bool,
    /// The control was reset while it still turned, or it has not rested: the next start is a weak one.
    early: bool,
    weak: bool,
    rest: f64,
    time: f64,
    dry: f64,
    bottle: bool,
    spent: bool,
}

impl Apu {
    /// Whether it gives power and air: READY and AVAIL.
    pub fn ready(&self) -> bool {
        self.phase == Phase::Running && self.speed >= READY
    }

    /// Whether the control wants the starter.
    pub fn cranks(&self) -> bool {
        self.phase == Phase::Starting && self.speed < STARTED
    }

    /// APU START/STOP: one of the two is under way, QRH, PDF page 61.
    pub fn moves(&self) -> bool {
        self.phase == Phase::Starting || self.phase == Phase::Stopping && self.speed > RESETS && self.trip.is_none()
    }

    /// APU FAIL. It also comes while the unit runs down after STOP with MASTER in: a placard on the main panel tells the
    /// crew to ignore it then.
    pub fn failed(&self) -> bool {
        self.awake && (self.trip.is_some() || self.phase == Phase::Stopping && self.speed > RESETS)
    }

    /// Pounds of fuel an hour with these amperes from its generator and this air.
    fn burns(&self, amps: f64, air: f64) -> f64 {
        BURNS.0 * (self.speed / 100.0).clamp(0.3, 1.0) + BURNS.1 * amps / LOAD.0 + BURNS.2 * air / LOAD.1
    }

    /// Pounds of fuel that it takes from the right side in an hour.
    pub fn flow(&self, amps: f64, air: f64) -> f64 {
        if self.lit { self.burns(amps.max(0.0), air) } else { 0.0 }
    }

    /// One step, before that of the electrics.
    pub fn step(&mut self, inputs: &Inputs, power: Power, faults: Faults, seconds: f64) {
        if !std::mem::replace(&mut self.begun, true) {
            self.heat = inputs.outside;
        }
        let volts = |bus: Bus, place: &str| if power.pulled.has(place) { 0.0 } else { power.electrics.at(bus) };
        let awake = inputs.master && volts(Bus::Bus2, "Y2") > AWAKE;
        self.reset(inputs, awake, seconds);
        self.shut_down(inputs, faults, seconds);
        if inputs.start && awake && self.trip.is_none() && !inputs.fire && (self.speed < RESETS || self.early) {
            (self.phase, self.time) = (Phase::Starting, 0.0);
            self.weak = std::mem::take(&mut self.early) || self.rest > 0.0;
        }
        let wanted = matches!(self.phase, Phase::Starting | Phase::Running);
        // the fire button closes it past all other power, as those of the engines: estimate
        let powered = power.fed("Y4") || inputs.fire && power.electrics.at(Bus::Hot2) > AWAKE;
        self.valve.turn(wanted, powered, faults.has(Fault::ApuFuelValve), seconds);
        self.burn(inputs, faults, wanted, seconds);
        let turned = power.electrics.unit.generator.starting && power.electrics.at(Bus::Main2) > TURNS;
        self.turn(turned, faults, seconds);
        self.warm(inputs, power.electrics.unit.generator.amps.max(0.0), faults, seconds);
        self.put_out(inputs, power, faults);
    }

    /// What MASTER does to the control.
    fn reset(&mut self, inputs: &Inputs, awake: bool, seconds: f64) {
        if awake && !self.awake {
            self.early = self.speed > RESETS;
        }
        if !inputs.master {
            self.trip = None;
            self.rest = (self.rest - seconds).max(0.0);
        }
        self.awake = awake;
    }

    /// The reasons to stop it.
    fn shut_down(&mut self, inputs: &Inputs, faults: Faults, seconds: f64) {
        self.time += seconds;
        let starts = self.phase == Phase::Starting;
        let turns = starts || self.phase == Phase::Running;
        if starts && self.heat > HOT_START {
            self.rest = REST;
        }
        if turns {
            let reasons = [
                (inputs.fire, Trip::Fire),
                (self.speed > OVERSPEED, Trip::Speed),
                (self.heat > TOO_HOT[usize::from(!starts)], Trip::Heat),
                (faults.has(Fault::ApuOil) && self.speed > STARTED, Trip::Oil),
                (starts && self.time > LONGEST, Trip::Slow),
                (!starts && !self.lit, Trip::FlameOut),
            ];
            let trip = reasons.into_iter().find(|reason| reason.0).map(|reason| reason.1);
            if trip.is_some() && self.awake {
                (self.trip, self.rest) = (trip, REST);
            }
            if trip.is_some() || inputs.stop || !self.awake {
                self.phase = Phase::Stopping;
            }
        }
        if self.phase == Phase::Stopping && self.speed <= 0.0 {
            self.phase = Phase::Off;
        }
    }

    /// The fire in the burner.
    fn burn(&mut self, inputs: &Inputs, faults: Faults, wanted: bool, seconds: f64) {
        self.dry = if inputs.fuel && self.valve.passes() { 0.0 } else { self.dry + seconds };
        let lights = self.speed >= LIGHTS && self.dry == 0.0 && !faults.has(Fault::ApuNoLight);
        let kept = self.lit && self.dry < LINE || lights && self.phase == Phase::Starting;
        let high = inputs.altitude > CEILING[usize::from(self.phase == Phase::Running)];
        self.lit = wanted && kept && !high;
    }

    fn turn(&mut self, turned: bool, faults: Faults, seconds: f64) {
        let runaway = faults.has(Fault::ApuGovernor);
        let goal = if runaway { RUNAWAY } else { 100.0 };
        let change = if self.lit {
            (goal - self.speed).clamp(-SPEEDS_UP, SPEEDS_UP)
        } else if turned {
            CRANKS.0 * (1.0 - self.speed / CRANKS.1)
        } else {
            -self.speed * COASTS.0 - COASTS.1
        };
        self.speed = (self.speed + change * seconds).max(0.0);
        if self.phase == Phase::Starting && self.speed >= READY {
            self.phase = Phase::Running;
        }
    }

    fn warm(&mut self, inputs: &Inputs, amps: f64, faults: Faults, seconds: f64) {
        let (starting, idle, power, air) = EXHAUST;
        let warmer = inputs.outside - 15.0;
        let goal = if !self.lit {
            inputs.outside
        } else if self.phase == Phase::Starting {
            // falls as it comes to its speed
            let late = ((self.speed - STARTED) / (READY - STARTED)).clamp(0.0, 1.0);
            let extra = if faults.has(Fault::ApuHotStart) { TOO_RICH } else { 0.0 };
            let weak = if self.weak { LOW_ENERGY } else { 0.0 };
            starting + (idle - starting) * late + (extra + weak) * (1.0 - late) + warmer
        } else {
            idle + power * (amps / LOAD.0).min(1.2) + air * (inputs.air / LOAD.1).min(1.2) + warmer
        };
        let follows = if self.lit { FOLLOWS.0 } else { FOLLOWS.1 };
        self.heat += (goal - self.heat) * (seconds / follows).min(1.0);
    }

    /// The fire that should not be, and the only bottle against it: QRH, PDF page 54.
    fn put_out(&mut self, inputs: &Inputs, power: Power, faults: Faults) {
        let pushed = !std::mem::replace(&mut self.bottle, inputs.bottle) && inputs.bottle;
        let there = faults.has(Fault::ApuFire);
        self.spent = there && (self.spent || pushed && inputs.fire && power.fed("C20"));
        self.burning = there && !self.spent;
    }
}

#[cfg(test)]
mod tests;
