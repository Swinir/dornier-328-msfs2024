//! The circuit breakers of the cockpit: the ceiling (rows A to E), the walls beside the seats (F to R) and the panel
//! behind the first officer's seat (S to Z).
//! The bus of each is from the list in the operating manual, volume 2, PDF pages 280 and 288 to 296. Its amperes are
//! from the drawings of the panels, pages 231 to 236; the list has others for A8 (5), E28 (5) and G6 (3). The drawing
//! of rows U to Z has bus 2 under all of them, the list has X2 and X4 on non essential bus 2. The list leaves out the
//! auxiliary power unit, row Y, and gives U3 no amperes: both are as drawn.
//!
//! Some carry their load and do nothing else, since we do not simulate what they feed. Of rows S to Z these are S5
//! and U3 (ground proximity warning), S7 (traffic warning), T5, T6 and U5 (recorders and their accelerometer), U2 (the
//! first officer's audio panel), V8 (a proximity switch whose use is not in our sources), Z4 (water and waste) and Z8
//! (smoke in the lavatory). T7, for the head-up display, is closed by a cap.
use std::collections::BTreeSet;
use std::sync::LazyLock;

use super::{BUSES, Bus, ac, loads};
use crate::network::Network;

/// By bus: the place as the manual writes it, and the amperes at which it opens.
#[rustfmt::skip]
const TABLE: [(Bus, &str); 6] = [
    (Bus::Emergency, "A1:2 A2:2 A3:2 A4:1"),
    (Bus::Bus1,
     "A5:15 A6:10 A7:5 A8:1 B1:10 B2:2 B3:2 B4:5 B5:5 B6:3 B7:3 C1:3 C2:3 C3:5 C4:5 C5:7.5 C6:3 C7:3 C8:3 D1:3 D2:20 \
      D3:15 D5:3 D6:3 D7:3 D8:7.5 E1:5 E2:2 E5:3 E6:2 E7:10 E8:2 E25:2"),
    (Bus::Essential,
     "A9:1 A10:1 A11:15 A12:15 A13:15 A14:10 A15:1 A16:3 A17:1 A18:15 A19:3 A20:3 A21:7.5 A22:15 A23:5 A24:5 \
      A25:5 B9:3 B10:3 B11:3 B12:5 B14:7.5 B18:2 B19:1 B20:5 B21:2 B22:5 B23:10 B25:7.5 B26:2 C9:3 C10:3 C11:3 C13:3 \
      C14:15 C15:2 C16:1 C17:3 C18:3 C19:3 C20:2 C21:3 C22:3 C23:1 C24:2 C25:15 C26:3 D9:3 D10:7.5 D11:3 D12:3 D13:1 \
      D14:3 D15:3 D16:5 D17:5 D18:5 D19:5 D20:5 D21:3 D22:3 D23:1 D24:3 D25:3 D26:1 E3:2 E4:2 E9:2 E10:2 E11:10 \
      E12:2 E13:10 E14:2 E15:1 E16:2 E17:1 E18:2 E19:2 E20:2 E21:5 E22:5 E23:15 E24:2 E27:2 E28:2"),
    (Bus::Bus2,
     "A27:15 A28:15 B27:10 B28:1 C27:1 C28:5 D27:3 D28:20 U1:5 U2:2 U3:1 U5:1 V1:3 V2:5 V3:10 V4:5 V5:15 V7:5 V8:5 \
      W1:3 W3:5 W5:2 W6:10 W7:10 W8:2 X1:2 X3:2 X5:5 X6:3 Y1:3 Y2:10 Y3:10 Y4:5 Y5:2 Y6:1 Z1:5 Z2:10 Z4:3 Z6:3 Z8:1"),
    (Bus::Extra1,
     "F1:5 F2:5 F5:7.5 F6:1 F7:3 G6:1 G9:2 I1:3 I2:2 K1:5 K2:7.5 K3:3 K4:10 K5:3 K6:15 K7:15 K8:3 K9:3 L1:10 L2:2 \
      L3:1 L5:2"),
    (Bus::Extra2,
     "M7:3 M9:15 N1:1 N2:1 N3:1 N5:3 N8:20 N9:3 O2:2 O4:2 P1:5 P2:2 P3:2 P5:2 Q1:5 Q3:7.5 Q4:10 Q5:3 Q6:3 Q7:3 Q9:15 \
      R1:1 R2:2 R3:1 R4:3 R5:2 R6:3 R7:15 R8:10 R9:10 X2:2 X4:2"),
];
/// The same behind each inverter: places 1 to 4 have 26 V, 5 to 8 have 115 V, as drawn on page 236. The list has S5 and
/// S7 at 26 V.
const INVERTED: [&str; 2] = ["S1:1 S2:1 S5:1 S7:2", "T1:1 T2:1 T5:1 T6:1"];
/// The row of the auxiliary power unit, which takes nothing while it is off.
const UNIT: char = 'Y';

/// Those of inverter 1 and 2.
pub const INVERTER: [&str; 2] = ["A22", "M9"];
/// Those of the control units of generator 1 and 2, each on the other side's bus.
pub const REGULATORS: [&str; 2] = ["Z2", "A6"];
/// Those of the auxiliary power unit's generator control unit and of its starter.
pub const UNIT_REGULATOR: &str = "Y3";
/// See [`UNIT_REGULATOR`].
pub const UNIT_START: &str = "Y1";
/// That of the control of the ground unit for alternating current.
pub const EXTERNAL_AC: &str = "Z1";
/// Those of the bars in the buttons: DC TIE, and both of NON ESS.
pub const TIE_BARS: &str = "A20";
/// See [`TIE_BARS`].
pub const EXTRA_BARS: [&str; 2] = ["F7", "M7"];
/// Those that feed a small bus: from which bus, to which.
const FEEDERS: [(&str, Bus, Bus); 2] = [("A5", Bus::Bus1, Bus::Emergency), ("A18", Bus::Essential, Bus::Backup)];
/// The hydraulic sub-bus takes the essential bus, or else bus 1.
const HYDRAULIC: [(&str, Bus); 2] = [("D10", Bus::Essential), ("D8", Bus::Bus1)];

/// Where a breaker gets its power.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Line {
    /// Direct current.
    Direct(Bus),
    /// The buses of inverter 1 or 2: 0 or 1.
    Inverter(usize),
}

/// One breaker.
#[derive(Debug)]
pub struct Breaker {
    /// Its row and number, as "A5".
    pub place: &'static str,
    /// What it hangs on.
    pub line: Line,
    /// The amperes at which it opens.
    pub size: f64,
}

/// All of them.
pub static ALL: LazyLock<Vec<Breaker>> = LazyLock::new(|| {
    let read = |(line, list): (Line, &'static str)| {
        list.split_whitespace().filter_map(move |entry| {
            let (place, size) = entry.split_once(':')?;
            Some(Breaker { place, line, size: size.parse().ok()? })
        })
    };
    let direct = TABLE.into_iter().map(|(bus, list)| (Line::Direct(bus), list));
    let inverted = INVERTED.into_iter().enumerate().map(|(i, list)| (Line::Inverter(i), list));
    direct.chain(inverted).flat_map(read).collect()
});

/// Those that are pulled.
#[derive(Debug, Default, Clone)]
pub struct Pulled(BTreeSet<&'static str>);

impl Pulled {
    /// Whether this one is out.
    pub fn has(&self, place: &str) -> bool {
        self.0.contains(place)
    }

    /// Pulls one.
    pub fn pull(&mut self, place: &'static str) {
        self.0.insert(place);
    }
}

impl FromIterator<&'static str> for Pulled {
    fn from_iter<T: IntoIterator<Item = &'static str>>(places: T) -> Self {
        Pulled(places.into_iter().collect())
    }
}

/// Puts on the buses what flows through the breakers that are in. `unit`: the auxiliary power unit is on.
pub(super) fn load(net: &mut Network<BUSES>, pulled: &Pulled, unit: bool) {
    // what these carry is counted where it is used
    let passes = |place| {
        INVERTER.contains(&place)
            || FEEDERS.iter().any(|f| f.0 == place)
            || HYDRAULIC.iter().any(|h| h.0 == place)
            || !unit && place.starts_with(UNIT)
    };
    let mut sizes = [0.0; BUSES];
    for breaker in ALL.iter().filter(|breaker| !pulled.has(breaker.place) && !passes(breaker.place)) {
        if let Line::Direct(bus) = breaker.line {
            sizes[bus as usize] += breaker.size * loads::used(bus);
        }
    }
    for (bus, size) in sizes.into_iter().enumerate().filter(|&(_, size)| size > 0.0) {
        net.load(bus, size, loads::AT);
    }
}

/// The amperes at 28 V that flow behind each inverter through the breakers that are in.
pub(super) fn inverted(pulled: &Pulled) -> [f64; 2] {
    let watts = |one: &Breaker| one.size * if one.place[1..] < *"5" { ac::LOW } else { ac::MAINS };
    [0, 1].map(|i| {
        let mine = ALL.iter().filter(|one| one.line == Line::Inverter(i) && !pulled.has(one.place));
        mine.map(watts).sum::<f64>() * loads::INVERTED / loads::AT
    })
}

/// Joins the small buses to those that feed them.
pub(super) fn small_buses(net: &mut Network<BUSES>, pulled: &Pulled, live: impl Fn(Bus) -> bool) {
    for (_, from, to) in FEEDERS.into_iter().filter(|feeder| !pulled.has(feeder.0)) {
        net.diode(from as usize, to as usize, loads::WIRE);
    }
    if let Some(from) = hydraulic(pulled, live) {
        net.diode(from as usize, Bus::Hydraulic as usize, loads::WIRE);
    }
}

/// The bus that the hydraulic sub-bus hangs on. None while both of its breakers are out.
pub fn hydraulic(pulled: &Pulled, live: impl Fn(Bus) -> bool) -> Option<Bus> {
    let mut ways = HYDRAULIC.into_iter().filter(|way| !pulled.has(way.0));
    ways.clone().find(|way| live(way.1)).or(ways.next_back()).map(|way| way.1)
}
