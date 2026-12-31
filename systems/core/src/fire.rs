//! Fire in the engines, and the panel that finds and fights it, for the auxiliary power unit too. Operating manual
//! volume 2, PDF pages 309 to 317, and the quick reference handbook, pages 20, 21 and 54.
//!
//! A fire goes on until an extinguisher ends it. Most end with the first bottle, some need the second and a few go on:
//! no manual tells how many.
use crate::faults::{Fault, Faults};
use crate::power::Power;

/// Seconds until the loop is hot enough for the alarm, and until it has cooled down after a fire. Estimates: the drill
/// looks at the word 30 seconds after the first bottle.
const WARMS: f64 = 1.5;
const COOLS: f64 = 12.0;
/// The share of the fires that end with the first bottle, and with the second. Estimates.
const ENDS: [f64; 2] = [0.75, 0.95];

/// Left engine, right engine, auxiliary power unit.
pub const PLACES: usize = 3;
/// Two bottles for the left engine, two for the right one and one for the unit.
pub const BOTTLES: usize = 5;
/// The breakers of the loops and of the bottles, by place: PDF page 292.
const LOOPS: [&str; PLACES] = ["C17", "C21", "C19"];
const SQUIBS: [&str; PLACES] = ["C18", "C22", "C20"];

const FIRES: [Fault; 2] = [Fault::EngineFire1, Fault::EngineFire2];
const SHORTS: [Fault; PLACES] = [Fault::LoopShort1, Fault::LoopShort2, Fault::LoopShortApu];
const BREAKS: [Fault; PLACES] = [Fault::LoopOpen1, Fault::LoopOpen2, Fault::LoopOpenApu];
const LEAKS: [Fault; BOTTLES] =
    [Fault::Bottle1Left, Fault::Bottle2Left, Fault::Bottle1Right, Fault::Bottle2Right, Fault::BottleApu];

/// The place that a bottle is for.
fn place(bottle: usize) -> usize {
    bottle / 2
}

/// A TEST switch.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub enum Test {
    /// OFF.
    #[default]
    Off,
    /// FIRE SQUIB: the alarm, and the cartridges.
    Fire,
    /// FAIL AGN: the short circuit's lamp, and what is in the bottles.
    Fail,
}

/// The panel, and what is told by others.
#[derive(Debug, Default, Clone, Copy)]
pub struct Inputs {
    /// The fire buttons are out.
    pub button: [bool; PLACES],
    /// The bottles' buttons are pushed in this step.
    pub push: [bool; BOTTLES],
    /// The TEST switches.
    pub test: [Test; PLACES],
    /// The simulator has set an engine on fire.
    pub given: [bool; 2],
    /// There is a fire at the auxiliary power unit.
    pub unit: bool,
    /// Fuel still comes to the engine.
    pub fuel: [bool; 2],
    /// The condition lever stands at FUEL OFF.
    pub closed: [bool; 2],
}

/// The state.
#[derive(Debug, Clone)]
pub struct Fire {
    /// The engines that burn.
    pub burning: [bool; 2],
    /// The fuel shut-off valves that the fire buttons hold shut. The button pressed again does not open them: that
    /// takes the condition lever to FUEL OFF and back, PDF page 317.
    pub cut: [bool; 2],
    /// The unit's bottle has just been emptied into its bay.
    pub agent: bool,
    /// What the panel shows.
    pub panel: Panel,
    causes: [bool; 2],
    /// From 0 to 1: which of [`ENDS`] ends it.
    stubborn: [f64; 2],
    warmth: [f64; PLACES],
    fired: [bool; BOTTLES],
    unit: bool,
    dice: u64,
}

/// The lamps.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub struct Panel {
    /// The red word, the button and the bell.
    pub alarm: [bool; PLACES],
    /// LOOP FAIL.
    pub fail: [bool; PLACES],
    /// SQUIB, by bottle.
    pub squib: [bool; BOTTLES],
    /// DIS.
    pub empty: [bool; BOTTLES],
    /// AGN.
    pub agent: [bool; BOTTLES],
}

impl Default for Fire {
    fn default() -> Self {
        Fire {
            burning: [false; 2],
            cut: [false; 2],
            agent: false,
            panel: Panel::default(),
            causes: [false; 2],
            stubborn: [0.0; 2],
            warmth: [0.0; PLACES],
            fired: [false; BOTTLES],
            unit: false,
            dice: 0x5851_F42D_4C95_7F2D,
        }
    }
}

impl Fire {
    /// One step.
    pub fn step(&mut self, inputs: &Inputs, power: Power, faults: Faults, seconds: f64) {
        // the moment of the fire decides how stubborn it is
        self.dice ^= self.dice << 13;
        self.dice ^= self.dice >> 7;
        self.dice ^= self.dice << 17;
        for i in [0, 1] {
            self.cut[i] = inputs.button[i] || self.cut[i] && !inputs.closed[i];
            let broken = faults.has(FIRES[i]);
            let cause = broken || inputs.given[i];
            if cause && !self.causes[i] {
                (self.burning[i], self.stubborn[i]) = (true, (self.dice >> 11) as f64 / (1u64 << 53) as f64);
            }
            if !cause && self.causes[i] {
                // repaired, with new bottles
                self.burning[i] = false;
                [2 * i, 2 * i + 1].into_iter().for_each(|bottle| self.fired[bottle] = false);
            }
            self.causes[i] = cause;
        }
        let unit = faults.has(Fault::ApuFire);
        self.fired[4] &= unit || !self.unit;
        self.unit = unit;
        self.agent = false;
        for bottle in 0..BOTTLES {
            self.push(bottle, inputs, power, faults);
        }
        let burns = [self.burning[0], self.burning[1], inputs.unit];
        for (warmth, burns) in self.warmth.iter_mut().zip(burns) {
            *warmth = (*warmth + if burns { seconds / WARMS } else { -seconds / COOLS }).clamp(0.0, 1.0);
        }
        self.panel = self.shown(inputs, power, faults);
    }

    fn push(&mut self, bottle: usize, inputs: &Inputs, power: Power, faults: Faults) {
        let at = place(bottle);
        if !inputs.push[bottle] || !inputs.button[at] || self.fired[bottle] || !power.fed(SQUIBS[at]) {
            return;
        }
        self.fired[bottle] = true;
        if faults.has(LEAKS[bottle]) {
            return;
        }
        if at == 2 {
            self.agent = true;
            return;
        }
        // that a fire with fuel comes back at once is an estimate
        let used = [2 * at, 2 * at + 1].iter().filter(|&&one| self.fired[one] && !faults.has(LEAKS[one])).count();
        self.burning[at] &= inputs.fuel[at] || self.stubborn[at] >= ENDS[used - 1];
    }

    fn shown(&self, inputs: &Inputs, power: Power, faults: Faults) -> Panel {
        let mut panel = Panel::default();
        for i in 0..PLACES {
            let fed = power.fed(LOOPS[i]);
            let short = faults.has(SHORTS[i]);
            let hot = self.warmth[i] >= if self.panel.alarm[i] { f64::EPSILON } else { 1.0 };
            // one break still finds a fire, and only the test tells it
            let tested = inputs.test[i] == Test::Fire && !faults.has(BREAKS[i]);
            panel.alarm[i] = fed && !short && (hot || tested);
            panel.fail[i] = fed && (short || inputs.test[i] == Test::Fail);
        }
        for (bottle, leak) in LEAKS.into_iter().enumerate() {
            let (at, fired) = (place(bottle), self.fired[bottle]);
            let (fed, empty) = (power.fed(SQUIBS[at]), fired || faults.has(leak));
            panel.squib[bottle] = fed && !fired && (inputs.button[at] || inputs.test[at] == Test::Fire);
            panel.empty[bottle] = fed && empty;
            panel.agent[bottle] = fed && !empty && inputs.test[at] == Test::Fail;
        }
        panel
    }
}

#[cfg(test)]
mod tests;
