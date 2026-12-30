//! The circuit breakers that the pilots can reach: the ceiling (rows A to E) and the walls beside the seats (F to R).
//! The bus of each is from the list in the operating manual, volume 2, PDF pages 288 to 296. Its amperes are from the
//! drawings of the panels, pages 231 to 235; the list has others for A8 (5), E28 (5) and G6 (3). Rows S to Z
//! stand behind the seats, where the 3D model has no single breakers.
use std::collections::BTreeSet;
use std::sync::LazyLock;

use super::{BUSES, Bus, loads};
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
    (Bus::Bus2, "A27:15 A28:15 B27:10 B28:1 C27:1 C28:5 D27:3 D28:20"),
    (Bus::Extra1,
     "F1:5 F2:5 F5:7.5 F6:1 F7:3 G6:1 G9:2 I1:3 I2:2 K1:5 K2:7.5 K3:3 K4:10 K5:3 K6:15 K7:15 K8:3 K9:3 L1:10 L2:2 \
      L3:1 L5:2"),
    (Bus::Extra2,
     "M7:3 M9:15 N1:1 N2:1 N3:1 N5:3 N8:20 N9:3 O2:2 O4:2 P1:5 P2:2 P3:2 P5:2 Q1:5 Q3:7.5 Q4:10 Q5:3 Q6:3 Q7:3 Q9:15 \
      R1:1 R2:2 R3:1 R4:3 R5:2 R6:3 R7:15 R8:10 R9:10"),
];

/// Those of inverter 1 and 2.
pub const INVERTER: [&str; 2] = ["A22", "M9"];
/// That of the second generator's control unit, which hangs on the other side's bus. Unit 1's is behind the seats.
pub const REGULATOR_2: &str = "A6";
/// Those of the bars in the buttons: DC TIE, and both of NON ESS.
pub const TIE_BARS: &str = "A20";
/// See [`TIE_BARS`].
pub const EXTRA_BARS: [&str; 2] = ["F7", "M7"];
/// Those that feed a small bus: from which bus, to which.
const FEEDERS: [(&str, Bus, Bus); 2] = [("A5", Bus::Bus1, Bus::Emergency), ("A18", Bus::Essential, Bus::Backup)];
/// The hydraulic sub-bus takes the essential bus, or else bus 1.
const HYDRAULIC: [(&str, Bus); 2] = [("D10", Bus::Essential), ("D8", Bus::Bus1)];

/// One breaker.
#[derive(Debug)]
pub struct Breaker {
    /// Its row and number, as "A5".
    pub place: &'static str,
    /// The bus it hangs on.
    pub bus: Bus,
    /// The amperes at which it opens.
    pub size: f64,
}

/// All of them.
pub static ALL: LazyLock<Vec<Breaker>> = LazyLock::new(|| {
    let read = |(bus, list): (Bus, &'static str)| {
        list.split_whitespace().filter_map(move |entry| {
            let (place, size) = entry.split_once(':')?;
            Some(Breaker { place, bus, size: size.parse().ok()? })
        })
    };
    TABLE.into_iter().flat_map(read).collect()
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

/// Puts on the buses what flows through the breakers that are in, and what hangs behind the seats.
pub(super) fn load(net: &mut Network<BUSES>, pulled: &Pulled) {
    // what these carry is counted where it is used
    let passes = |place| {
        INVERTER.contains(&place) || FEEDERS.iter().any(|f| f.0 == place) || HYDRAULIC.iter().any(|h| h.0 == place)
    };
    let mut sizes = [0.0; BUSES];
    loads::BEHIND.into_iter().for_each(|(bus, size)| sizes[bus as usize] += size);
    for breaker in ALL.iter().filter(|breaker| !pulled.has(breaker.place) && !passes(breaker.place)) {
        sizes[breaker.bus as usize] += breaker.size;
    }
    for (bus, size) in sizes.into_iter().enumerate().filter(|&(_, size)| size > 0.0) {
        net.load(bus, size * loads::USED, loads::AT);
    }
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
