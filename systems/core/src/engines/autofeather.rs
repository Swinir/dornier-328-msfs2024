//! The autofeather: at take-off it turns the blades of an engine that has lost its power into the wind.
//!
//! Sources: training manual, chapter 73, pages 16 and 17, whose torques and delay are `engine.autofeather_*` in
//! `data/do328-110.json`; AOM volume 2, PDF pages 994, 995 and 1013.
use super::levers;
use super::parts::{Inputs, One};

/// Percent torque above which both must be, and below which one has failed.
const STRONG: f64 = 50.4;
const WEAK: f64 = 19.4;
/// What a held TEST button stands for: more than 50 is asked for in AOM volume 1, PDF page 156; the figure is an
/// estimate.
const TESTED: f64 = 100.0;
/// Seconds that it must last.
const DELAY: f64 = 0.5;

/// Its state.
#[derive(Debug, Default, Clone)]
pub struct Autofeather {
    /// ARM is lit.
    pub armed: bool,
    /// The one that it has feathered. It never takes both.
    pub chosen: Option<usize>,
    lasts: f64,
    test: bool,
    tried: bool,
}

impl Autofeather {
    /// The torque that the screens show: a held TEST button stands for the engine's.
    pub fn shown(one: &One) -> f64 {
        if one.feather_test { TESTED } else { one.torque }
    }

    /// One step. `torque`: whether each torque signal has power.
    pub fn step(&mut self, inputs: &Inputs, torque: [bool; 2], seconds: f64) {
        let held = inputs.each.map(|one| one.feather_test);
        // both TEST buttons begin a test, which ends when both are out: it stands for the power levers' switches too
        self.test = held[0] && held[1] || self.test && (held[0] || held[1]);
        // out of the button ends all; what a test has feathered comes back with its end (estimate)
        if !inputs.autofeather || self.tried && !self.test {
            *self = Autofeather::default();
            return;
        }
        if self.chosen.is_some() {
            return;
        }
        let signal = [0, 1].map(|i| match (torque[i], held[i]) {
            (false, _) => 0.0,
            (true, true) => TESTED,
            (true, false) => inputs.each[i].torque,
        });
        let range = self.test || inputs.each.iter().all(|one| levers::take_off(one.power));
        let strong = signal.map(|torque| torque > STRONG);
        // a signal without power is no failed engine
        let ready = inputs.autofeather && torque[0] && torque[1] && range && (strong[0] || strong[1]);
        self.armed = ready && (self.armed || strong[0] && strong[1]);
        let failed = (0..2).find(|&i| self.armed && signal[i] < WEAK && strong[1 - i]);
        self.lasts = if failed.is_some() { self.lasts + seconds } else { 0.0 };
        if self.lasts >= DELAY {
            (self.chosen, self.armed, self.tried) = (failed, false, self.test);
        }
    }
}
