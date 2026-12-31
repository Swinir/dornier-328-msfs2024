//! The bus power control unit (BPCU): which relays are closed. Operating manual volume 2, sections 06-04, 06-05-02 and
//! 06-07; training manual, chapter 24-60.
use super::generator::ENGINE;
use super::{BUSES, Bus, DEAD, Inputs, loads};
use crate::faults::{Fault, Faults};

/// Seconds after which it cuts a bus with a short circuit off: 3 to 4 in the training manual.
const PATIENCE: f64 = 3.5;
/// Volts under which a bus that is fed counts as shorted. A start on the batteries alone stays above. Estimate.
const SHORTED: f64 = 8.0;
/// Volts at which a battery's own relay opens so as not to be overcharged. Estimate.
const OVERCHARGE: f64 = 30.5;
/// Volts by which the other main bus must be better before the essential bus goes over to it. Estimate.
const BETTER: f64 = 1.0;
/// Seconds that a fuse carries twice its amperes. Estimate.
const FUSE_HOLDS: f64 = 20.0;

/// What feeds the essential bus.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub enum Feed {
    /// DC main bus 1.
    #[default]
    Main1,
    /// DC main bus 2.
    Main2,
    /// No main bus: the transformer rectifier unit has it.
    Nothing,
}

/// The relays, true when closed.
#[derive(Debug, Default, Clone)]
pub struct Control {
    /// The batteries on their main buses.
    pub battery: [bool; 2],
    /// Ground power on main bus 1.
    pub external: bool,
    /// Ground power is there and good, but not used.
    pub available: bool,
    /// The main buses joined.
    pub tie: bool,
    /// The non essential buses on their main buses.
    pub extra: [bool; 2],
    /// What the essential bus hangs on.
    pub essential: Feed,
    /// Main buses cut off after a short circuit. Both of its buttons out reset it.
    pub isolated: [bool; 2],
    /// Fuses gone: DC bus 1 and 2, non essential bus 1 and 2, essential bus. Only a mechanic replaces them.
    pub blown: [bool; 5],
    /// The tie was closed onto a short circuit: the generators of the main buses that went down with it are switched
    /// off, each by its own protection, and the tie stays open until its button is out. QRH, PDF page 90.
    pub trips: [bool; 2],
    failed: bool,
    lost: bool,
    sheds: [bool; 2],
    short: [f64; 2],
    onto: f64,
    heat: [f64; 5],
}

impl Control {
    /// Sets the relays from the voltages of the last step. `engines`: these main buses have their engine's generator;
    /// `fed`: they have that or the auxiliary power unit's.
    #[allow(clippy::too_many_arguments)]
    pub(super) fn decide(
        &mut self,
        inputs: &Inputs,
        faults: Faults,
        engines: [bool; 2],
        fed: [bool; 2],
        emergency: bool,
        volts: &[f64; BUSES],
        seconds: f64,
    ) {
        let at = |bus: Bus| volts[bus as usize];
        let main = [at(Bus::Main1), at(Bus::Main2)];
        let feeds = [0, 1].map(|i| self.battery[i] || fed[i] || self.external || self.tie);
        for i in [0, 1] {
            self.short[i] = if feeds[i] && main[i] < SHORTED { self.short[i] + seconds } else { 0.0 };
        }
        // The buses joined fall together. The shorted one goes first in truth too: its own current is the higher.
        let shorts = [Fault::ShortMain1, Fault::ShortMain2].map(|fault| faults.has(fault));
        for i in [0, 1] {
            self.isolated[i] |= self.short[i] >= PATIENCE && (shorts[i] || !shorts[1 - i]);
            self.isolated[i] &= inputs.battery[i] || inputs.generator[i];
        }
        // the crew's tie goes past the cut
        let onto = self.tie && (self.isolated[0] || self.isolated[1]);
        self.onto = if onto && main[0].max(main[1]) < SHORTED { self.onto + seconds } else { 0.0 };
        self.trips = [self.onto >= PATIENCE; 2];
        self.failed = inputs.tie && (self.failed || self.trips[0]);

        // ground power: in the air the control unit gives it no right of way; once lost, the button must be pushed anew
        let there = inputs.plugged && inputs.on_ground;
        self.lost = inputs.external && (self.lost || self.external && !there || self.isolated[0]);
        self.external = inputs.external && there && !self.lost;
        self.available = there && !self.external;

        let cut = [Fault::Battery1, Fault::Battery2].map(|fault| faults.has(fault));
        // its own supply: the packs, or a battery that the emergency switch connects past the control unit
        let awake = at(Bus::Backup) > DEAD || inputs.battery[0] || inputs.battery[1];
        for i in [0, 1] {
            let wanted = inputs.battery[i] && awake && !self.external && !self.isolated[i] && !cut[i];
            self.battery[i] = wanted && (main[i] < OVERCHARGE || self.battery[i] && !fed[i]);
        }

        let any = fed[0] || fed[1];
        let whole = !self.isolated[0] && !self.isolated[1] && !faults.has(Fault::Tie);
        // the auxiliary power unit alone feeds both sides: estimate
        let alone = !engines[0] && !engines[1] && (any || self.battery[0] || self.battery[1]);
        let forced = inputs.tie && !self.failed && !faults.has(Fault::Tie);
        self.tie = forced || whole && (inputs.tie || self.external || alone);
        // Both non essential buses are off from the order to start an engine until it is fast enough for its generator:
        // training manual, page 24-32, and operating manual volume 1, PDF page 234. A start given up ends it too.
        for i in [0, 1] {
            let begun = inputs.start[i] || self.sheds[i] && inputs.speed[i] >= ENGINE.started;
            self.sheds[i] = begun && inputs.speed[i] < ENGINE.joins;
        }
        let whole = !self.sheds[0] && !self.sheds[1];
        self.extra = [0, 1].map(|i| {
            whole
                && inputs.extra[i]
                && !self.isolated[i]
                && (fed[i] || self.external && (i == 0 || self.tie) || self.tie && any)
        });

        self.essential = match self.essential {
            _ if emergency => Feed::Nothing,
            Feed::Main2 if main[1] + BETTER > main[0] && !self.tie => Feed::Main2,
            Feed::Main1 | Feed::Nothing if main[1] > main[0] + BETTER => Feed::Main2,
            _ => Feed::Main1,
        };
    }

    /// Warms the fuses with the amperes through them.
    pub(super) fn fuses(&mut self, amps: [f64; 5], seconds: f64) {
        for (i, amps) in amps.into_iter().enumerate() {
            let load = (amps / loads::FUSE).powi(2) - 1.0;
            self.heat[i] = (self.heat[i] + load * seconds / 3.0 / FUSE_HOLDS).max(0.0);
            self.blown[i] |= self.heat[i] >= 1.0;
        }
    }
}
