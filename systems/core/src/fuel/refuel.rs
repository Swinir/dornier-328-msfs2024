//! Fuel that comes and goes on the ground: the panel under the right wing. AOM volume 2, PDF pages 371, 372 and 391.
//! The 3D model has no such panel yet, so its switches are variables only; the cockpit's REFUEL QTY switch is there.
use super::Fuel;
use super::parts::{Inputs, Supply};
use super::valve::Valve;

/// Pounds that fit into each tank of a wing: inner, outer, feeder.
pub const TANKS: [f64; 3] = [2182.6, 1395.5, 187.4];
/// Pounds in a wing at which the high level sensor closes its valve: half of what automatic refuelling fills.
const HIGH: f64 = 7300.0 / 2.0;
/// Pounds a second through one valve: about 500 litres a minute for both, at 0.796 kg a litre.
const HOSE: f64 = 500.0 / 60.0 * 0.796 * 2.204_62 / 2.0;
/// Pounds a second that an electric pump pushes to the other wing. Estimate.
const ACROSS: f64 = 1.0;
/// Pounds a second by which the chosen amount runs while the switch is held. Estimate.
const RUN: f64 = 100.0;

/// The switch of one side's valve.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
#[allow(missing_docs)]
pub enum Order {
    Refuel,
    #[default]
    Off,
    Defuel,
}

/// INTERTANK XFER.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
#[allow(missing_docs)]
pub enum Transfer {
    ToLeft,
    #[default]
    Off,
    ToRight,
}

/// The switch that sets the amount.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
#[allow(missing_docs)]
pub enum Trim {
    Less,
    #[default]
    Normal,
    More,
}

/// The panel's switches.
#[derive(Debug, Default, Clone)]
pub struct Panel {
    /// MASTER.
    pub master: bool,
    /// A truck is coupled and gives pressure.
    pub truck: bool,
    /// The valves.
    pub sides: [Order; 2],
    /// From wing to wing.
    pub transfer: Transfer,
    /// The amount, set here or in the cockpit.
    pub trim: Trim,
}

/// The state of the refuelling.
#[derive(Debug, Default, Clone)]
pub struct Refuel {
    /// Pounds that the crew wants on board in both wings.
    pub chosen: f64,
    /// The two refuelling valves.
    pub valves: [Valve; 2],
    /// The valve that joins the right pump's pipe to the refuelling pipe.
    pub connect: Valve,
    /// HI LEVEL: this wing takes no more.
    pub full: [bool; 2],
    /// Pounds that came into each wing in the last step.
    pub came: [f64; 2],
}

impl Refuel {
    /// One step. `pushes` says which electric pumps have pressure.
    pub fn step(&mut self, inputs: &Inputs, supply: &Supply, pushes: [bool; 2], seconds: f64) {
        let panel = &inputs.panel;
        let run = match panel.trim {
            Trim::Less => -RUN,
            Trim::Normal => 0.0,
            Trim::More => RUN,
        };
        self.chosen = (self.chosen + run * seconds).clamp(0.0, 2.0 * HIGH);
        let ready = panel.master && inputs.on_ground;
        self.came = [0.0; 2];
        for side in [0, 1] {
            let there: f64 = inputs.tanks[side].iter().sum();
            self.full[side] = there >= HIGH;
            let opens = match panel.sides[side] {
                Order::Refuel => !self.full[side] && there < self.chosen / 2.0,
                Order::Off => false,
                Order::Defuel => there > 0.0,
            };
            self.valves[side].turn(ready && opens, supply.refuel[side], false, seconds);
            if panel.truck && inputs.on_ground {
                let way = if panel.sides[side] == Order::Defuel { -1.0 } else { 1.0 };
                self.came[side] = way * HOSE * self.valves[side].open * seconds;
            }
        }
        let moving = ready && panel.transfer != Transfer::Off;
        self.connect.turn(moving, supply.refuel[1], false, seconds);
        let (from, to) = if panel.transfer == Transfer::ToLeft { (1, 0) } else { (0, 1) };
        if moving && pushes[from] && !self.full[to] {
            let moved = ACROSS * self.connect.open * seconds;
            self.came[from] -= moved;
            self.came[to] += moved;
        }
    }
}

impl Fuel {
    /// The tanks after what came and went in the last step. Fuel enters feeder, outer and inner tank in this order,
    /// and leaves the other way round.
    pub fn filled(&self, mut tanks: [[f64; 3]; 2]) -> [[f64; 3]; 2] {
        for (tanks, came) in tanks.iter_mut().zip(self.refuel.came) {
            let mut rest = came;
            let order: [usize; 3] = if came > 0.0 { [2, 1, 0] } else { [0, 1, 2] };
            for i in order {
                let before = tanks[i];
                tanks[i] = (before + rest).clamp(0.0, before.max(TANKS[i]));
                rest -= tanks[i] - before;
            }
        }
        tanks
    }

    /// Whether fuel comes or goes by the refuelling valves, from wing to wing or through a leak.
    pub fn refuelling(&self) -> bool {
        self.refuel.came != [0.0; 2]
    }
}
