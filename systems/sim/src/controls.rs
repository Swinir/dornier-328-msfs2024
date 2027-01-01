//! The flight controls between the pilot and the simulator: `core/src/controls.rs`. While all is well the module sets
//! nothing. In a jam, with an open disconnect unit or with a roll spoiler that does not follow its aileron it sets
//! `AILERON POSITION`, `ELEVATOR POSITION` and `RUDDER POSITION` in each picture, which the SDK's page of the control
//! variables lets a module do. `AILERON LEFT DEFLECTION` and its like may be set too, but they are what the simulator
//! works out of these; whether it would keep them is not documented.
use do328_core::controls::{Axis, Felt};
use do328_core::faults::{Fault, Faults};
use do328_core::hydraulics::flaps;

use crate::vars::{Given, Own, Vars};

/// The failure of each axis, and whether it has a disconnect unit.
const AXES: [(&str, Fault, bool); 3] = [
    ("AILERON POSITION", Fault::JamAileron, true),
    ("ELEVATOR POSITION", Fault::JamElevator, true),
    ("RUDDER POSITION", Fault::JamRudder, false),
];
/// Which of them rolls.
const ROLL: usize = 0;
/// How much a roll spoiler that is fully out rolls the aircraft, as a part of the ailerons' way: estimate.
const SPOILER: f64 = 0.3;

/// The link.
pub struct Controls {
    places: [Option<Given>; 3],
    axes: [Axis; 3],
    lock: Own,
    /// Our guidance flies, not the simulator's autopilot.
    ours: Own,
    autopilot: Option<Given>,
    ground: Option<Given>,
    rolling: Option<Given>,
    told: [Own; 2],
    /// Percent of the way up of the left and the right surface, ailerons and elevators, for the FLIGHT CONTROL page.
    places_told: [[Own; 2]; 2],
    felt: [Felt; 3],
}

impl Controls {
    /// Finds the variables.
    pub fn new(vars: &mut impl Vars) -> Self {
        Controls {
            places: AXES.map(|(name, _, _)| vars.given(name, "percent over 100", None)),
            axes: Default::default(),
            lock: vars.own("DO328_GUST_LOCK"),
            ours: vars.own("DO328_FGC_RUNS"),
            autopilot: vars.given("AUTOPILOT MASTER", "bool", None),
            ground: vars.given("SIM ON GROUND", "bool", None),
            rolling: vars.given("GROUND VELOCITY", "knots", None),
            told: ["AIL_DISCONNECT", "ELEV_DISCONNECT"].map(|name| vars.own(&format!("DO328_{name}"))),
            places_told: ["AIL", "ELEV"]
                .map(|name| ["LH", "RH"].map(|side| vars.own(&format!("DO328_{name}_UP_{side}")))),
            felt: Default::default(),
        }
    }

    /// Looks at the failures and at the roll spoilers, percent of their way.
    pub fn step(&mut self, vars: &mut impl Vars, faults: Faults, spoilers: [f64; 2]) {
        let value = |given: Option<Given>| given.map_or(0.0, |given| vars.given_value(given));
        let on_ground = value(self.ground) > 0.5;
        let stands = on_ground && value(self.rolling) < 1.0;
        // what the autopilot wants is only in the simulator's control
        let sticks = if value(self.autopilot) > 0.5 { [None; 3] } else { vars.stick() };
        let broken = [Fault::SpoilerRuns1, Fault::SpoilerRuns2, Fault::SpoilerJam1, Fault::SpoilerJam2];
        let ailerons = self.asked();
        let more = [0, 1].map(|i| spoilers[i] / 100.0 - flaps::asked(ailerons[i]));
        let rolls = !on_ground && broken.iter().any(|&fault| faults.has(fault));
        for (i, ((_, fault, parts), felt)) in AXES.into_iter().zip(&mut self.felt).enumerate() {
            // right is positive
            let push = if i == ROLL && rolls { (more[1] - more[0]) * SPOILER } else { 0.0 };
            *felt = Felt { jams: faults.has(fault), parts, stands, push, stick: sticks[i] };
        }
        // its servos cannot move what is jammed: the handbook, PDF page 112, only has the crew confirm that it is off.
        // Our own guidance sees the jam itself and tells the crew
        let jammed = self.axes[..2].iter().any(|axis| axis.stuck.is_some() && !axis.open);
        if jammed && value(self.autopilot) > 0.5 && vars.own_value(self.ours) < 0.5 {
            vars.event("AUTOPILOT_OFF", &[]);
        }
        for (&told, axis) in self.told.iter().zip(&self.axes) {
            vars.set_own(told, f64::from(u8::from(axis.open)));
        }
        let up = [ailerons, self.axes[1].surfaces().map(|place| place * 100.0)];
        for (own, up) in self.places_told.iter().flatten().zip(up.into_iter().flatten()) {
            vars.set_own(*own, up);
        }
    }

    /// Percent of the way up of the left and the right aileron while the simulator's do not tell it, for the spoilers.
    pub fn ailerons(&self) -> Option<[f64; 2]> {
        self.axes[ROLL].shaped().then(|| self.asked())
    }

    fn asked(&self) -> [f64; 2] {
        let [left, right] = self.axes[ROLL].surfaces();
        [-left * 100.0, right * 100.0]
    }

    /// Called for each picture, after the gust lock, which has the controls while it is on.
    pub fn hold(&mut self, vars: &mut impl Vars, seconds: f64) {
        if vars.own_value(self.lock) > 0.5 {
            return;
        }
        for ((place, axis), felt) in self.places.into_iter().zip(&mut self.axes).zip(self.felt) {
            let Some(place) = place else { continue };
            if let Some(to) = axis.step(vars.given_value(place), felt, seconds) {
                vars.set_given(place, to);
            }
        }
    }
}
