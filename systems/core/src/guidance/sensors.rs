//! Which attitude units, air data computers and radio altimeters tell the computer something, and whose values each
//! PFD shows. Supplies, failures and the knobs of the reversionary panel are those of `avionics/src/kit/health.ts`.
use crate::faults::{Fault, Faults};
use crate::power::Power;

/// What a unit that has failed in this way adds to the truth: knots, feet, degrees of heading. The same as in
/// `avionics/src/kit/apart.ts`, so that the guidance flies what the PFD shows.
pub const WRONG: (f64, f64, f64) = (28.0, 320.0, 15.0);

/// What the sensors do.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Sensors {
    /// Attitude and heading unit 1 and 2 give nothing.
    pub no_attitude: [bool; 2],
    /// The same for the air data computers.
    pub no_air: [bool; 2],
    /// No radio altimeter works.
    pub no_height: bool,
    /// The attitude unit, 0 or 1, that the left and the right PFD show.
    pub attitude: [usize; 2],
    /// The same for the air data.
    pub air: [usize; 2],
    /// Units that answer, but wrongly.
    pub wrong_attitude: [bool; 2],
    /// See [`Sensors::wrong_attitude`].
    pub wrong_air: [bool; 2],
}

impl Default for Sensors {
    /// All work, and each pilot has his own.
    fn default() -> Self {
        Sensors {
            no_attitude: [false; 2],
            no_air: [false; 2],
            no_height: false,
            attitude: [0, 1],
            air: [0, 1],
            wrong_attitude: [false; 2],
            wrong_air: [false; 2],
        }
    }
}

impl Sensors {
    /// `knobs` are those for attitude and for air data: 0 for unit 1, 1 for NORM, 2 for unit 2.
    pub fn find(power: Power, faults: Faults, knobs: [f64; 2]) -> Self {
        // an attitude unit lives on either of its two supplies, as the first radio altimeter does
        let gives = |places: &[&str], fault| places.iter().any(|place| power.lit(place)) && !faults.has(fault);
        let from = |knob: f64| match knob {
            _ if faults.has(Fault::Reversion) => [0, 1],
            ..0.5 => [0, 0],
            1.5.. => [1, 1],
            _ => [0, 1],
        };
        Sensors {
            no_attitude: [!gives(&["F1", "A25"], Fault::Attitude1), !gives(&["C28", "F2"], Fault::Attitude2)],
            no_air: [!gives(&["A15"], Fault::AirData1), !gives(&["B28"], Fault::AirData2)],
            no_height: !gives(&["B18", "G9"], Fault::RadioAltimeter1) && !gives(&["P5"], Fault::RadioAltimeter2),
            attitude: from(knobs[0]),
            air: from(knobs[1]),
            wrong_attitude: [Fault::AttitudeWrong1, Fault::AttitudeWrong2].map(|fault| faults.has(fault)),
            wrong_air: [Fault::AirDataWrong1, Fault::AirDataWrong2].map(|fault| faults.has(fault)),
        }
    }

    /// The PFD of this side has no attitude and no heading.
    pub fn attitude_lost(&self, side: usize) -> bool {
        self.no_attitude[self.attitude[side]]
    }

    /// The PFD of this side has no speed and no altitude.
    pub fn air_lost(&self, side: usize) -> bool {
        self.no_air[self.air[side]]
    }

    /// Autopilot and yaw damper live on either attitude unit (jet, page 8): without both they cannot fly.
    pub fn blind(&self) -> bool {
        self.no_attitude == [true; 2]
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::electrics::Electrics;
    use crate::electrics::breakers::Pulled;

    fn found(pulled: &[&'static str], failed: &[Fault], knobs: [f64; 2]) -> Sensors {
        let mut electrics = Electrics::default();
        electrics.volts = electrics.volts.map(|_| 28.0);
        let (mut out, mut faults) = (Pulled::default(), Faults::default());
        pulled.iter().for_each(|place| out.pull(place));
        failed.iter().for_each(|&fault| faults.set(fault, true));
        Sensors::find(Power { electrics: &electrics, pulled: &out }, faults, knobs)
    }

    #[test]
    fn a_unit_is_lost_with_its_last_breaker_or_by_its_failure() {
        assert_eq!(found(&[], &[], [1.0; 2]), Sensors::default());
        assert!(!found(&["F1"], &[], [1.0; 2]).no_attitude[0], "the auxiliary supply is enough");
        assert!(found(&["F1", "A25"], &[], [1.0; 2]).attitude_lost(0));
        assert!(found(&["B28"], &[], [1.0; 2]).air_lost(1));
        assert!(found(&["G9", "B18"], &[Fault::RadioAltimeter2], [1.0; 2]).no_height);
        assert!(found(&[], &[Fault::Attitude1, Fault::Attitude2], [1.0; 2]).blind());
    }

    #[test]
    fn a_knob_gives_both_sides_the_unit_that_works() {
        let lost = |knobs, more: &[Fault]| {
            let sensors = found(&[], &[&[Fault::Attitude1, Fault::AirData2], more].concat(), knobs);
            [0, 1].map(|side| (sensors.attitude_lost(side), sensors.air_lost(side)))
        };
        assert_eq!(lost([1.0, 1.0], &[]), [(true, false), (false, true)]);
        assert_eq!(lost([2.0, 0.0], &[]), [(false, false); 2]);
        assert_eq!(lost([0.0, 2.0], &[]), [(true, true); 2]);
        assert_eq!(lost([2.0, 0.0], &[Fault::Reversion]), [(true, false), (false, true)], "all on NORM");
    }
}
