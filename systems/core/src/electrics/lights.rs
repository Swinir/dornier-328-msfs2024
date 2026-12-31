//! The words that shine in the buttons of the ELECTRIC panel. Operating manual volume 2, section 06-01-00.
use super::{Bus, Electrics, Inputs, breakers};

/// Degrees Celsius of a battery at which the red panel warns. Training manual, chapter 24-32.
const OVERHEAT: f64 = 71.0;

/// Each true when lit, left or first one first.
#[derive(Debug, Default, Clone, PartialEq, Eq)]
#[allow(missing_docs)]
pub struct Lights {
    pub generator_fail: [bool; 2],
    pub generator_off: [bool; 2],
    pub battery_fail: [bool; 2],
    pub battery_off: [bool; 2],
    pub overheat: [bool; 2],
    /// The bar: the non essential bus is connected.
    pub extra_on: [bool; 2],
    pub extra_off: [bool; 2],
    pub external_ready: bool,
    pub external_on: bool,
    /// The level bar.
    pub tie_closed: bool,
    /// The upright bar.
    pub tie_open: bool,
    pub alternator_fail: [bool; 2],
    pub alternator_off: [bool; 2],
    pub external_ac_ready: bool,
    pub external_ac_on: bool,
    pub tie_ac_closed: bool,
    pub tie_ac_open: bool,
    pub inverter_fail: [bool; 2],
    pub inverter_off: [bool; 2],
    /// GEN-APU.
    pub unit_fail: bool,
    pub unit_off: bool,
}

impl Electrics {
    /// What shines with these switches. FAIL and OFF never shine together in one button: estimate.
    pub fn lights(&self, inputs: &Inputs) -> Lights {
        let (relays, ac) = (&self.control, &self.ac);
        let bars = !inputs.pulled.has(breakers::TIE_BARS);
        let generator_fail = [0, 1].map(|i| {
            let gone = !inputs.on_ground && !self.generators[i].online && !relays.external;
            inputs.generator[i] && (self.generators[i].tripped || gone)
        });
        let unit_fail = inputs.unit.generator && self.unit.generator.tripped;
        Lights {
            generator_fail,
            // lit until the line relay closes, so on the ground before the start too
            generator_off: [0, 1].map(|i| !self.generators[i].online && !generator_fail[i]),
            battery_fail: [0, 1].map(|i| inputs.battery[i] && !relays.battery[i] && !relays.external),
            battery_off: inputs.battery.map(|button| !button),
            overheat: [0, 1].map(|i| self.batteries[i].heat > OVERHEAT),
            extra_on: [0, 1].map(|i| {
                let bus = [Bus::Extra1, Bus::Extra2][i];
                relays.extra[i] && self.live(bus) && !inputs.pulled.has(breakers::EXTRA_BARS[i])
            }),
            extra_off: relays.extra.map(|closed| !closed),
            external_ready: relays.available,
            external_on: relays.external,
            tie_closed: relays.tie && bars,
            tie_open: !relays.tie && bars,
            alternator_fail: [0, 1].map(|i| inputs.alternator[i] && !ac.alternators[i] && !ac.external),
            alternator_off: inputs.alternator.map(|button| !button),
            external_ac_ready: inputs.plugged_ac
                && inputs.on_ground
                && !ac.external
                && self.live(Bus::Bus2)
                && !inputs.pulled.has(breakers::EXTERNAL_AC),
            external_ac_on: ac.external,
            tie_ac_closed: ac.tie,
            tie_ac_open: !ac.tie,
            inverter_fail: [0, 1].map(|i| inputs.inverter[i] && !ac.inverters[i]),
            inverter_off: inputs.inverter.map(|button| !button),
            unit_fail,
            // as those of the engines: estimate
            unit_off: !self.unit.generator.online && !unit_fail,
        }
    }
}
