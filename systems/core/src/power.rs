//! What the electrics give to the other systems: whether a consumer has power behind its circuit breaker.
use crate::electrics::breakers::{self, Pulled};
use crate::electrics::{Bus, Electrics};

/// Volts under which an alternating current bus counts as failed: the limit of the page on the screen, AOM volume 2,
/// PDF page 241.
const LEAST: f64 = 98.0;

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
        breaker.is_some_and(|breaker| self.electrics.live(breaker.bus)) && !self.pulled.has(place)
    }

    /// Whether a bus is alive: for consumers whose breaker is on the wall behind the seats, which nobody can pull.
    pub fn bus(&self, bus: Bus) -> bool {
        self.electrics.live(bus)
    }

    /// Whether an alternating current bus, 0 or 1, can feed the heaters.
    pub fn heat(&self, side: usize) -> bool {
        self.electrics.ac.buses[side] > LEAST
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_consumer_needs_its_bus_and_its_breaker() {
        let (mut electrics, mut pulled) = (Electrics::default(), Pulled::default());
        assert!(!Power { electrics: &electrics, pulled: &pulled }.fed("E14"));
        electrics.volts[Bus::Essential as usize] = 28.0;
        electrics.ac.buses[1] = 115.0;
        let power = Power { electrics: &electrics, pulled: &pulled };
        assert!(power.fed("E14") && !power.fed("E1") && !power.fed("W5") && power.bus(Bus::Essential));
        assert!(power.heat(1) && !power.heat(0));
        pulled.pull("E14");
        assert!(!Power { electrics: &electrics, pulled: &pulled }.fed("E14"));
    }
}
