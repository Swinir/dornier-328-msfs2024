//! The start: starter, ignition, light-up and the temperature between the turbines (ITT) until the engine runs by
//! itself. The simulator turns the gas generator; here is what must come together before it may burn.
//!
//! Sources: AOM volume 2, PDF page 264; training manual, chapter 24-31; P&WC training manual, pages 184 and 185
//! (what makes a start hot, or hang); the numbers of `engine.*` in `data/do328-110.json`.
use super::parts::{One, towards};

/// The selector beside the start button.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub enum Selector {
    /// Turn the engine and light it.
    Start,
    /// No start.
    #[default]
    Off,
    /// Turn it only.
    Vent,
}

/// Percent NH at which the starter and the igniters go off.
pub const STARTED: f64 = 45.0;
/// Percent NH under which the igniters come on by themselves for an engine that ran, and under which the relight has
/// failed: QRH, PDF page 30.
const AGAIN: (f64, f64) = (60.0, 20.0);
/// Percent NH at which the fuel pump on the engine opens the control's minimum pressure valve. Estimate: fuel is to be
/// opened at about 10 %.
const PUMPS: f64 = 7.0;
/// Seconds from fuel to light-up. Estimate: none within 10 s is a reason to stop.
const LIGHTS: f64 = 2.0;
/// The same in deep cold, below which, and how the enriched mixture shortens it. Estimates.
const COLD: (f64, f64) = (-20.0, 6.0);
const ENRICHED: f64 = 0.5;
/// Seconds that the unburnt fuel of a second needs to be blown out while the starter turns the engine. Estimate.
const DRAINS: f64 = 1.0;
/// ITT above the air's while it runs up: fuel over air, which comes with the speed. With [`LAG`] the two numbers
/// give the usual peak of 640 degrees when it is lit at 21 % and gains 3 % a second, and 465 at 75 %, ground idle.
const HEAT: (f64, f64) = (12000.0, 290.0);
/// The same without air: a speed below this counts as this. Estimate.
const LEAST: f64 = 8.0;
/// Part of the air that is gone when all bleed is open. Estimate.
const BLEED: f64 = 0.25;
/// What a control that gives too much fuel makes of the heat, what the enriched mixture, and what an engine that does
/// not speed up. Estimates.
const HOT: f64 = 1.75;
const RICH: f64 = 1.1;
const HUNG: f64 = 1.35;
/// What unburnt fuel adds to the heat for each second of it, and the most: the rest leaves the engine as it is.
/// Estimates.
const WET: f64 = 0.1;
const WETTEST: f64 = 0.6;
/// Percent NH at which a hung start stays. Estimate.
pub const HANGS: f64 = 48.0;
/// Seconds in which the turbine takes the temperature, and those of the wash of unburnt fuel. Estimates.
const LAG: f64 = 2.0;
/// Seconds in which an engine that runs down cools by two thirds: the hot metal warms the air that still goes through.
/// Estimate.
const COOLS: f64 = 15.0;
const WASH: f64 = 4.0;
/// Percent NH between which the simulator's own temperature takes over.
const HANDS_OVER: (f64, f64) = (60.0, 72.0);
/// Seconds the simulator has to turn or burn what it was told to. Estimate.
const PATIENCE: f64 = 1.0;
const CATCHES: f64 = 15.0;

/// What has befallen the start.
#[derive(Debug, Default, Clone, Copy)]
pub struct Trouble {
    /// The fuel does not stay alight.
    pub flame_out: bool,
    /// The control gives too much fuel.
    pub hot: bool,
    /// The engine does not speed up.
    pub hung: bool,
    /// The automatic feathering has chosen this engine: no relight then.
    pub feathers: bool,
}

/// How far the start is.
#[derive(Debug, Default, Clone)]
pub struct Start {
    /// The starter is to turn the engine.
    pub cranking: bool,
    /// The igniters spark.
    pub sparks: bool,
    /// Fuel burns.
    pub burning: bool,
    /// Degrees Celsius between the turbines.
    pub itt: f64,
    /// Seconds' worth of fuel that lies unburnt in the engine.
    pub puddle: f64,
    turned: f64,
    given_up: bool,
    waited: f64,
    unseen: f64,
    ran: bool,
}

impl Start {
    /// One that has long been running.
    pub fn running(itt: f64) -> Self {
        Start { burning: true, itt, ..Default::default() }
    }

    /// One step. `power` tells of the start control, the igniters and whether the starter really turns.
    pub fn step(&mut self, one: &One, power: [bool; 3], trouble: Trouble, outside: f64, seconds: f64) {
        let [control, ignition, turning] = power;
        let wanted = one.start && one.selector != Selector::Off && control && !one.fire;
        self.given_up = one.start && (self.given_up || self.cranking && self.turned > PATIENCE && !turning);
        self.cranking = wanted && !self.given_up && one.nh < STARTED;
        self.turned = if self.cranking { self.turned + seconds } else { 0.0 };

        let fuel = one.condition > super::levers::CUT_OFF && one.feed && !one.fire && one.nh > PUMPS;
        let alight = one.selector == Selector::Start && one.nh < STARTED && (self.cranking || fuel);
        self.ran |= self.burning && one.nh > AGAIN.0;
        self.ran &= one.condition > super::levers::CUT_OFF && one.nh > AGAIN.1;
        let again = self.ran && one.nh < AGAIN.0 && fuel && !trouble.feathers;
        self.sparks = (alight || again) && ignition && !one.fire;
        if self.burning {
            // the simulator may know better: its tanks are empty, or its engine is broken
            self.unseen = if one.burns { 0.0 } else { self.unseen + seconds };
            self.burning = fuel && !trouble.flame_out && self.unseen < CATCHES;
            self.puddle = towards(self.puddle, 0.0, WASH, seconds);
        } else if fuel {
            self.puddle += seconds;
            self.waited = if self.sparks { self.waited + seconds } else { 0.0 };
            let long = if outside < COLD.0 { COLD.1 } else { LIGHTS } * if one.enrich { ENRICHED } else { 1.0 };
            self.burning = self.waited >= long && !trouble.flame_out;
            // what an ordinary light-up has let in is part of the usual peak
            self.puddle = if self.burning { (self.puddle - long).max(0.0) } else { self.puddle };
            self.unseen = 0.0;
        } else {
            self.waited = 0.0;
            self.puddle = (self.puddle - if one.nh > PUMPS { seconds / DRAINS } else { 0.0 }).max(0.0);
        }
        self.warm(one, trouble, outside, seconds);
    }

    fn warm(&mut self, one: &One, trouble: Trouble, outside: f64, seconds: f64) {
        let air = one.nh.max(LEAST) * (1.0 - BLEED * one.bleed);
        let more = if trouble.hot { HOT } else { 1.0 }
            * if one.enrich { RICH } else { 1.0 }
            * if trouble.hung && one.nh < STARTED + 10.0 { HUNG } else { 1.0 }
            * (1.0 + (self.puddle * WET).min(WETTEST));
        let goal = if self.burning { outside + (HEAT.0 / air + HEAT.1) * more } else { outside };
        // what stands still keeps its heat for long
        let lag = if self.burning {
            LAG
        } else if one.nh > PUMPS {
            COOLS
        } else {
            200.0
        };
        self.itt = towards(self.itt, goal, lag, seconds);
        if self.burning && one.burns {
            let part = ((one.nh - HANDS_OVER.0) / (HANDS_OVER.1 - HANDS_OVER.0)).clamp(0.0, 1.0);
            self.itt += (one.itt - self.itt) * part;
        }
    }
}
