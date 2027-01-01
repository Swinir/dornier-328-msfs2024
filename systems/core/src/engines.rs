//! The control of the engines and their propellers: the start, the electronic and the hydro-mechanical fuel control,
//! feathering, autofeather, the propellers' step, and the oil.
//!
//! The simulator keeps the engines themselves: speeds, torque, fuel flow and thrust. This decides what it must be told
//! ([`Orders`]) and works out what it does not know. Most rules are those of the operating manual volume 2, chapters 20
//! and 21, and of the training manual, chapter 73; each file names its pages. What is not in them is marked as an
//! estimate where it stands.
use crate::electrics::Electrics;
use crate::electrics::breakers::Pulled;
use crate::faults::{Fault, Faults};

pub mod autofeather;
pub mod calibration;
pub mod control;
pub mod gauges;
pub mod levers;
pub mod oil;
pub mod parts;
pub mod propeller;
pub mod start;
pub mod sync;
use autofeather::Autofeather;
use control::Control;
use oil::Oil;
pub use parts::{Inputs, One, Supply};
use propeller::{Around, Propeller};
use start::{Start, Trouble};
use sync::Sync;

/// One engine with its propeller.
#[derive(Debug, Default, Clone)]
pub struct Engine {
    /// Starter, ignition, fire.
    pub start: Start,
    /// The fuel control.
    pub control: Control,
    /// The oil.
    pub oil: Oil,
    /// The propeller.
    pub propeller: Propeller,
}

/// What the simulator's engine must do.
#[derive(Debug, Default, Clone, Copy, PartialEq)]
pub struct Orders {
    /// Its starter may turn it.
    pub starter: bool,
    /// Its ignition is on.
    pub ignition: bool,
    /// It gets fuel.
    pub fuel: bool,
    /// Its propeller is feathered.
    pub feather: bool,
    /// Percent NH to go to, when not on its own schedule.
    pub nh: Option<f64>,
    /// Degrees of the blades, when not where its governor wants them.
    pub blade: Option<f64>,
}

/// Both engines.
#[derive(Debug, Default, Clone)]
pub struct Engines {
    /// The left one and the right one.
    pub each: [Engine; 2],
    /// The autofeather.
    pub autofeather: Autofeather,
    /// The synchrophaser.
    pub sync: Sync,
    begun: [bool; 2],
    /// The engine that the COLD/CROSS button was pressed for.
    crossed: Option<usize>,
}

const FLAME_OUT: [Fault; 2] = [Fault::FlameOut1, Fault::FlameOut2];
const HOT: [Fault; 2] = [Fault::HotStart1, Fault::HotStart2];
const HUNG: [Fault; 2] = [Fault::HungStart1, Fault::HungStart2];
const CONTROL: [Fault; 2] = [Fault::EngineControl1, Fault::EngineControl2];
const LEAK: [Fault; 2] = [Fault::OilLoss1, Fault::OilLoss2];
const STUCK: [Fault; 2] = [Fault::Feathering1, Fault::Feathering2];
const LEVER: [Fault; 2] = [Fault::FeatherLever1, Fault::FeatherLever2];
const ALONE: [Fault; 2] = [Fault::SelfFeather1, Fault::SelfFeather2];
const SURGE: [Fault; 2] = [Fault::Surge1, Fault::Surge2];
const DRY: [Fault; 2] = [Fault::PropellerOil1, Fault::PropellerOil2];
const LOOSE: [Fault; 2] = [Fault::Overspeed1, Fault::Overspeed2];
const LOW: [Fault; 2] = [Fault::LowPitch1, Fault::LowPitch2];

impl Engines {
    /// One step. The electrics are those of the step before.
    pub fn step(&mut self, inputs: &Inputs, electrics: &Electrics, pulled: &Pulled, faults: Faults, seconds: f64) {
        let supply = Supply::of(electrics, pulled);
        self.begin(inputs);
        self.autofeather.step(inputs, supply.torque, seconds);
        for i in 0..2 {
            let (one, other) = (&inputs.each[i], self.each[1 - i].propeller.solenoid);
            let engine = &mut self.each[i];
            let trouble = Trouble {
                flame_out: faults.has(FLAME_OUT[i]),
                hot: faults.has(HOT[i]),
                hung: faults.has(HUNG[i]),
                feathers: self.autofeather.chosen == Some(i),
            };
            let power = [supply.start[i], supply.ignition[i], supply.turning[i]];
            engine.start.step(one, power, trouble, inputs.outside, seconds);
            engine.oil.step(one.nh, faults.has(LEAK[i]), inputs.outside, seconds);
            let around = Around {
                automatic: self.autofeather.chosen == Some(i),
                barred: other,
                powered: supply.feather[i],
                tests: supply.governor_test[i],
                stuck: faults.has(STUCK[i]),
                lever_dead: faults.has(LEVER[i]),
                by_itself: faults.has(ALONE[i]),
                dry: faults.has(DRY[i]),
                loose: faults.has(LOOSE[i]),
                unstopped: faults.has(LOW[i]),
                oil: engine.oil.pressure,
                on_ground: inputs.on_ground,
            };
            engine.propeller.step(one, around, seconds);
            // it hangs only until it has once got to idle
            let hung = (trouble.hung && one.nh < start::HANGS + 5.0).then_some(start::HANGS);
            let cancelled = engine.propeller.cancels(one);
            let broken = faults.has(CONTROL[i]);
            engine.control.step(one, engine.start.burning, supply.control[i], broken, cancelled, hung, seconds);
            engine.control.surge(one, faults.has(SURGE[i]) && engine.start.burning, seconds);
        }
        let feathered = self.each.iter().any(|engine| engine.propeller.feathered);
        self.sync.step(inputs, supply.sync, feathered, seconds);
        // it goes for one engine; before the other one it has to be put out and in again: AOM volume 1, PDF page 233
        let first = self.each.iter().position(|engine| engine.start.cranking);
        self.crossed = if inputs.cold_cross { self.crossed.or(first) } else { None };
    }

    /// The simulator has set this engine running, or a flight has begun: the next step takes it as it then is.
    pub fn take_over(&mut self, side: usize) {
        self.begun[side] = false;
    }

    /// Takes over the engines as they are, so that a flight may begin anywhere.
    fn begin(&mut self, inputs: &Inputs) {
        for (i, (engine, one)) in self.each.iter_mut().zip(&inputs.each).enumerate() {
            if std::mem::replace(&mut self.begun[i], true) {
                continue;
            }
            engine.oil = Oil::at(one.burns, one.nh, inputs.outside);
            if one.burns {
                engine.start = Start::running(one.itt);
                engine.propeller = Propeller::running(one.feathered);
            } else {
                engine.start.itt = inputs.outside;
            }
        }
    }

    /// What the simulator's engines must do.
    pub fn orders(&self) -> [Orders; 2] {
        self.each.each_ref().map(|engine| Orders {
            starter: engine.start.cranking,
            ignition: engine.start.sparks,
            fuel: engine.start.burning,
            feather: engine.propeller.feathered,
            nh: engine.control.nh,
            blade: engine.propeller.blade,
        })
    }

    /// COLD/CROSS START while an engine starts: the control of the buses then joins the main buses and leaves both
    /// non-essential ones without power (training manual, chapter 24, pages 27 and 28).
    pub fn crossing(&self) -> bool {
        self.crossed.is_some_and(|side| self.each[side].start.cranking)
    }
}

#[cfg(test)]
#[path = "engines/tests.rs"]
mod tests;
