//! The module that the simulator loads. `systems.cfg` names it under `[WASM_SYSTEM.0]` with the name `Do328`, and
//! the simulator calls the three functions `Do328_system_...` at the bottom.
use std::cell::RefCell;
use std::collections::BTreeMap;

use do328_core::clock::{Clock, STEP};
use do328_core::electrics::Electrics;

mod air;
mod lines;
mod reads;
mod supplies;
pub mod vars;
mod writes;
use vars::Vars;

/// One aircraft in the simulator.
struct Running {
    clock: Clock,
    alive: vars::Own,
    steps: f64,
    reads: reads::Reads,
    writes: writes::Writes,
    supplies: supplies::Supplies,
    lines: lines::Lines,
    electrics: Electrics,
    air: air::Link,
}

impl Running {
    fn new(vars: &mut impl Vars) -> Self {
        Running {
            clock: Clock::default(),
            alive: vars.own("DO328_SYSTEMS_STEPS"),
            steps: 0.0,
            reads: reads::Reads::new(vars),
            writes: writes::Writes::new(vars),
            supplies: supplies::Supplies::new(vars),
            lines: lines::Lines::new(vars),
            electrics: Electrics::default(),
            air: air::Link::new(vars),
        }
    }

    /// `DO328_SYSTEMS_STEPS` counts the steps since the start: the sign that the module runs.
    fn update(&mut self, vars: &mut impl Vars, seconds: f64) {
        let due = self.clock.due(seconds);
        if due == 0 {
            return;
        }
        let (inputs, faults) = (self.reads.inputs(vars), self.reads.faults(vars));
        for _ in 0..due {
            self.electrics.step(&inputs, faults, STEP);
        }
        self.air.steps(vars, due, &self.electrics, &inputs.pulled, faults);
        self.writes.send(vars, &self.electrics, &inputs);
        self.supplies.send(vars, &self.electrics, &inputs.pulled);
        self.lines.send(vars, &self.electrics, &inputs.pulled, due);
        self.steps += f64::from(due);
        vars.set_own(self.alive, self.steps);
    }
}

thread_local! {
    /// By the context the simulator gives each aircraft.
    // clippy asks for the `const` that stands there: a false report of its version 0.1.99 on Windows
    #[allow(clippy::missing_const_for_thread_local)]
    static AIRCRAFT: RefCell<BTreeMap<u64, Running>> = const { RefCell::new(BTreeMap::new()) };
}

/// The simulator's start of the system. False means failure.
#[unsafe(no_mangle)]
#[allow(non_snake_case)]
pub extern "C" fn Do328_system_init(context: u64, _install: *const u8) -> bool {
    AIRCRAFT.with_borrow_mut(|all| all.insert(context, Running::new(&mut vars::Sim)));
    true
}

/// Called for each picture, with the seconds since the last.
#[unsafe(no_mangle)]
#[allow(non_snake_case)]
pub extern "C" fn Do328_system_update(context: u64, seconds: f32) -> bool {
    AIRCRAFT.with_borrow_mut(|all| match all.get_mut(&context) {
        Some(running) => {
            running.update(&mut vars::Sim, f64::from(seconds));
            true
        }
        None => false,
    })
}

/// The end of the system.
#[unsafe(no_mangle)]
#[allow(non_snake_case)]
pub extern "C" fn Do328_system_kill(context: u64) -> bool {
    AIRCRAFT.with_borrow_mut(|all| all.remove(&context)).is_some()
}

#[cfg(test)]
mod tests;
