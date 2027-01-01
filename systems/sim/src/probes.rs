//! Blocked pitot probes and static ports (issue #40). The simulator's own air stays as it is: what the instruments
//! behind each probe show is written beside it, for the screens to take while `DO328_ADS_<side>_BLOCKED` is not 0.
//! 1 is the probe, 2 the port, 3 both. The left probe is air data computer 1's, the right one 2's, and the standby
//! instrument has the third.
use do328_core::faults::{Fault, Faults};
use do328_core::probes::Probe;

use crate::vars::{Given, Own, Vars};

const SIDES: [(&str, Fault, Fault); 3] = [
    ("LH", Fault::PitotBlocked1, Fault::StaticBlocked1),
    ("RH", Fault::PitotBlocked2, Fault::StaticBlocked2),
    ("STBY", Fault::PitotBlockedStandby, Fault::StaticBlockedStandby),
];

/// The link.
pub struct Probes {
    knots: Option<Given>,
    feet: Option<Given>,
    each: [(Probe, [Own; 4]); 3],
}

impl Probes {
    /// Finds the variables.
    pub fn new(vars: &mut impl Vars) -> Self {
        Probes {
            knots: vars.given("AIRSPEED INDICATED", "knots", None),
            feet: vars.given("PRESSURE ALTITUDE", "feet", None),
            each: SIDES.map(|(side, ..)| {
                let writes =
                    ["BLOCKED", "IAS", "MACH", "OFF"].map(|what| vars.own(&format!("DO328_ADS_{side}_{what}")));
                (Probe::default(), writes)
            }),
        }
    }

    /// Works out what each shows.
    pub fn send(&mut self, vars: &mut impl Vars, faults: Faults) {
        let (Some(knots), Some(feet)) = (self.knots, self.feet) else { return };
        let (knots, feet) = (vars.given_value(knots), vars.given_value(feet));
        for ((probe, writes), (_, pitot, port)) in self.each.iter_mut().zip(SIDES) {
            let (pitot, port) = (faults.has(pitot), faults.has(port));
            let shown = probe.step(pitot, port, knots, feet);
            let blocked = f64::from(u8::from(pitot) + 2 * u8::from(port));
            for (&own, value) in writes.iter().zip([blocked, shown.ias, shown.mach, shown.off]) {
                vars.set_own(own, value);
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use crate::Running;
    use crate::vars::Fake;

    #[test]
    fn a_blocked_side_keeps_what_it_had() {
        let mut sim = Fake::default();
        sim.given.insert("AIRSPEED INDICATED".into(), 200.0);
        sim.given.insert("PRESSURE ALTITUDE".into(), 10_000.0);
        sim.own.insert("DO328_FAIL_STATIC_LH".into(), 1.0);
        sim.own.insert("DO328_FAIL_PITOT_STBY".into(), 2.0);
        let mut running = Running::new(&mut sim);
        running.update(&mut sim, 0.05);
        sim.given.insert("PRESSURE ALTITUDE".into(), 12_000.0);
        running.update(&mut sim, 0.05);
        let read = |name: &str| sim.own[&format!("DO328_ADS_{name}")];
        assert_eq!([read("LH_BLOCKED"), read("RH_BLOCKED"), read("STBY_BLOCKED")], [2.0, 0.0, 1.0]);
        assert_eq!(read("LH_OFF"), -2_000.0, "the left altimeter still shows 10,000 ft");
        assert_eq!((read("RH_OFF"), read("STBY_OFF")), (0.0, 0.0));
        assert!((read("RH_IAS") - 200.0).abs() < 0.01, "the other side is right");
        assert!(read("LH_IAS") < 170.0 && read("STBY_IAS") > 240.0);
    }
}
