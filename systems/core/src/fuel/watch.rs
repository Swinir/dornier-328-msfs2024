//! What the fuel system watches: the pressure switches and level sensors behind AUTO and the warnings, the test before
//! the start, and the temperatures.
use super::signals::LEVEL_WAIT;
use super::{ELECTRIC_LEAST, Fuel, Inputs, JET_LEAST, RUNS};

/// Seconds that the jet pump must have held before AUTO stops the electric one again. Estimate.
const CALM: f64 = 5.0;
/// Seconds that the pumps run before the start until the flow from tank to tank is judged. Estimate.
const TEST: f64 = 10.0;
/// Pounds in the feeder under which that is tested at all: with more there is nothing to see. QRH, PDF page 153.
const TESTS: f64 = 160.0;
/// Pounds in the feeder and in the outer tank under which the level is low, PDF page 375.
const LOW: [f64; 2] = [180.0, 70.0];
/// Seconds after which the fuel in a wing has come two thirds of the way to the air's temperature. Estimate.
const SOAK: f64 = 4500.0;
/// Degrees Celsius that the heater would add if it stayed fully open, and between which it closes. The two limits are
/// from the training manual, chapter 73, page 73-4; the first figure is an estimate that meets the photo of the FUEL
/// page: 30 at the engine with -10 in the tank.
const HEATER: (f64, f64, f64) = (600.0, 10.0, 32.0);
/// Seconds in which the heated fuel follows. Estimate.
const WARMING: f64 = 30.0;

/// How long something has held.
fn held(time: &mut f64, holds: bool, seconds: f64) {
    *time = if holds { *time + seconds } else { 0.0 };
}

impl Fuel {
    /// The pressure switches and level sensors: AUTO and the tests.
    pub(super) fn watch(&mut self, inputs: &Inputs, no_auto: [bool; 2], transfer: [bool; 2], seconds: f64) {
        let fed = inputs.crossfeed.fed();
        for i in [0, 1] {
            let low = inputs.tanks[i][2] < LOW[0] && inputs.tanks[i][1] < LOW[1] && !self.broken.low[i];
            held(&mut self.low[i], low, seconds);
            held(&mut self.calm[i], self.jets[i] >= JET_LEAST, seconds);
            // PDF page 387: for the start, for crossfeed, with little fuel and when the jet pump has failed
            let feeds = fed == Some(1 - i);
            let calm = self.calm[i] >= if self.automatic[i] { CALM } else { seconds };
            let needed = !calm || feeds || self.low[i] >= LEVEL_WAIT;
            let asked = inputs.automatic[i] && fed != Some(i) && needed;
            self.automatic[i] = asked && !no_auto[i];
            held(&mut self.no_automatic[i], asked && no_auto[i], seconds);
            let on = inputs.electric[i] || self.automatic[i];
            held(&mut self.no_electric[i], on && self.electrics[i] < ELECTRIC_LEAST, seconds);
            let jet_on = inputs.jet[i] && fed != Some(i);
            held(&mut self.no_jet[i], jet_on && self.jets[i] < JET_LEAST, seconds);

            let testing = inputs.on_ground
                && inputs.speed[i] < RUNS
                && inputs.tanks[i][2] < TESTS
                && self.electrics[i] > ELECTRIC_LEAST;
            held(&mut self.tested[i], testing, seconds);
            self.weak[i] = transfer[i] && (self.weak[i] || self.tested[i] >= TEST);
        }
    }

    /// The fuel takes the air's temperature in the wings and the heater's on its way to the engine.
    pub(super) fn warm(&mut self, inputs: &Inputs, seconds: f64) {
        for i in [0, 1] {
            if !self.started {
                (self.tank_heat[i], self.feed_heat[i]) = (inputs.outside, inputs.outside);
            }
            self.tank_heat[i] += (inputs.outside - self.tank_heat[i]) * (seconds / SOAK).min(1.0);
            let (gain, cold, warm) = HEATER;
            let tank = self.tank_heat[i];
            // the heater closes from `cold` to `warm`, by the fuel that has come through it
            let slope = gain / (warm - cold);
            let after = if inputs.speed[i] < RUNS { tank } else { tank.max((tank + slope * warm) / (1.0 + slope)) };
            self.feed_heat[i] += (after - self.feed_heat[i]) * (seconds / WARMING).min(1.0);
        }
    }
}
