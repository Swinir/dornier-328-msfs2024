//! Smoke in the lavatory and the baggage compartment, between the core and the simulator.
use do328_core::clock::STEP;
use do328_core::faults::Faults;
use do328_core::power::Power;
use do328_core::smoke::{Inputs, ROOMS, Smoke};

use crate::vars::{Given, Own, Vars};

/// The rooms in the names of variables, in the core's order.
const NAMES: [&str; ROOMS] = ["LAV", "CARGO"];

/// Both rooms with their variables.
pub struct Link {
    now: Smoke,
    /// What the packs give, from the air system of the step before.
    fresh: [Own; 2],
    recirculation_off: Own,
    dump: Option<Given>,
    /// Smoke, fire and dead detector: for the messages, and for `warnings/reads.rs`.
    results: [[Own; 3]; ROOMS],
}

impl Link {
    /// Finds and makes them.
    pub fn new(vars: &mut impl Vars) -> Self {
        let dump = vars.given("PRESSURIZATION DUMP SWITCH", "bool", None);
        let mut own = |name: String| vars.own(&format!("DO328_{name}"));
        Link {
            now: Smoke::default(),
            fresh: ["LH", "RH"].map(|side| own(format!("PACK_{side}_FLOW"))),
            recirculation_off: own("AIR_RECIRC".into()),
            dump,
            results: NAMES.map(|room| {
                [format!("SMOKE_{room}"), format!("FIRE_{room}"), format!("SMOKE_{room}_FAIL")].map(&mut own)
            }),
        }
    }

    /// The steps that are due.
    pub fn steps(&mut self, vars: &mut impl Vars, due: u32, power: Power, faults: Faults) {
        let inputs = Inputs {
            fresh: self.fresh.iter().map(|&own| vars.own_value(own)).sum(),
            mixing: vars.own_value(self.recirculation_off) < 0.5,
            dump: self.dump.is_some_and(|given| vars.given_value(given) > 0.5),
        };
        (0..due).for_each(|_| self.now.step(inputs, power, faults, STEP));
        for (room, own) in self.now.rooms.iter().zip(self.results) {
            for (own, state) in own.into_iter().zip([room.smoke, room.fire, room.blind]) {
                vars.set_own(own, f64::from(u8::from(state)));
            }
        }
    }
}
