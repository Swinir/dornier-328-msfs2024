//! What the fuel system is told: the switches, the tanks and the engines, and which of its parts have power.
use super::refuel::Panel;
use crate::electrics::breakers::Pulled;
use crate::electrics::{Bus, Electrics};

/// The X-FEED selector: the engine named takes its fuel from the other side's tanks. AOM volume 2, PDF page 370.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub enum Crossfeed {
    /// The left engine from the right tanks.
    Left,
    /// Each engine from its own side.
    #[default]
    Off,
    /// The right engine from the left tanks.
    Right,
}

impl Crossfeed {
    /// The side whose engine is fed by the other: 0 is left.
    pub fn fed(self) -> Option<usize> {
        match self {
            Crossfeed::Left => Some(0),
            Crossfeed::Off => None,
            Crossfeed::Right => Some(1),
        }
    }
}

/// The switches, and what the fuel feels of the rest of the aircraft. A button is true when it is in, left side first.
#[derive(Debug, Default, Clone)]
pub struct Inputs {
    /// Pounds of usable fuel in the inner, the outer and the feeder tank of each side. The simulator keeps the fuel.
    pub tanks: [[f64; 3]; 2],
    /// Percent of the gas generator's speed, NH: it drives the pump that gives the jet pumps their stream.
    pub speed: [f64; 2],
    /// Pounds an hour that each engine burns.
    pub flow: [f64; 2],
    /// Pounds an hour that the auxiliary power unit burns. It has its fuel from the right side: AOM volume 1, PDF pages
    /// 127 and 178.
    pub unit: f64,
    /// Each engine is to have fuel: its condition lever is off FUEL OFF. The engine control owns the lever's meaning.
    pub wanted: [bool; 2],
    /// The fire button closes the shut-off valve.
    pub fire: [bool; 2],
    /// ELPMP: the electric pump on by hand.
    pub electric: [bool; 2],
    /// ELPMP AUTO.
    pub automatic: [bool; 2],
    /// JETPMP.
    pub jet: [bool; 2],
    /// X-FEED.
    pub crossfeed: Crossfeed,
    /// Pounds left of what the crew entered by hand on the FUEL page, if it did.
    pub counted: [Option<f64>; 2],
    /// The aircraft stands on its wheels.
    pub on_ground: bool,
    /// Degrees Celsius of the air at the wings.
    pub outside: f64,
    /// The refuelling panel.
    pub panel: Panel,
}

/// Which parts have power.
#[derive(Debug, Default, Clone, PartialEq, Eq)]
pub struct Supply {
    /// The electric pumps.
    pub electric: [bool; 2],
    /// The valves that stop the jet pumps' stream.
    pub motive: [bool; 2],
    /// The motors of the shut-off valves, for the condition levers.
    pub shut_off: [bool; 2],
    /// The same motors, for the fire buttons, from the hot buses: AOM volume 2, PDF page 388. That battery 1 has the left
    /// one is an estimate.
    pub hot: [bool; 2],
    /// The crossfeed valve's motor, by the side selected.
    pub crossfeed: [bool; 2],
    /// The refuelling panel and valves.
    pub refuel: [bool; 2],
}

/// Left and right breaker of each part, all on the essential bus. AOM volume 2, PDF pages 291 to 293.
const ELECTRIC: [&str; 2] = ["C14", "C25"];
const MOTIVE: [&str; 2] = ["C15", "C24"];
const SHUT_OFF: [&str; 2] = ["C16", "C23"];
const CROSSFEED: [&str; 2] = ["C13", "C26"];
/// Those of the refuelling valves, on bus 2 and 1.
const REFUEL: [&str; 2] = ["Z6", "C1"];

impl Supply {
    /// Everything has power.
    pub const ALL: Supply = Supply {
        electric: [true; 2],
        motive: [true; 2],
        shut_off: [true; 2],
        hot: [true; 2],
        crossfeed: [true; 2],
        refuel: [true; 2],
    };

    /// By the buses and the breakers that are out.
    pub fn of(electrics: &Electrics, pulled: &Pulled) -> Supply {
        let fed = |places: [&str; 2]| places.map(|place| electrics.live(Bus::Essential) && !pulled.has(place));
        Supply {
            electric: fed(ELECTRIC),
            motive: fed(MOTIVE),
            shut_off: fed(SHUT_OFF),
            hot: [Bus::Hot1, Bus::Hot2].map(|bus| electrics.live(bus)),
            crossfeed: fed(CROSSFEED),
            refuel: [(Bus::Bus2, REFUEL[0]), (Bus::Bus1, REFUEL[1])]
                .map(|(bus, place)| electrics.live(bus) && !pulled.has(place)),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::electrics::breakers::{ALL, Line};

    #[test]
    fn every_breaker_is_in_the_list_on_its_bus() {
        let bus = |place: &str| ALL.iter().find(|one| one.place == place).map(|one| one.line);
        for place in [ELECTRIC, MOTIVE, SHUT_OFF, CROSSFEED].concat() {
            assert_eq!(bus(place), Some(Line::Direct(Bus::Essential)), "{place}");
        }
        assert_eq!(REFUEL.map(bus), [Bus::Bus2, Bus::Bus1].map(|bus| Some(Line::Direct(bus))));
    }

    #[test]
    fn a_dead_bus_or_a_pulled_breaker_takes_the_power() {
        let mut electrics = Electrics::default();
        assert_eq!(Supply::of(&electrics, &Pulled::default()), Supply::default());
        for bus in [Bus::Hot1, Bus::Hot2, Bus::Essential, Bus::Bus1, Bus::Bus2] {
            electrics.volts[bus as usize] = 28.0;
        }
        assert_eq!(Supply::of(&electrics, &Pulled::default()), Supply::ALL);
        let out = Supply::of(&electrics, &["C14", "C26", "Z6"].into_iter().collect());
        let left = Supply { electric: [false, true], crossfeed: [true, false], refuel: [false, true], ..Supply::ALL };
        assert_eq!(out, left);
    }
}
