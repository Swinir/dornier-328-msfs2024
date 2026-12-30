//! What the engines tell the screens and the lit words, as variables of ours.
use do328_core::engines::autofeather::Autofeather;
use do328_core::engines::{Engines, Inputs};

use crate::reads::SIDES;

/// Every result with its name, always in the same order. The lit words are `L:DO328_<BUTTON>_<WORD>`.
pub fn results(now: &Engines, inputs: &Inputs) -> Vec<(String, f64)> {
    let is = |state: bool| f64::from(u8::from(state));
    let mut all = vec![("FEATHER_AUTO_ARM".into(), is(now.autofeather.armed)), ("ENG_SYNC".into(), is(now.sync.lit))];
    for ((engine, one), side) in now.each.iter().zip(&inputs.each).zip(SIDES) {
        all.extend([
            (format!("ENG_ITT_{side}"), engine.start.itt),
            (format!("ENG_OIL_PRESS_{side}"), engine.oil.pressure),
            (format!("ENG_OIL_HEAT_{side}"), engine.oil.heat),
            (format!("ENG_OIL_LEVEL_{side}"), engine.oil.level * 100.0),
            (format!("ENG_IGNITING_{side}"), is(engine.start.sparks)),
            (format!("ENG_PROP_PRESS_{side}"), engine.propeller.pressure),
            (format!("ENG_PROP_LOW_{side}"), is(engine.propeller.low)),
            (format!("ENG_PROP_PUMP_{side}"), is(engine.propeller.pumping)),
            (format!("ECU_{side}_FAIL"), is(engine.control.fail)),
            (format!("ENGINE_START_{side}_START"), is(engine.start.cranking)),
            (format!("ENGINE_START_{side}_IG1"), is(engine.start.sparks)),
            (format!("ENGINE_START_{side}_IG2"), is(engine.start.sparks)),
            // for the tablet, which reads our variables only: what the simulator's engine does, and the states between
            (format!("ENG_NH_{side}"), one.nh),
            (format!("ENG_NP_{side}"), one.np),
            // the screens read it too
            (format!("ENG_TORQUE_{side}"), Autofeather::shown(one)),
            (format!("ENG_BLADE_{side}"), one.blade),
            (format!("ENG_BURNS_{side}"), is(engine.start.burning)),
            (format!("ENG_FEATHERED_{side}"), is(engine.propeller.feathered)),
            (format!("ENG_ECU_{side}_WORKS"), is(engine.control.on)),
        ]);
    }
    all
}
