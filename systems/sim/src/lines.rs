//! The lights that shine on something: the simulator draws them, and each hangs with a line of `systems.cfg` on the one
//! bus that the simulator knows. We open the line while the light's real bus is dead or its breaker pulled.
//! Buses and breakers: AOM volume 2, PDF pages 292 and 293.
use do328_core::electrics::{Bus, Electrics, breakers::Pulled};

use crate::supplies::LEAST;
use crate::vars::{Given, Vars};

/// The ways in which a light can get its power: a bus, and the breakers that must all be in.
type Ways = &'static [(Bus, &'static [&'static str])];

/// The dimmer, for what lights up panels and instruments.
const DIMMER: Ways = &[(Bus::Bus2, &["V5"]), (Bus::Bus1, &["D3"])];

/// The number of the line and the circuit at its end.
const LIGHTS: [(u32, &str, Ways); 13] = [
    (9, "LightNav", &[(Bus::Bus1, &["C7"])]),
    (10, "LightBeacon", &[(Bus::Bus2, &["V1"])]),
    (11, "LightStrobe", &[(Bus::Bus2, &["V2"])]),
    // a small breaker and the one of the lamps: that the light needs both is an estimate
    (12, "LightLandingLeft", &[(Bus::Bus1, &["D1", "D2"])]),
    (13, "LightLandingRight", &[(Bus::Bus2, &["D27", "D28"])]),
    // one circuit for both lamps on the nose leg: supplies.rs says which of them has power
    (14, "LightTaxi", &[(Bus::Extra1, &["K2"]), (Bus::Extra2, &["Q3"])]),
    (15, "LightWing", &[(Bus::Bus2, &["V3"])]),
    (16, "LightLogo", &[(Bus::Extra2, &["Q4"])]),
    // one circuit for all of the cabin: it goes dark together
    (17, "LightCabin", &[(Bus::Extra1, &["K6"]), (Bus::Extra1, &["K7"])]),
    (18, "LightDome", &[(Bus::Bus2, &["V4"])]),
    (19, "LightPanel", DIMMER),
    (20, "LightFlood", DIMMER),
    (21, "LightPedestal", DIMMER),
];

/// Steps to wait for the simulator to do what it was told, before it is told again.
pub const PATIENCE: u32 = 20;

/// A line of the simulator's that we open and close: whether it is closed, and how long to wait yet.
pub struct Switched {
    line: u32,
    closed: Option<Given>,
    wait: u32,
}

impl Switched {
    /// Finds it by its number in `systems.cfg`.
    pub fn new(vars: &mut impl Vars, line: u32) -> Self {
        Switched { line, closed: vars.given("LINE CONNECTION ON", "bool", Some(line)), wait: 0 }
    }

    /// Tells the simulator if the line is not as it should be.
    pub fn send(&mut self, vars: &mut impl Vars, wanted: bool, steps: u32) {
        let Some(closed) = self.closed else { return };
        self.wait = self.wait.saturating_sub(steps);
        if self.wait == 0 && wanted != (vars.given_value(closed) > 0.5) {
            vars.connect(self.line, wanted);
            self.wait = PATIENCE;
        }
    }
}

/// The lines of the lights.
pub struct Lines([Switched; LIGHTS.len()]);

impl Lines {
    /// Finds them.
    pub fn new(vars: &mut impl Vars) -> Self {
        Lines(LIGHTS.map(|(line, ..)| Switched::new(vars, line)))
    }

    /// Opens and closes those that are not as they should be.
    pub fn send(&mut self, vars: &mut impl Vars, now: &Electrics, pulled: &Pulled, steps: u32) {
        for ((_, _, ways), line) in LIGHTS.into_iter().zip(&mut self.0) {
            let fed = ways
                .iter()
                .any(|&(bus, breakers)| now.at(bus) >= LEAST && !breakers.iter().any(|breaker| pulled.has(breaker)));
            line.send(vars, fed, steps);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::vars::Fake;
    use do328_core::electrics::breakers::{ALL, Line};

    #[test]
    fn each_breaker_hangs_on_the_bus_it_is_said_to() {
        for (_, name, ways) in LIGHTS {
            for (bus, places) in ways {
                for place in *places {
                    let breaker = ALL.iter().find(|breaker| breaker.place == *place).expect(place);
                    assert_eq!(breaker.line, Line::Direct(*bus), "{name}: {place}");
                }
            }
        }
    }
    /// The lines closed after a second with these buses alive and these breakers out.
    fn closed(sim: &mut Fake, lines: &mut Lines, alive: &[Bus], out: &[&'static str]) -> Vec<u32> {
        let mut now = Electrics::default();
        alive.iter().for_each(|&bus| now.volts[bus as usize] = 28.0);
        let pulled = out.iter().copied().collect();
        (0..=PATIENCE).for_each(|_| lines.send(sim, &now, &pulled, 1));
        LIGHTS.iter().map(|light| light.0).filter(|n| sim.given[&format!("LINE CONNECTION ON:{n}")] > 0.5).collect()
    }

    #[test]
    fn a_light_goes_with_its_bus_and_its_breakers() {
        let mut sim = Fake::default();
        sim.given.extend(LIGHTS.map(|(line, ..)| (format!("LINE CONNECTION ON:{line}"), 1.0)));
        let mut lines = Lines::new(&mut sim);
        let all = [Bus::Bus1, Bus::Bus2, Bus::Extra1, Bus::Extra2];
        assert_eq!(closed(&mut sim, &mut lines, &all, &[]), (9..=21).collect::<Vec<_>>());
        assert_eq!(sim.told, 0, "what is right is left alone");
        assert_eq!(closed(&mut sim, &mut lines, &[], &[]), []);
        assert_eq!(sim.told, 13, "each is told once");
        assert_eq!(closed(&mut sim, &mut lines, &[Bus::Bus1], &[]), [9, 12, 19, 20, 21]);
        assert_eq!(closed(&mut sim, &mut lines, &[Bus::Bus1], &["D1", "D3"]), [9]);
        assert_eq!(closed(&mut sim, &mut lines, &[Bus::Extra1], &["K2", "K6"]), [17]);
        assert_eq!(closed(&mut sim, &mut lines, &[Bus::Bus2], &["V1", "V3", "V5"]), [11, 13, 18], "one breaker each");
    }

    #[test]
    fn a_simulator_that_does_not_obey_is_told_once_a_second() {
        let mut sim = Fake::default();
        sim.given.insert("LINE CONNECTION ON:9".into(), 1.0);
        let mut lines = Lines::new(&mut sim);
        for _ in 0..PATIENCE * 3 {
            lines.send(&mut sim, &Electrics::default(), &Pulled::default(), 1);
            sim.given.insert("LINE CONNECTION ON:9".into(), 1.0);
        }
        assert_eq!(sim.told, 3);
    }
}
