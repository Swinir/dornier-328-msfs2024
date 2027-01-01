//! The auxiliary power unit between the core and the simulator. The core runs it, with its generator, its air and its
//! fuel. The simulator's own unit (`[AUXILIARY POWER UNIT]` in `systems.cfg`) only follows, for its sound and for
//! whoever asks for it, and nothing of ours waits for it. Where our generator is on its bus, the simulator's small
//! electrical system gets a source of its own.
use do328_core::apu::{Apu, Inputs, Phase, Trip};
use do328_core::electrics::{self, Electrics};
use do328_core::faults::Faults;
use do328_core::power::Power;

use crate::vars::{Given, Own, Vars};

/// The number of the line in `systems.cfg` that joins the simulator's third generator to its bus, and of that generator.
const LINE: u32 = 40;
const GENERATOR: u32 = 3;
/// Steps to wait for the simulator to do what it was told, before it is told again.
const PATIENCE: u32 = 20;

/// The unit with its variables.
pub struct Link {
    now: Apu,
    inputs: Inputs,
    master: Own,
    /// START and STOP: the cockpit sets them to 1, and we take them back.
    pushed: [Own; 2],
    fire: Own,
    generator_off: Own,
    altitude: Option<Given>,
    outside: Option<Given>,
    runs: Option<Given>,
    line: Option<Given>,
    switch: Option<Given>,
    waits: [u32; 2],
    results: Vec<Own>,
}

impl Link {
    /// Finds and makes them.
    pub fn new(vars: &mut impl Vars) -> Self {
        let names = results(&Apu::default(), &Electrics::default(), 0.0);
        let mut own = |name: &str| vars.own(&format!("DO328_{name}"));
        Link {
            now: Apu::default(),
            inputs: Inputs::default(),
            master: own("APU_MASTER"),
            pushed: ["APU_START_PRESSED", "APU_STOP_PRESSED"].map(&mut own),
            fire: own("FIRE_APU"),
            generator_off: own("ELEC_GEN_APU"),
            results: names.iter().map(|(name, _)| own(name)).collect(),
            altitude: vars.given("PRESSURE ALTITUDE", "feet", None),
            outside: vars.given("AMBIENT TEMPERATURE", "celsius", None),
            runs: vars.given("APU SWITCH", "bool", None),
            line: vars.given("LINE CONNECTION ON", "bool", Some(LINE)),
            switch: vars.given("ELECTRICAL GENERATOR SWITCH", "bool", Some(GENERATOR)),
            waits: [0; 2],
        }
    }

    /// Whether it gives air.
    pub fn ready(&self) -> bool {
        self.now.ready()
    }

    /// Pounds of fuel an hour that it takes now.
    pub fn flow(&self, now: &Electrics) -> f64 {
        self.now.flow(now.unit.generator.amps, self.inputs.air)
    }

    /// Reads its switches, before the steps. `fuel`: there is pressure in its line; `air`: kilograms a second taken.
    pub fn read(&mut self, vars: &mut impl Vars, buses: &mut electrics::Inputs, fuel: bool, air: f64) {
        let lit = |own: Own| vars.own_value(own) > 0.5;
        let value = |given: Option<Given>| given.map_or(0.0, |given| vars.given_value(given));
        self.inputs = Inputs {
            master: lit(self.master),
            start: lit(self.pushed[0]),
            stop: lit(self.pushed[1]),
            fire: lit(self.fire),
            agent: false,
            fuel,
            altitude: value(self.altitude),
            outside: value(self.outside),
            air,
        };
        buses.unit.on = self.inputs.master;
        buses.unit.generator = !lit(self.generator_off);
        buses.unit.fire = self.inputs.fire;
        self.pushed.into_iter().for_each(|own| vars.set_own(own, 0.0));
    }

    /// The extinguisher has been emptied into its bay.
    pub fn agent(&mut self, there: bool) {
        self.inputs.agent = there;
    }

    /// One step, before that of the electrics, which it tells its speed.
    pub fn step(&mut self, buses: &mut electrics::Inputs, now: &Electrics, faults: Faults, seconds: f64) {
        self.now.step(&self.inputs, Power { electrics: now, pulled: &buses.pulled }, faults, seconds);
        (self.inputs.start, self.inputs.stop) = (false, false);
        buses.unit.start = self.now.cranks();
        buses.unit.stops = self.now.phase == Phase::Stopping;
        buses.unit.speed = self.now.speed;
    }

    /// Tells the screens and the lamps, and the simulator where it differs.
    pub fn send(&mut self, vars: &mut impl Vars, now: &Electrics, steps: u32) {
        for (&own, (_, value)) in self.results.iter().zip(results(&self.now, now, self.flow(now))) {
            vars.set_own(own, value);
        }
        self.waits = self.waits.map(|wait| wait.saturating_sub(steps));
        let runs = matches!(self.now.phase, Phase::Starting | Phase::Running);
        if let Some(given) = self.runs
            && self.waits[0] == 0
            && runs != (vars.given_value(given) > 0.5)
        {
            vars.event(if runs { "APU_STARTER" } else { "APU_OFF_SWITCH" }, &[]);
            self.waits[0] = PATIENCE;
        }
        let feeds = now.unit.generator.online;
        if let Some(line) = self.line
            && self.waits[1] == 0
            && feeds != (vars.given_value(line) > 0.5)
        {
            vars.connect(LINE, feeds);
            self.waits[1] = PATIENCE;
        }
        if let Some(switch) = self.switch
            && vars.given_value(switch) < 0.5
        {
            vars.set_given(switch, 1.0);
        }
    }
}

/// All that it tells, `L:DO328_...` without that beginning, always in the same order.
fn results(apu: &Apu, now: &Electrics, flow: f64) -> [(&'static str, f64); 19] {
    let is = |state: bool| f64::from(u8::from(state));
    let generator = &now.unit.generator;
    let valve = if apu.valve.failed() { 2.0 } else { is(apu.valve.passes()) };
    let ready = is(apu.ready());
    [
        ("APU_SPEED", apu.speed),
        ("APU_EGT", apu.heat),
        ("APU_FLOW", flow),
        // 0 off, 1 starts, 2 runs, 3 runs down
        ("APU_STATE", f64::from(apu.phase as u8)),
        // 0 shut, 1 open, 2 failed
        ("APU_FUEL_SOV", valve),
        ("APU_BURNS", is(apu.burning)),
        // for the messages of the screens
        ("APU_FAIL", is(apu.failed())),
        ("APU_MOVES", is(apu.moves())),
        // why it was shut down, for the words of the APU page: 1 speed, 2 heat, 3 oil
        (
            "APU_TRIP",
            match apu.trip {
                Some(Trip::Speed) => 1.0,
                Some(Trip::Heat) => 2.0,
                Some(Trip::Oil) => 3.0,
                _ => 0.0,
            },
        ),
        // the words in the buttons
        ("APU_MASTER_FAIL", is(apu.trip.is_some())),
        ("APU_START_START", is(apu.phase == Phase::Starting)),
        ("APU_START_READY", ready),
        ("AIR_BLEED_APU_AVAIL", ready),
        ("GEN_APU_AMPS", generator.amps),
        ("GEN_APU_ONLINE", is(generator.online)),
        ("GEN_APU_STARTING", is(generator.starting)),
        ("GEN_APU_TRIPPED", is(generator.tripped)),
        ("GEN_APU_OVHT", is(now.unit.overheat)),
        // the main bus that it feeds, 1 or 2, or 0
        ("GEN_APU_BUS", if generator.online { now.unit.side as f64 + 1.0 } else { 0.0 }),
    ]
}

#[cfg(test)]
mod tests;
