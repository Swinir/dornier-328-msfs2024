//! What the fuel system tells the crew: the words in the buttons of the FUEL panel and the conditions of the messages.
//! AOM volume 2, PDF pages 369 to 376. When a message is held back is up to the screens.
use super::{ELECTRIC_LEAST, Fuel, Inputs, JET_LEAST, LOW_INLET, WAIT};

/// Pounds in a feeder tank under which FEED TANK LOW comes.
const FEEDER_LOW: f64 = 170.0;
/// Seconds that a low level has to last.
pub(super) const LEVEL_WAIT: f64 = 10.0;

/// Each true when lit or told, left side first.
#[derive(Debug, Default, Clone, PartialEq, Eq)]
pub struct Signals {
    /// FAIL in ELPMP: it is to run and has no pressure.
    pub electric_fail: [bool; 2],
    /// FAIL in ELPMP AUTO: the pump is needed and AUTO does not bring it.
    pub automatic_fail: [bool; 2],
    /// FAIL in JETPMP: it is on and has no pressure.
    pub jet_fail: [bool; 2],
    /// The electric pump has pressure on the side that is fed by the other.
    pub electric_on: [bool; 2],
    /// The jet pump has.
    pub jet_on: [bool; 2],
    /// The electric pump has pressure though nobody asks for it: AOM volume 2, PDF page 373.
    pub electric_stays: [bool; 2],
    /// The jet pump has it though its button is off.
    pub jet_stays: [bool; 2],
    /// The crossfeed valve is not quite closed.
    pub crossfeed_open: bool,
    /// It has not done as it was told.
    pub crossfeed_fail: bool,
    /// The engine's inlet has too little pressure.
    pub pressure_low: [bool; 2],
    /// The shut-off valve is quite open.
    pub shut_off_open: [bool; 2],
    /// It has not done as it was told.
    pub shut_off_fail: [bool; 2],
    /// Little fuel in the wing.
    pub level_low: [bool; 2],
    /// Little fuel in the feeder tank.
    pub feeder_low: [bool; 2],
    /// The low level sensors do not answer.
    pub low_fail: [bool; 2],
    /// VMO and MMO are lower: neither the low level sensors nor the feeder tank of a side can be relied on. QRH, PDF
    /// page 153.
    pub slow: bool,
    /// The gauges do not answer.
    pub quantity_fail: [bool; 2],
    /// One of a gauge's sensors is broken: the figure is less exact.
    pub quantity_inexact: [bool; 2],
    /// There is water or mud in the wing's fuel: AOM volume 2, PDF page 374.
    pub dirty: [bool; 2],
    /// The test before the start found too little flow from tank to tank.
    pub transfer: [bool; 2],
    /// The engine's high pressure fuel filter is blocked and passed by.
    pub filter: [bool; 2],
    /// Its low pressure filter is blocked: handbook, PDF page 154.
    pub lp_filter: [bool; 2],
    /// The refuelling panel is on, or its valve to the pumps' pipe is not closed.
    pub panel_open: bool,
}

impl Fuel {
    /// What is lit and told now.
    pub fn signals(&self, inputs: &Inputs) -> Signals {
        let side = |test: &dyn Fn(usize) -> bool| [test(0), test(1)];
        let fed = inputs.crossfeed.fed();
        let feeder_low = side(&|i| inputs.tanks[i][2] < FEEDER_LOW);
        let asked = side(&|i| inputs.electric[i] || self.automatic[i]);
        Signals {
            electric_fail: side(&|i| self.no_electric[i] >= WAIT),
            automatic_fail: side(&|i| self.no_automatic[i] >= WAIT),
            jet_fail: side(&|i| self.no_jet[i] >= WAIT),
            electric_on: side(&|i| fed == Some(i) && self.electrics[i] > ELECTRIC_LEAST),
            jet_on: side(&|i| fed == Some(i) && self.jets[i] > JET_LEAST),
            electric_stays: side(&|i| !asked[i] && self.electrics[i] > ELECTRIC_LEAST),
            jet_stays: side(&|i| !inputs.jet[i] && self.jets[i] > JET_LEAST),
            crossfeed_open: self.crossfeed.passes(),
            crossfeed_fail: self.crossfeed.failed(),
            pressure_low: side(&|i| self.inlet[i] < LOW_INLET),
            shut_off_open: side(&|i| self.shut_off[i].open == 1.0),
            shut_off_fail: side(&|i| self.shut_off[i].failed()),
            level_low: side(&|i| self.low[i] >= LEVEL_WAIT),
            feeder_low,
            low_fail: self.broken.low,
            slow: (0..2).any(|i| self.broken.low[i] && feeder_low[i]),
            quantity_fail: self.broken.gauge,
            quantity_inexact: side(&|i| self.broken.sensor[i] && !self.broken.gauge[i]),
            dirty: self.broken.dirty,
            transfer: self.weak,
            filter: self.broken.filter,
            lp_filter: self.broken.lp_filter,
            panel_open: inputs.panel.master || self.refuel.connect.passes(),
        }
    }
}
