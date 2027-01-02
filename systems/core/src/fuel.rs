//! The fuel: in each wing an inner, an outer and a feeder tank, a jet pump and an electric pump in the feeder, a
//! shut-off valve before each engine and a crossfeed valve between the sides.
//!
//! The simulator keeps the fuel itself, and with it weight and balance; here is what moves it. After the operating
//! manual volume 2, chapter 08, PDF pages 369 to 395. What is not in it is marked as an estimate where it stands.
use crate::faults::{Fault, Faults};

pub mod gauge;
pub mod parts;
pub mod pumps;
pub mod refuel;
pub mod signals;
pub mod valve;
mod watch;
use gauge::{Gauge, Reading};
pub use parts::{Crossfeed, Inputs, Supply};
use pumps::Pump;
use refuel::Refuel;
use valve::Valve;

/// psi at a pump's outlet under which it has failed, PDF page 373.
pub const ELECTRIC_LEAST: f64 = 15.22;
/// The same for a jet pump.
pub const JET_LEAST: f64 = 8.5;
/// Seconds that an engine lives on what stands in its lines. Estimate.
const LINES: f64 = 1.0;
/// Pounds an hour that an engine's own pump can still suck out of the tank when no other pump pushes. Estimate: the
/// crew flies on with FUEL PRSS LOW and moves the power lever with care (QRH, PDF page 141), and with all pumps of a
/// side off a flame-out is possible (page 157).
const SUCKS: f64 = 900.0;
/// psi at an engine's inlet under which FUEL PRSS LOW comes, PDF page 375.
pub const LOW_INLET: f64 = 5.0;
/// Percent of NH from which an engine runs, PDF page 87.
const RUNS: f64 = 64.0;
/// Seconds that a pump may take to get its pressure before it counts as failed. Estimate.
const WAIT: f64 = 2.0;
/// Pounds that one pump alone leaves in the feeder, and that stay in a wing without its transfer pumps, PDF page 391.
const LEFT_BEHIND: [f64; 2] = [30.0, 200.0];
/// Pounds a second that a leak loses, and the psi at the engine's inlet at which one in the nacelle loses as much.
/// Estimates: FUEL ASYM comes after some four minutes.
const LEAKS: (f64, f64) = (0.8, 10.0);
/// Which sensors and parts are broken, left side first.
#[derive(Debug, Default, Clone)]
struct Broken {
    gauge: [bool; 2],
    sensor: [bool; 2],
    low: [bool; 2],
    filter: [bool; 2],
    lp_filter: [bool; 2],
    dirty: [bool; 2],
}

/// The state of the fuel system, left side first.
#[derive(Debug, Default, Clone)]
pub struct Fuel {
    /// The electric pumps are switched on, by hand or by AUTO.
    pub runs: [bool; 2],
    /// psi at the electric pumps' outlets.
    pub electrics: [f64; 2],
    /// psi at the jet pumps' outlets.
    pub jets: [f64; 2],
    /// psi in the pipes that the pumps push into, before the shut-off valves.
    pub pipes: [f64; 2],
    /// psi at the engines' inlets.
    pub inlet: [f64; 2],
    /// Seconds that each engine has got no fuel, neither by pressure nor by its own pump.
    pub starved: [f64; 2],
    /// No pump pushes, but the engine sucks what it burns out of its own side's tank.
    pub sucks: [bool; 2],
    /// Pounds an hour drawn from each side's feeder tank.
    pub drawn: [f64; 2],
    /// Pounds a second that each side loses by a leak.
    pub leaks: [f64; 2],
    /// What of it goes to the auxiliary power unit.
    pub unit: [f64; 2],
    /// The shut-off valves.
    pub shut_off: [Valve; 2],
    /// The crossfeed valve.
    pub crossfeed: Valve,
    /// Refuelling.
    pub refuel: Refuel,
    /// The figures on the screens.
    pub gauges: [Gauge; 2],
    /// Degrees Celsius in the tanks.
    pub tank_heat: [f64; 2],
    /// Degrees Celsius of the fuel behind the heaters.
    pub feed_heat: [f64; 2],
    /// Each side's jet and electric pump as they can push now.
    pub pumps: [[Pump; 2]; 2],
    automatic: [bool; 2],
    calm: [f64; 2],
    low: [f64; 2],
    no_electric: [f64; 2],
    no_jet: [f64; 2],
    no_automatic: [f64; 2],
    tested: [f64; 2],
    weak: [bool; 2],
    broken: Broken,
    started: bool,
}

impl Fuel {
    /// Whether this side's engine has the pressure it needs.
    pub fn delivers(&self, side: usize) -> bool {
        self.inlet[side] >= LOW_INLET
    }

    /// Whether the auxiliary power unit has the pressure that it needs.
    pub fn delivers_unit(&self) -> bool {
        self.pipes[1] >= LOW_INLET
    }

    /// Whether this side's engine still has fuel: what stands in its lines lasts a little longer than the pressure.
    pub fn feeds(&self, side: usize) -> bool {
        self.starved[side] < LINES
    }

    /// The simulator has set an engine running, or a flight has begun: the valves then stand as their switches do.
    pub fn take_over(&mut self) {
        (self.started, self.starved) = (false, [0.0; 2]);
    }

    /// One step.
    pub fn step(&mut self, inputs: &Inputs, supply: &Supply, faults: Faults, seconds: f64) {
        let pair = |one, two| [faults.has(one), faults.has(two)];
        let (gauge, dirty) = (pair(Fault::Gauge1, Fault::Gauge2), pair(Fault::FuelDirty1, Fault::FuelDirty2));
        self.broken = Broken {
            // in dirty fuel the sensors measure nothing: QRH, PDF page 152
            gauge: [gauge[0] || dirty[0], gauge[1] || dirty[1]],
            dirty,
            sensor: pair(Fault::Sensor1, Fault::Sensor2),
            low: pair(Fault::LowSensor1, Fault::LowSensor2),
            filter: pair(Fault::FuelFilter1, Fault::FuelFilter2),
            lp_filter: pair(Fault::LpFilter1, Fault::LpFilter2),
        };
        self.turn_valves(inputs, supply, faults, seconds);
        let transfer = pair(Fault::Transfer1, Fault::Transfer2);
        let dead = [pair(Fault::JetPump1, Fault::JetPump2), pair(Fault::ElectricPump1, Fault::ElectricPump2)];
        // a relay or a valve that hangs: QRH, PDF pages 147 and 150
        let stays = [pair(Fault::JetStays1, Fault::JetStays2), pair(Fault::ElectricStays1, Fault::ElectricStays2)];
        let (fed, mut dry) = (inputs.crossfeed.fed(), [false; 2]);
        for i in [0, 1] {
            self.runs[i] = supply.electric[i] && (inputs.electric[i] || self.automatic[i] || stays[1][i]);
            // a spring holds the stream's valve open, and closing takes power: estimate
            let shut = supply.motive[i] && !stays[0][i] && (!inputs.jet[i] || fed == Some(i));
            let mut pumps = [Pump::default(); 2];
            if !shut && !dead[0][i] {
                pumps[0] = Pump::jet(inputs.speed[i]);
            }
            if self.runs[i] && !dead[1][i] {
                pumps[1] = Pump::electric();
            }
            let alone = pumps.iter().filter(|pump| pump.head > LOW_INLET).count() < 2;
            let (feeder, wing) = (inputs.tanks[i][2], inputs.tanks[i].iter().sum::<f64>());
            let empty = feeder <= if alone { LEFT_BEHIND[0] } else { 0.0 } || transfer[i] && wing <= LEFT_BEHIND[1];
            dry[i] = empty;
            self.pumps[i] = if empty { Default::default() } else { pumps };
        }
        self.share_pressure(inputs);
        // only an engine that runs has a pump that is fast enough: no start without the electric one
        self.sucks = [0, 1].map(|i| {
            let can = self.shut_off[i].passes() && !dry[i] && inputs.speed[i] >= RUNS && inputs.flow[i] <= SUCKS;
            can && !self.delivers(i)
        });
        self.starved = [0, 1].map(|i| if self.delivers(i) || self.sucks[i] { 0.0 } else { self.starved[i] + seconds });
        self.watch(inputs, pair(Fault::PumpAuto1, Fault::PumpAuto2), transfer, seconds);
        self.warm(inputs, seconds);
        let pushes = self.electrics.map(|pressure| pressure > ELECTRIC_LEAST);
        self.refuel.step(inputs, supply, pushes, seconds);
        let (wing, nacelle) =
            (pair(Fault::WingLeak1, Fault::WingLeak2), pair(Fault::NacelleLeak1, Fault::NacelleLeak2));
        for i in [0, 1] {
            // behind the shut-off valve only what is pressed there runs out: QRH, PDF pages 156 to 158
            let behind = if nacelle[i] { self.inlet[i] / LEAKS.1 } else { 0.0 };
            self.leaks[i] = LEAKS.0 * (f64::from(u8::from(wing[i])) + behind.min(1.0));
            self.refuel.came[i] -= self.leaks[i] * seconds;
        }
        for i in [0, 1] {
            self.gauges[i].step(&Reading {
                there: inputs.tanks[i].iter().sum(),
                failed: self.broken.gauge[i],
                running: inputs.speed[i] >= RUNS,
                on_ground: inputs.on_ground,
                drawn: self.drawn[i] * seconds / 3600.0,
                counted: inputs.counted[i],
            });
        }
        self.started = true;
    }

    fn turn_valves(&mut self, inputs: &Inputs, supply: &Supply, faults: Faults, seconds: f64) {
        // the way from the left to the right wing leads through the crossfeed valve, PDF page 372
        let across = inputs.panel.master && inputs.on_ground && inputs.panel.transfer == refuel::Transfer::ToRight;
        let cross = inputs.crossfeed.fed().is_some() || across;
        let open = [0, 1].map(|i| inputs.wanted[i] && !inputs.fire[i]);
        if !self.started {
            // the aircraft appears as its levers stand, perhaps in flight
            self.crossfeed.set(cross);
            [0, 1].iter().for_each(|&i| self.shut_off[i].set(open[i]));
            return;
        }
        let stuck = [Fault::ShutOff1, Fault::ShutOff2].map(|fault| faults.has(fault));
        for i in [0, 1] {
            let power = supply.shut_off[i] || inputs.fire[i] && supply.hot[i];
            self.shut_off[i].turn(open[i], power, stuck[i], seconds);
        }
        // with the selector on OFF either breaker lets the valve close: estimate
        let power = inputs.crossfeed.fed().map_or(supply.crossfeed.contains(&true), |side| supply.crossfeed[side]);
        self.crossfeed.turn_watched(cross, power, faults.has(Fault::Crossfeed), seconds);
    }

    /// Finds the pressures at which the pumps give what the engines take.
    fn share_pressure(&mut self, inputs: &Inputs) {
        let takes = [0, 1].map(|i| if self.shut_off[i].passes() { inputs.flow[i].max(0.0) } else { 0.0 });
        // the auxiliary power unit's line begins before the right shut-off valve: estimate
        let takes = [takes[0], takes[1] + inputs.unit];
        let [left, right] = self.pumps;
        let (pipes, gives) = if self.crossfeed.passes() {
            let (pipe, all) = pumps::meet([left[0], left[1], right[0], right[1]], takes[0] + takes[1]);
            ([pipe; 2], [[all[0], all[1]], [all[2], all[3]]])
        } else {
            let (one, two) = (pumps::meet(left, takes[0]), pumps::meet(right, takes[1]));
            ([one.0, two.0], [one.1, two.1])
        };
        self.pipes = pipes;
        for i in [0, 1] {
            self.jets[i] = self.pumps[i][0].outlet(pipes[i]);
            self.electrics[i] = self.pumps[i][1].outlet(pipes[i]);
            self.inlet[i] = if self.shut_off[i].passes() { pipes[i] } else { 0.0 };
            self.drawn[i] = gives[i][0] + gives[i][1];
        }
        let all = if self.crossfeed.passes() { takes[0] + takes[1] } else { takes[1] };
        for i in [0, 1] {
            let part = if self.crossfeed.passes() || i == 1 { self.drawn[i] } else { 0.0 };
            self.unit[i] = if all > 0.0 { inputs.unit * part / all } else { 0.0 };
        }
    }
}

#[cfg(test)]
#[path = "fuel/tests.rs"]
mod tests;
