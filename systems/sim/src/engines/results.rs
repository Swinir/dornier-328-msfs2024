//! What the engines tell the screens and the lit words, as variables of ours.
use do328_core::engines::Engines;

use crate::reads::SIDES;

/// Every result with its name, always in the same order. The lit words are `L:DO328_<BUTTON>_<WORD>`.
pub fn results(now: &Engines) -> Vec<(String, f64)> {
    let is = |state: bool| f64::from(u8::from(state));
    let mut all = vec![("FEATHER_AUTO_ARM".into(), is(now.autofeather.armed)), ("ENG_SYNC".into(), is(now.sync.lit))];
    for (engine, side) in now.each.iter().zip(SIDES) {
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
        ]);
    }
    all
}
