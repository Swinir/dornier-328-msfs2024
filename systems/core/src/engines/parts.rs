//! What the engines are given: the levers and switches, what the simulator's engine does, what other systems give.
use super::start::Selector;
use crate::electrics::breakers::Pulled;
use crate::electrics::{Bus, Electrics};

/// What one engine is told, and what it does.
#[derive(Debug, Default, Clone, Copy)]
pub struct One {
    /// The start button's order: it stays until the start is over or the button is pressed again.
    pub start: bool,
    /// The selector beside the start button.
    pub selector: Selector,
    /// The ECU button is in: MAN.
    pub manual: bool,
    /// The ENRICH SOLENOID switch is held to this side.
    pub enrich: bool,
    /// Position of the engine trim switch, 0 to 7.
    pub trim: f64,
    /// Percent of the power lever: 0 at idle, 100 at the most, less than 0 in reverse.
    pub power: f64,
    /// Percent of the condition lever's way: see [`super::levers`].
    pub condition: f64,
    /// The MAN FEATHER button is in.
    pub feather: bool,
    /// The autofeather TEST button is held.
    pub feather_test: bool,
    /// The PROP OVSPD switch is held to this side.
    pub governor_test: bool,
    /// The NH OVSP TEST switch is held to this side.
    pub speed_test: bool,
    /// The AUX PUMP test switch is held to this side.
    pub pump_test: bool,
    /// The FI TEST switch says that the power lever is above flight idle.
    pub idle_test: bool,
    /// The fire button is pressed.
    pub fire: bool,
    /// Fuel stands at the engine's own pump. From the fuel system.
    pub feed: bool,
    /// Air taken from the compressor, 0 to 1 of the most. From the air system.
    pub bleed: f64,
    /// Percent of the gas generator's speed (NH). From the simulator, as all below.
    pub nh: f64,
    /// Percent of the propeller's speed.
    pub np: f64,
    /// Percent of the torque.
    pub torque: f64,
    /// Degrees Celsius between the turbines, as the simulator has it.
    pub itt: f64,
    /// Degrees of the propeller blades.
    pub blade: f64,
    /// The simulator has it feathered.
    pub feathered: bool,
    /// The simulator burns fuel in it.
    pub burns: bool,
}

/// What the engines are told.
#[derive(Debug, Default, Clone, Copy)]
pub struct Inputs {
    /// The left one and the right one.
    pub each: [One; 2],
    /// The COLD/CROSS START button is in.
    pub cold_cross: bool,
    /// The AUTO FEATHER button is in.
    pub autofeather: bool,
    /// The aircraft stands on its wheels.
    pub on_ground: bool,
    /// Degrees Celsius of the air.
    pub outside: f64,
}

/// Volts that are enough for the start control and the igniters, which must work while the starter pulls the bus down
/// (P&WC training manual, page 134: the igniters work from 9 V).
const START_VOLTS: f64 = 9.0;

/// What has electric power. Breakers and buses: AOM volume 2, PDF pages 293 and 294.
#[derive(Debug, Default, Clone, Copy)]
pub struct Supply {
    /// The electronic control, which has two feeds.
    pub control: [bool; 2],
    /// The igniters.
    pub ignition: [bool; 2],
    /// The start control.
    pub start: [bool; 2],
    /// The starter/generator turns its engine.
    pub turning: [bool; 2],
    /// The feather solenoid and the feathering pump. That the pump has the same breaker is an estimate.
    pub feather: [bool; 2],
    /// The test of the overspeed governor.
    pub governor_test: [bool; 2],
    /// The torque signal, which has two feeds. The right one's first is behind the seats, on a bus that the list of
    /// breakers does not tell for us: bus 2 is an estimate.
    pub torque: [bool; 2],
    /// The synchrophaser.
    pub sync: bool,
}

impl Supply {
    /// What the buses and breakers give now.
    pub fn of(electrics: &Electrics, pulled: &Pulled) -> Self {
        use Bus::{Bus1, Bus2, Essential, Extra1, Extra2};
        let on = |bus, breaker: &str| electrics.live(bus) && !pulled.has(breaker);
        let aft = |left: &str, right: &str| [on(Essential, left), on(Essential, right)];
        let start = |breaker: &str| electrics.at(Essential) >= START_VOLTS && !pulled.has(breaker);
        Supply {
            control: [on(Extra1, "I1") || on(Essential, "D15"), on(Extra2, "R4") || on(Essential, "D21")],
            ignition: [start("D16"), start("D20")],
            start: [start("D17"), start("D19")],
            turning: [0, 1].map(|i| electrics.generators[i].starting),
            feather: aft("D14", "D22"),
            governor_test: [on(Extra1, "I2"), on(Extra2, "R5")],
            torque: [on(Bus1, "D6") || on(Essential, "D12"), electrics.live(Bus2) || on(Essential, "D24")],
            sync: on(Essential, "D18"),
        }
    }
}

/// The value at a place on a line through points, whose ends go on level.
pub fn along(points: &[(f64, f64)], at: f64) -> f64 {
    let (Some(first), Some(last)) = (points.first(), points.last()) else { return 0.0 };
    if at <= first.0 {
        return first.1;
    }
    let part = points.windows(2).find(|pair| at < pair[1].0);
    part.map_or(last.1, |pair| pair[0].1 + (pair[1].1 - pair[0].1) * (at - pair[0].0) / (pair[1].0 - pair[0].0))
}

/// How far a value goes towards another in a step, for one that takes `constant` seconds for two thirds of the way.
pub fn towards(now: f64, goal: f64, constant: f64, seconds: f64) -> f64 {
    now + (goal - now) * (seconds / constant).min(1.0)
}
