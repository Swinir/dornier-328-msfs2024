//! The module that the simulator loads. `systems.cfg` names it under `[WASM_SYSTEM.0]` with the name `Do328`, and
//! the simulator calls the three functions `Do328_system_...` at the bottom.
use std::cell::RefCell;
use std::collections::BTreeMap;

use do328_core::clock::{Clock, STEP};
use do328_core::electrics::Electrics;
use do328_core::power::Power;

mod air;
mod apu;
mod audio;
mod cabin;
mod calls;
mod controls;
#[cfg(test)]
mod drills;
mod engines;
mod failures;
mod fire;
mod fuel;
mod guidance;
mod gust_lock;
mod hydraulics;
mod levers;
mod lines;
mod places;
mod probes;
mod radar;
mod radios;
mod reads;
mod resets;
mod smoke;
mod stick;
mod supplies;
mod tablet;
mod traffic;
mod trims;
pub mod vars;
mod warnings;
mod writes;
use vars::Vars;

/// One aircraft in the simulator.
struct Running {
    clock: Clock,
    alive: vars::Own,
    steps: f64,
    places: places::Places,
    resets: resets::Resets,
    failures: failures::Failures,
    reads: reads::Reads,
    writes: writes::Writes,
    tablet: tablet::Tablet,
    supplies: supplies::Supplies,
    lines: lines::Lines,
    radar: radar::Link,
    radios: radios::Link,
    audio: audio::Link,
    calls: calls::Link,
    electrics: Electrics,
    hydraulics: hydraulics::Link,
    engines: engines::Link,
    fire: fire::Link,
    fuel: fuel::Link,
    air: air::Link,
    apu: apu::Link,
    smoke: smoke::Link,
    warnings: warnings::Link,
    traffic: traffic::Link,
    cabin: cabin::Link,
    trims: trims::Trims,
    probes: probes::Probes,
    guidance: guidance::Link,
    levers: levers::Levers,
    gust_lock: gust_lock::GustLock,
    controls: controls::Controls,
}

impl Running {
    fn new(vars: &mut impl Vars) -> Self {
        Running {
            clock: Clock::default(),
            alive: vars.own("DO328_SYSTEMS_STEPS"),
            steps: 0.0,
            places: places::Places::new(vars),
            resets: resets::Resets::new(vars),
            failures: failures::Failures::new(vars),
            reads: reads::Reads::new(vars),
            writes: writes::Writes::new(vars),
            tablet: tablet::Tablet::new(vars),
            supplies: supplies::Supplies::new(vars),
            lines: lines::Lines::new(vars),
            radar: radar::Link::new(vars),
            radios: radios::Link::new(vars),
            audio: audio::Link::new(vars),
            calls: calls::Link::new(vars),
            electrics: Electrics::default(),
            hydraulics: hydraulics::Link::new(vars),
            engines: engines::Link::new(vars),
            fire: fire::Link::new(vars),
            fuel: fuel::Link::new(vars),
            air: air::Link::new(vars),
            apu: apu::Link::new(vars),
            smoke: smoke::Link::new(vars),
            warnings: warnings::Link::new(vars),
            traffic: traffic::Link::new(vars),
            cabin: cabin::Link::new(vars),
            trims: trims::Trims::new(vars),
            probes: probes::Probes::new(vars),
            guidance: guidance::Link::new(vars),
            levers: levers::Levers::new(vars),
            gust_lock: gust_lock::GustLock::new(vars),
            controls: controls::Controls::new(vars),
        }
    }

    /// `DO328_SYSTEMS_STEPS` counts the steps since the start: the sign that the module runs.
    fn update(&mut self, vars: &mut impl Vars, seconds: f64) {
        let due = self.clock.due(seconds);
        if due == 0 {
            self.hydraulics.hold(vars, seconds);
            self.guidance.hold(vars);
            // not before the first step, which puts the levers where the flight begins
            if self.steps > 0.0 {
                self.levers.hold(vars, stick::levers());
                self.gust_lock.hold(vars);
                self.controls.hold(vars, seconds);
            }
            return;
        }
        let found = self.engines.take_over(vars);
        if found {
            self.fuel.take_over();
        }
        if self.places.step(vars, found) {
            self.air.land();
        }
        self.levers.hold(vars, stick::levers());
        self.gust_lock.hold(vars);
        self.resets.step(vars);
        self.failures.step(vars, due);
        let (mut inputs, faults) = (self.reads.inputs(vars), self.reads.faults(vars));
        inputs.motor = self.hydraulics.draws();
        self.fire.steps(vars, due, &self.electrics, &inputs.pulled, faults, self.fuel.feeds());
        (self.fuel.unit, self.fuel.cut) = (self.apu.flow(&self.electrics), self.fire.cut());
        self.fuel.steps(vars, due, &self.electrics, &inputs.pulled, faults);
        let (feeds, bled) = (self.fuel.feeds(), self.air.bled());
        self.engines.read(vars, &inputs, [0, 1].map(|side| (feeds[side], bled[side])));
        self.apu.read(vars, &mut inputs, self.fuel.delivers_unit(), self.air.taken_unit());
        self.apu.agent(self.fire.agent());
        for _ in 0..due {
            self.apu.step(&mut inputs, &self.electrics, faults, STEP);
            self.engines.step(&mut inputs, &self.electrics, faults, STEP);
            self.electrics.step(&inputs, faults, STEP);
        }
        self.controls.step(vars, faults, self.hydraulics.spoilers());
        self.controls.hold(vars, seconds);
        self.hydraulics.ailerons = self.controls.ailerons();
        self.hydraulics.steps(vars, due, &self.electrics, &inputs.pulled, faults);
        self.engines.send(vars, due);
        self.apu.send(vars, &self.electrics, due);
        let weight = self.hydraulics.weight();
        (self.air.unit, self.air.stands) = (self.apu.ready(), weight.stands());
        self.air.steps(vars, due, &self.electrics, &inputs.pulled, faults);
        self.writes.send(vars, &self.electrics, &inputs);
        self.tablet.send(vars, &self.electrics, &inputs);
        self.supplies.send(vars, &self.electrics, &inputs.pulled);
        self.lines.send(vars, &self.electrics, &inputs.pulled, due);
        let power = Power { electrics: &self.electrics, pulled: &inputs.pulled };
        self.radar.steps(vars, due, power, faults);
        self.radios.steps(vars, due, power, faults);
        self.audio.steps(vars, due, &self.radios.now);
        self.smoke.steps(vars, due, power, faults);
        self.calls.steps(vars, due, power, self.audio.announces());
        self.warnings.weight = weight;
        self.guidance.hear(vars);
        self.warnings.steps(vars, due, &self.electrics, &inputs.pulled, faults);
        self.traffic.steps(vars, due, power, faults);
        self.guidance.steps(vars, due, power, faults);
        self.cabin.steps(vars, due, &self.electrics, &inputs.pulled);
        self.trims.step(vars, due, &self.electrics, &inputs.pulled, faults);
        self.probes.send(vars, faults);
        self.steps += f64::from(due);
        vars.set_own(self.alive, self.steps);
    }
}

thread_local! {
    /// By the context the simulator gives each aircraft.
    // It is const. Clippy does not see that where Rust uses Windows' GNU tools, which write the macro out differently.
    #[allow(clippy::missing_const_for_thread_local)]
    static AIRCRAFT: RefCell<BTreeMap<u64, Running>> = const { RefCell::new(BTreeMap::new()) };
}

/// The simulator's start of the system. False means failure.
#[unsafe(no_mangle)]
#[allow(non_snake_case)]
pub extern "C" fn Do328_system_init(context: u64, _install: *const u8) -> bool {
    AIRCRAFT.with_borrow_mut(|all| {
        if all.is_empty() {
            stick::listen(true);
        }
        all.insert(context, Running::new(&mut vars::Sim))
    });
    true
}

/// Called for each picture, with the seconds since the last.
#[unsafe(no_mangle)]
#[allow(non_snake_case)]
pub extern "C" fn Do328_system_update(context: u64, seconds: f32) -> bool {
    AIRCRAFT.with_borrow_mut(|all| match all.get_mut(&context) {
        Some(running) => {
            running.update(&mut vars::Sim, f64::from(seconds));
            true
        }
        None => false,
    })
}

/// The end of the system.
#[unsafe(no_mangle)]
#[allow(non_snake_case)]
pub extern "C" fn Do328_system_kill(context: u64) -> bool {
    AIRCRAFT.with_borrow_mut(|all| {
        let known = all.remove(&context).is_some();
        if known && all.is_empty() {
            stick::listen(false);
        }
        known
    })
}

#[cfg(test)]
mod tests;
