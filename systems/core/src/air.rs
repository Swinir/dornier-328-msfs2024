//! The air in the aircraft: bleed air from the engines, the two packs, the temperatures, and the pressure in the cabin.
//!
//! The numbers and the rules are those of the operating manual volume 2, chapters 03 and 18. The training manual of the
//! jet, chapter 21, helps where it agrees with it. What is in neither is marked as an estimate where it stands.
use crate::faults::Faults;
use crate::power::Power;

pub mod bleed;
pub mod cabin;
pub mod control;
pub mod packs;
pub mod rooms;
pub mod sky;
pub mod valve;
use bleed::Bleed;
use cabin::Cabin;
use control::{Backup, Control};
use packs::Packs;
use rooms::Rooms;

/// Left and right.
pub const SIDES: usize = 2;

/// The switches, and what the air feels of the rest of the aircraft. A button is true when it is in.
#[derive(Debug, Default, Clone)]
pub struct Inputs {
    /// Percent of each gas generator's speed. The bleed pressure comes from it until engine control gives its own.
    pub speed: [f64; SIDES],
    /// The BLEED buttons.
    pub bleed: [bool; SIDES],
    /// The PACK buttons.
    pub pack: [bool; SIDES],
    /// The X-BLEED button.
    pub cross: bool,
    /// The bleed air button of the auxiliary power unit.
    pub apu_bleed: bool,
    /// The auxiliary power unit has air to give: [`crate::apu::Apu::ready`].
    pub apu_ready: bool,
    /// FLOW MODE is out: the high flow.
    pub high: bool,
    /// CABIN and COCKPIT are in: the knob moves the mixing valve itself.
    pub by_hand: [bool; SIDES],
    /// The TEMP SEL knobs of cabin and cockpit, 0 cold to 100 warm.
    pub knob: [f64; SIDES],
    /// The fan buttons.
    pub recirculation: bool,
    /// See `recirculation`.
    pub efis_fan: bool,
    /// See `recirculation`.
    pub avionic_fan: bool,
    /// AUTO/MAN is at MAN.
    pub pressure_manual: bool,
    /// The MAN CAB ALT knob: 0 AUTO, just above it DN, 100 UP.
    pub manual_knob: f64,
    /// CAB DUMP.
    pub dump: bool,
    /// Feet of the landing elevation, if one is set.
    pub landing: Option<f64>,
    /// The wheels are on the ground.
    pub on_ground: bool,
    /// The switches at the wheels do not tell that they stand, so the controller believes that the aircraft flies.
    pub air_mode: bool,
    /// A door or an emergency exit is open.
    pub door: bool,
    /// Knots indicated.
    pub airspeed: f64,
    /// Pascal outside.
    pub pressure: f64,
    /// Degrees Celsius of the air that meets the aircraft.
    pub outside: f64,
}

/// The state of the air.
#[derive(Debug, Clone, Default)]
pub struct Air {
    /// Bleed air.
    pub bleed: Bleed,
    /// The packs and the fans.
    pub packs: Packs,
    /// The temperatures.
    pub rooms: Rooms,
    /// The pressure.
    pub cabin: Cabin,
    /// The automatic controller.
    pub control: Control,
    /// The backup sensor.
    pub backup: Backup,
    begun: bool,
}

impl Air {
    /// One step, after the electrics.
    pub fn step(&mut self, inputs: &Inputs, power: Power, faults: Faults, seconds: f64) {
        if !self.begun {
            self.begin(inputs);
        }
        self.bleed.step(inputs, power, faults, self.packs.used(), seconds);
        self.packs.step(inputs, power, faults, &self.bleed, self.cabin.pressure, seconds);
        self.rooms.step(inputs, power, &self.packs, seconds);
        let goal = self.control.automatic(inputs, power, faults, self.cabin.pressure, seconds);
        let brings = self.packs.used().iter().sum();
        self.cabin.step(inputs, power, faults, (goal, brings, self.rooms.heat[rooms::CABIN]), seconds);
        self.backup.step(power, self.cabin.pressure, self.cabin.rate, seconds);
    }

    /// The next step is a first one: the aircraft has been put somewhere else.
    pub fn begin_again(&mut self) {
        self.begun = false;
    }

    /// The first step finds the aircraft parked with the doors just shut, or in flight as if it had come there by
    /// itself.
    fn begin(&mut self, inputs: &Inputs) {
        self.begun = true;
        let runs = inputs.speed.iter().any(|&speed| speed > 50.0);
        self.rooms.begin(if runs { 22.0 } else { inputs.outside });
        self.cabin.pressure = if inputs.on_ground {
            inputs.pressure
        } else {
            let most = inputs.pressure + control::MOST * sky::PSI;
            sky::pressure(control::schedule(sky::altitude(inputs.pressure))).clamp(inputs.pressure, most)
        };
        self.control.held = self.cabin.pressure;
    }
}

#[cfg(test)]
#[path = "air/tests.rs"]
mod tests;
