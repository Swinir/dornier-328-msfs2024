//! Bleed air: what the engines and the auxiliary power unit give, the valves on the way and the ducts to the packs.
//!
//! Each engine has a low pressure port and, for low power, a high pressure one; their ducts merge into a main duct with
//! a valve that also holds the pressure down. A crossbleed valve joins both main ducts. AOM volume 2, PDF pages 961 to
//! 972; which port feeds when is also in the engine's training manual, page 6.4.
use super::sky::{PSI, ZERO};
use super::valve::Valve;
use super::{Inputs, SIDES};
use crate::faults::{Fault, Faults};
use crate::power::Power;

/// What the two compressors make of the outside pressure at full speed, less 1: both estimates, so that the ratio of
/// the high pressure one is 2.6, as in the engine's training manual, page 2.8.
const RISE: [f64; 2] = [3.42, 10.5];
/// How fast the pressure falls with the speed: estimate, a third of the rise is left at 75 % of the speed.
const FALL: f64 = 4.5;
/// The high pressure valve opens when the low port gives less than the first, and shuts above the second, in psi over
/// the outside: estimates that open it at idle and shut it in climb and cruise.
const WEAK: [f64; 2] = [14.5, 17.0];
/// It shuts when its air is hotter than this, in degrees Celsius: the rule is in the AOM, the number is an estimate.
const HOT_HIGH: f64 = 350.0;
/// The pressures that the high pressure valve and the main valve hold, psi: estimates under the next one.
const HELD: [f64; 2] = [45.0, 35.0];
/// Psi and degrees Celsius at which the switches shut the main valve, and seconds in which the hot one feels it. The
/// numbers are the jet's, training manual 21, page 83; that they hold for the turboprop is an estimate.
const OVERPRESSURE: f64 = 41.0;
const OVERHEAT: f64 = 265.0;
const FEELS: f64 = 5.0;
/// Degrees beside the duct at which a leak is told, and the share of the pressure and the kilograms a second that it
/// costs: estimates.
const LEAK: (f64, f64, f64) = (120.0, 0.35, 0.10);
/// Psi and degrees of the air of the auxiliary power unit. Estimates.
const APU: (f64, f64) = (30.0, 200.0);
const LEAK_BREAKERS: [&str; SIDES] = ["E15", "E17"];

/// Pressure over the outside in psi, and degrees Celsius.
#[derive(Debug, Clone, Copy, Default, PartialEq)]
pub struct Air {
    /// Psi over the outside pressure.
    pub pressure: f64,
    /// Degrees Celsius.
    pub heat: f64,
}

/// What an engine has at its low and its high pressure port. Engine control will know better one day.
pub fn ports(speed: f64, pascal: f64, celsius: f64) -> [Air; 2] {
    let kelvin = celsius + ZERO;
    // in cold air the same speed compresses more: the usual correction to 15 degrees
    let turn = (speed / 100.0).max(0.0) * (288.15 / kelvin).sqrt();
    RISE.map(|rise| {
        let ratio = 1.0 + rise * turn.powf(FALL);
        // compression with 85 % efficiency, estimate
        Air { pressure: (ratio - 1.0) * pascal / PSI, heat: kelvin * ratio.powf(0.336) - ZERO }
    })
}

/// The bleed air system. Arrays are by side, left first.
#[derive(Debug, Clone, Default)]
pub struct Bleed {
    /// The valves behind the high pressure ports.
    pub high: [Valve; SIDES],
    /// The main valves.
    pub main: [Valve; SIDES],
    /// Between both ducts.
    pub cross: Valve,
    /// The main ducts behind their valves.
    pub ducts: [Air; SIDES],
    /// The switches have shut the main valve: too hot, too much pressure. Until the button goes out.
    pub overheat: [bool; SIDES],
    /// See `overheat`.
    pub overpressure: [bool; SIDES],
    /// The loop beside the duct feels hot air.
    pub leak: [bool; SIDES],
    /// The auxiliary power unit's own valve.
    pub apu_valve: Valve,
    /// Its air is in the ducts.
    pub apu: bool,
    /// Kilograms a second taken from it.
    pub apu_taken: f64,
    /// The loop beside its duct feels hot air.
    pub apu_leak: bool,
    /// Its valve is open while an engine's bleed air is selected: QRH, PDF page 60.
    pub apu_open: bool,
    /// Kilograms a second taken from each engine for the cabin. For engine control.
    pub taken: [f64; SIDES],
    felt: [f64; SIDES],
    beside: [f64; SIDES],
    apu_beside: f64,
}

impl Bleed {
    /// One step. `used` is what each pack has taken in the step before.
    pub fn step(&mut self, inputs: &Inputs, power: Power, faults: Faults, used: [f64; SIDES], seconds: f64) {
        let mut own = [0, 1].map(|i| self.side(i, inputs, power, faults, seconds));
        // the auxiliary power unit joins the right duct: QRH, PDF pages 59 and 227
        let selected = inputs.apu_bleed && inputs.apu_ready;
        self.apu_valve.step(selected, selected && power.fed("Y5"), faults.has(Fault::ApuBleedValve), seconds);
        let leaks = faults.has(Fault::ApuBleedLeak);
        let pressure = APU.0 * if leaks { 1.0 - LEAK.1 } else { 1.0 };
        let apu = self.apu_valve.open() && inputs.apu_ready && own[1].pressure < pressure;
        if apu {
            own[1] = Air { pressure, heat: APU.1 };
        }
        self.apu = apu;
        self.apu_open = self.apu_valve.open() && inputs.bleed.contains(&true);
        let fed = power.fed("X3") || power.fed("E16");
        self.cross.step(inputs.cross, inputs.cross, faults.has(Fault::BleedCross) || !fed, seconds);
        let joined = self.cross.open();
        let best = if own[1].pressure > own[0].pressure { own[1] } else { own[0] };
        self.ducts = if joined { [best; SIDES] } else { own };

        // its duct is one with the right one, whose air leaks there too
        let near = if leaks && self.ducts[1].pressure > 1.0 { self.ducts[1].heat } else { inputs.outside };
        self.apu_beside += (near - self.apu_beside) * (seconds / FEELS).min(1.0);
        self.apu_leak = self.apu_beside > LEAK.0 && power.fed("Y6");
        self.apu_taken = match (apu, joined) {
            (false, _) => 0.0,
            (true, false) => used[1],
            // the left engine's air has the higher pressure
            (true, true) if own[0].pressure > pressure => 0.0,
            (true, true) => used[0] + used[1],
        };

        let leaks = [Fault::BleedLeak1, Fault::BleedLeak2].map(|fault| faults.has(fault));
        for i in 0..SIDES {
            let gives = |side: usize| self.main[side].open() && own[side].pressure > 1.0 && !(side == 1 && apu);
            let (mine, other) = (gives(i), gives(1 - i));
            let share = |of: usize| match (mine, joined, other) {
                (true, true, true) => used[of] / 2.0,
                (true, true, false) => used[of],
                (true, false, _) if of == i => used[of],
                _ => 0.0,
            };
            self.taken[i] = share(0) + share(1) + if leaks[i] && mine { LEAK.2 } else { 0.0 };
            let hot = if leaks[i] && self.ducts[i].pressure > 1.0 { self.ducts[i].heat } else { inputs.outside };
            self.beside[i] += (hot - self.beside[i]) * (seconds / FEELS).min(1.0);
            self.leak[i] = self.beside[i] > LEAK.0 && power.fed(LEAK_BREAKERS[i]);
        }
    }

    /// The valves of one engine, and what comes out of them.
    fn side(&mut self, i: usize, inputs: &Inputs, power: Power, faults: Faults, seconds: f64) -> Air {
        let has = |pair: [Fault; SIDES]| faults.has(pair[i]);
        let [low, high] = ports(inputs.speed[i], inputs.pressure, inputs.outside);
        let fed = power.fed(["E1", "X5"][i]);
        if !inputs.bleed[i] {
            (self.overheat[i], self.overpressure[i]) = (false, false);
        }
        let on = inputs.bleed[i] && fed && !self.overheat[i] && !self.overpressure[i];

        let weak = low.pressure < WEAK[usize::from(self.high[i].open())];
        let wanted = on && weak && high.heat < HOT_HIGH && high.pressure > 1.0;
        if has([Fault::BleedHigh1, Fault::BleedHigh2]) {
            self.high[i].place = 1.0;
        }
        self.high[i].step(wanted, wanted, has([Fault::BleedHigh1, Fault::BleedHigh2]), seconds);
        let held = if wanted { high.pressure.min(HELD[0]) } else { high.pressure };
        let source = if self.high[i].open() && held > low.pressure { Air { pressure: held, ..high } } else { low };

        // the air itself drives the valve: without any it stays shut, and that is no failure
        let some = source.pressure > 3.0;
        self.main[i].step(inputs.bleed[i] && some, on && some, has([Fault::BleedMain1, Fault::BleedMain2]), seconds);
        let runs_up = has([Fault::BleedRegulator1, Fault::BleedRegulator2]);
        let most = if runs_up { source.pressure } else { source.pressure.min(HELD[1]) };
        let lost = if has([Fault::BleedLeak1, Fault::BleedLeak2]) { LEAK.1 } else { 0.0 };
        let duct = Air { pressure: most * self.main[i].place * (1.0 - lost), heat: source.heat };

        let heat = if self.main[i].open() { source.heat } else { inputs.outside };
        self.felt[i] += (heat - self.felt[i]) * (seconds / FEELS).min(1.0);
        self.overheat[i] |= self.felt[i] > OVERHEAT;
        self.overpressure[i] |= duct.pressure > OVERPRESSURE;
        duct
    }
}
