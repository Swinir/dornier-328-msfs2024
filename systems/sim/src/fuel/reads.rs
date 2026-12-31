//! What the fuel system reads: the simulator's tanks and engines, and the switches of `data/cockpit-controls.json`.
use do328_core::engines::levers::CUT_OFF;
use do328_core::fuel::refuel::{Order, Panel, Transfer, Trim};
use do328_core::fuel::{Crossfeed, Inputs};

use crate::reads::SIDES;
use crate::vars::{Given, Own, Vars};

type Pair<T> = [T; 2];

/// Pounds in a kilogram.
pub const POUNDS: f64 = 2.204_622_6;
/// Steps in which an engine that burns keeps its fuel whatever the lever says: when the aircraft appears in flight the
/// model may not have put the levers in their places yet.
const GRACE: u32 = 100;
/// The number of a tank in `flight_model.cfg`: the inner ones are 1 and 2, then the outer ones, then the feeders.
const fn tank(side: usize, kind: usize) -> u32 {
    (kind * 2 + side + 1) as u32
}

/// The variables that the fuel system reads.
pub struct Reads {
    tanks: Pair<[Option<Given>; 3]>,
    density: Option<Given>,
    speed: Pair<Option<Given>>,
    flow: Pair<Option<Given>>,
    burnt: Pair<Option<Given>>,
    burns: Pair<Option<Given>>,
    ground: Option<Given>,
    outside: Option<Given>,
    lever: Pair<Own>,
    fire: Pair<Own>,
    electric: Pair<Own>,
    automatic_off: Pair<Own>,
    jet_off: Pair<Own>,
    counted: Pair<Own>,
    crossfeed: Own,
    trim: Own,
    master: Own,
    truck: Own,
    order: Pair<Own>,
    transfer: Own,
    age: u32,
}

impl Reads {
    /// Finds them.
    pub fn new(vars: &mut impl Vars) -> Self {
        let mut both = |name: &str, unit: &str| [1, 2].map(|index| vars.given(name, unit, Some(index)));
        let speed = both("TURB ENG N1", "percent");
        let flow = both("ENG FUEL FLOW PPH", "pounds per hour");
        let burnt = both("GENERAL ENG FUEL USED SINCE START", "pounds");
        let burns = both("GENERAL ENG COMBUSTION", "bool");
        let mut sides = |name: &str| SIDES.map(|side| vars.own(&format!("DO328_{name}_{side}")));
        Reads {
            speed,
            flow,
            burnt,
            burns,
            fire: sides("FIRE"),
            electric: sides("FUEL_ELPMP"),
            automatic_off: sides("FUEL_ELPMP_AUTO"),
            jet_off: sides("FUEL_JETPMP"),
            counted: sides("FUEL_COUNTED"),
            order: sides("REFUEL_VALVE"),
            lever: ["L", "R"].map(|side| vars.own(&format!("DO328_CONDITION_{side}"))),
            tanks: [0, 1].map(|side| {
                [0, 1, 2].map(|kind| vars.given("FUELSYSTEM TANK QUANTITY", "gallons", Some(tank(side, kind))))
            }),
            density: vars.given("FUEL WEIGHT PER GALLON", "pounds", None),
            ground: vars.given("SIM ON GROUND", "bool", None),
            outside: vars.given("AMBIENT TEMPERATURE", "celsius", None),
            crossfeed: vars.own("DO328_FUEL_XFEED"),
            trim: vars.own("DO328_REFUEL_QTY"),
            master: vars.own("DO328_REFUEL_MASTER"),
            truck: vars.own("DO328_REFUEL_TRUCK"),
            transfer: vars.own("DO328_REFUEL_TRANSFER"),
            age: 0,
        }
    }

    /// Pounds in a gallon.
    fn density(&self, vars: &impl Vars) -> f64 {
        let told = self.density.map_or(0.0, |given| vars.given_value(given));
        if told > 1.0 { told } else { 6.7 }
    }

    /// The switches and the aircraft now. A lit OFF is a button that is out.
    pub fn inputs(&mut self, vars: &impl Vars, steps: u32) -> Inputs {
        self.age = self.age.saturating_add(steps);
        let value = |given: Option<Given>| given.map_or(0.0, |given| vars.given_value(given));
        let on = |given: Option<Given>| value(given) > 0.5;
        let own = |own: Own| vars.own_value(own);
        let place = |one: Own| own(one).round() as i64;
        let lit = |one: Own| own(one) > 0.5;
        let density = self.density(vars);
        Inputs {
            tanks: self.tanks.map(|side| side.map(|tank| value(tank).max(0.0) * density)),
            speed: self.speed.map(value),
            flow: self.flow.map(value),
            // the link knows it
            unit: 0.0,
            wanted: [0, 1].map(|i| own(self.lever[i]) > CUT_OFF || self.age <= GRACE && on(self.burns[i])),
            fire: self.fire.map(lit),
            electric: self.electric.map(lit),
            automatic: self.automatic_off.map(|one| !lit(one)),
            jet: self.jet_off.map(|one| !lit(one)),
            crossfeed: match place(self.crossfeed) {
                0 => Crossfeed::Left,
                2 => Crossfeed::Right,
                _ => Crossfeed::Off,
            },
            // the variable holds the figure set by hand plus what was burnt by then, in kilograms
            counted: [0, 1].map(|i| {
                let set = own(self.counted[i]) * POUNDS;
                (set > 0.0).then(|| (set - value(self.burnt[i])).max(0.0))
            }),
            on_ground: on(self.ground),
            outside: value(self.outside),
            panel: Panel {
                master: lit(self.master),
                truck: lit(self.truck),
                sides: self.order.map(|one| match place(one) {
                    1 => Order::Refuel,
                    2 => Order::Defuel,
                    _ => Order::Off,
                }),
                transfer: match place(self.transfer) {
                    1 => Transfer::ToLeft,
                    2 => Transfer::ToRight,
                    _ => Transfer::Off,
                },
                trim: match place(self.trim) {
                    0 => Trim::Less,
                    2 => Trim::More,
                    _ => Trim::Normal,
                },
            },
        }
    }

    /// Takes these pounds out of the simulator's feeder tanks.
    pub fn draw(&self, vars: &mut impl Vars, pounds: Pair<f64>) {
        let density = self.density(vars);
        for (tanks, pounds) in self.tanks.iter().zip(pounds) {
            if let Some(feeder) = tanks[2].filter(|_| pounds > 0.0) {
                vars.set_given(feeder, (vars.given_value(feeder) - pounds / density).max(0.0));
            }
        }
    }

    /// Puts what came or went into the simulator's tanks. One whose fuel is the same is not touched.
    pub fn fill(&self, vars: &mut impl Vars, tanks: [[f64; 3]; 2]) {
        let density = self.density(vars);
        for (given, pounds) in self.tanks.iter().flatten().zip(tanks.into_iter().flatten()) {
            if let Some(given) = *given
                && (vars.given_value(given) - pounds / density).abs() > 1e-6
            {
                vars.set_given(given, pounds / density);
            }
        }
    }
}
