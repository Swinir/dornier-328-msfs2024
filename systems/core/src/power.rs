//! What the electrics give to the other systems: whether a consumer has power behind its circuit breaker.
use crate::electrics::Electrics;
use crate::electrics::breakers::{self, Line, Pulled};

/// Volts under which an alternating current bus counts as failed: the limit of the page on the screen, AOM volume 2,
/// PDF page 241.
const LEAST: f64 = 98.0;

/// Volts under which a screen or a radio goes dark. Estimate: the start of the second engine takes a bus down to 14 V,
/// and they live through that. avionics/src/kit/supply.ts has the same.
pub const DARK: f64 = 12.0;

/// The buses and the breakers now.
#[derive(Clone, Copy)]
pub struct Power<'a> {
    /// The electrics after their step.
    pub electrics: &'a Electrics,
    /// The breakers that are out.
    pub pulled: &'a Pulled,
}

impl Power<'_> {
    /// Whether the breaker at this place, "E14", is in and its bus alive. An unknown place has no power.
    pub fn fed(&self, place: &str) -> bool {
        let breaker = breakers::ALL.iter().find(|breaker| breaker.place == place);
        let live = |line| match line {
            Line::Direct(bus) => self.electrics.live(bus),
            Line::Inverter(i) => self.electrics.ac.inverted[i] > LEAST,
        };
        breaker.is_some_and(|breaker| live(breaker.line)) && !self.pulled.has(place)
    }

    /// The same for a screen or a radio on a direct current bus, which lives down to [`DARK`].
    pub fn lit(&self, place: &str) -> bool {
        let breaker = breakers::ALL.iter().find(|breaker| breaker.place == place);
        breaker.is_some_and(|breaker| match breaker.line {
            Line::Direct(bus) => self.electrics.at(bus) >= DARK && !self.pulled.has(place),
            Line::Inverter(_) => false,
        })
    }

    /// Whether an alternating current bus, 0 or 1, can feed the heaters.
    pub fn heat(&self, side: usize) -> bool {
        self.electrics.ac.buses[side] > LEAST
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::electrics::Bus;

    #[test]
    fn a_consumer_needs_its_bus_and_its_breaker() {
        let (mut electrics, mut pulled) = (Electrics::default(), Pulled::default());
        assert!(!Power { electrics: &electrics, pulled: &pulled }.fed("E14"));
        electrics.volts[Bus::Essential as usize] = 28.0;
        electrics.ac.buses[1] = 115.0;
        let power = Power { electrics: &electrics, pulled: &pulled };
        assert!(power.fed("E14") && !power.fed("E1") && !power.fed("W5") && !power.fed("Z9"));
        assert!(power.heat(1) && !power.heat(0));
        electrics.ac.inverted[0] = 115.0;
        pulled.pull("E14");
        let power = Power { electrics: &electrics, pulled: &pulled };
        assert!(!power.fed("E14") && power.fed("S7") && !power.fed("T6"), "row S hangs on inverter 1, T on 2");
        pulled.pull("S7");
        assert!(!Power { electrics: &electrics, pulled: &pulled }.fed("S7"));
        electrics.volts[Bus::Essential as usize] = 14.0;
        let power = Power { electrics: &electrics, pulled: &pulled };
        assert!(power.lit("B23") && !power.fed("B23") && !power.lit("E14") && !power.lit("S1"), "an engine starts");
    }
}
