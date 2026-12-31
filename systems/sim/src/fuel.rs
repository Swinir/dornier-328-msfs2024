//! The fuel system between the core and the simulator. The simulator keeps the fuel, burns it and starves an engine
//! that no pump feeds (`[FUEL_SYSTEM]` in `flight_model.cfg`); the core decides which pump pushes and which valve is
//! open. So the pumps and valves there are only told what the core has found, and nothing else may switch them.
use do328_core::clock::STEP;
use do328_core::electrics::{Electrics, breakers::Pulled};
use do328_core::faults::Faults;
use do328_core::fuel::{Fuel, Inputs, LOW_INLET, Supply};

mod reads;
mod results;
use crate::vars::{Given, Own, Vars};
use reads::Reads;
use results::results;

/// The numbers of the parts in `flight_model.cfg`, left side first: the electric pumps, the valves behind the jet
/// pumps, the shut-off valves and the crossfeed valve.
const ELECTRIC: [u32; 2] = [3, 4];
const JET: [u32; 2] = [1, 2];
const SHUT_OFF: [u32; 2] = [3, 4];
const CROSSFEED: u32 = 5;

/// Steps to wait for the simulator to do what it was told, before it is told again.
const PATIENCE: u32 = 20;

/// A pump or a valve of the simulator's.
struct Part {
    pump: bool,
    number: u32,
    now: Option<Given>,
    wait: u32,
}

impl Part {
    fn new(vars: &mut impl Vars, pump: bool, number: u32) -> Self {
        let name = if pump { "FUELSYSTEM PUMP SWITCH" } else { "FUELSYSTEM VALVE SWITCH" };
        Part { pump, number, now: vars.given(name, "bool", Some(number)), wait: 0 }
    }

    /// Tells it when it is not as it should be.
    fn order(&mut self, vars: &mut impl Vars, on: bool, steps: u32) {
        let Some(now) = self.now else { return };
        self.wait = self.wait.saturating_sub(steps);
        if self.wait == 0 && on != (vars.given_value(now) > 0.5) {
            if self.pump {
                vars.fuel_pump(self.number, on)
            } else {
                vars.fuel_valve(self.number, on)
            }
            self.wait = PATIENCE;
        }
    }
}

/// The fuel system with its variables.
pub struct Link {
    /// Pounds an hour that the auxiliary power unit burns. The simulator knows nothing of it.
    pub unit: f64,
    /// The shut-off valves that the fire panel holds shut.
    pub cut: [bool; 2],
    /// Pounds of it that are still to be taken out of the simulator's feeder tanks, and the steps until then.
    owed: ([f64; 2], u32),
    fuel: Fuel,
    reads: Reads,
    results: Vec<Own>,
    electric: [Part; 2],
    jet: [Part; 2],
    shut_off: [Part; 2],
    crossfeed: Part,
}

impl Link {
    /// Finds and makes them.
    pub fn new(vars: &mut impl Vars) -> Self {
        let names = results(&Fuel::default(), &Inputs::default());
        Link {
            unit: 0.0,
            cut: [false; 2],
            owed: ([0.0; 2], 0),
            fuel: Fuel::default(),
            reads: Reads::new(vars),
            results: names.iter().map(|(name, _)| vars.own(&format!("DO328_FUEL_{name}"))).collect(),
            electric: ELECTRIC.map(|number| Part::new(vars, true, number)),
            jet: JET.map(|number| Part::new(vars, false, number)),
            shut_off: SHUT_OFF.map(|number| Part::new(vars, false, number)),
            crossfeed: Part::new(vars, false, CROSSFEED),
        }
    }

    /// The simulator has set an engine running: the valves are open at once, here and there.
    pub fn take_over(&mut self) {
        self.fuel.take_over();
        self.jet.iter_mut().chain(&mut self.shut_off).chain([&mut self.crossfeed]).for_each(|part| part.wait = 0);
    }

    /// Which engines still have fuel.
    pub fn feeds(&self) -> [bool; 2] {
        [0, 1].map(|side| self.fuel.feeds(side))
    }

    /// Whether the auxiliary power unit has fuel.
    pub fn delivers_unit(&self) -> bool {
        self.fuel.delivers_unit()
    }

    /// The steps that are due, and what comes of them.
    pub fn steps(&mut self, vars: &mut impl Vars, due: u32, now: &Electrics, pulled: &Pulled, faults: Faults) {
        let (mut inputs, supply) = (self.reads.inputs(vars, due), Supply::of(now, pulled));
        (inputs.unit, inputs.fire) = (self.unit, self.cut);
        let mut moved = false;
        for _ in 0..due {
            self.fuel.step(&inputs, &supply, faults, STEP);
            [0, 1].iter().for_each(|&i| self.owed.0[i] += self.fuel.unit[i] * STEP / 3600.0);
            if self.fuel.refuelling() {
                inputs.tanks = self.fuel.filled(inputs.tanks);
                moved = true;
            }
        }
        if moved {
            self.reads.fill(vars, inputs.tanks);
        }
        self.owed.1 += due;
        if self.owed.1 >= PATIENCE {
            self.reads.draw(vars, std::mem::take(&mut self.owed).0);
        }
        for i in [0, 1] {
            let [jet, electric] = self.fuel.pumps[i].map(|pump| pump.head > LOW_INLET);
            // the simulator's jet pump also stands for the engine's own one: both turn with it
            self.jet[i].order(vars, jet || self.fuel.sucks[i], due);
            self.electric[i].order(vars, electric, due);
            self.shut_off[i].order(vars, self.fuel.shut_off[i].passes(), due);
        }
        self.crossfeed.order(vars, self.fuel.crossfeed.passes(), due);
        for (&own, (_, value)) in self.results.iter().zip(results(&self.fuel, &inputs)) {
            vars.set_own(own, value);
        }
    }
}

#[cfg(test)]
#[path = "fuel/tests.rs"]
mod tests;
