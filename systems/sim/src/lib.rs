//! The module that the simulator loads. `systems.cfg` names it under `[WASM_SYSTEM.0]` with the name `Do328`, and
//! the simulator calls the three functions `Do328_system_...` at the bottom.
use std::cell::RefCell;
use std::collections::BTreeMap;

use do328_core::clock::Clock;

pub mod vars;
use vars::Vars;

/// One aircraft in the simulator.
struct Running {
    clock: Clock,
    alive: vars::Own,
    steps: f64,
}

impl Running {
    fn new(vars: &mut impl Vars) -> Self {
        Running { clock: Clock::default(), alive: vars.own("DO328_SYSTEMS_STEPS"), steps: 0.0 }
    }

    /// `DO328_SYSTEMS_STEPS` counts the steps since the start: the sign that the module runs.
    fn update(&mut self, vars: &mut impl Vars, seconds: f64) {
        self.steps += f64::from(self.clock.due(seconds));
        vars.set_own(self.alive, self.steps);
    }
}

thread_local! {
    /// By the context the simulator gives each aircraft.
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
mod tests {
    use super::*;

    #[test]
    fn it_counts_its_steps() {
        let mut sim = vars::Fake::default();
        let mut running = Running::new(&mut sim);
        for _ in 0..60 {
            running.update(&mut sim, 1.0 / 60.0);
        }
        assert_eq!(sim.own["DO328_SYSTEMS_STEPS"], 20.0);
    }
}
