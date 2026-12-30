//! The pumps in the feeder tanks, and the pressure at which they and the engines agree.
//!
//! A pump gives its highest pressure when nothing flows, and less the more it has to give. The manual only has the
//! pressures at which each counts as failed (AOM volume 2, PDF page 373); the curves are estimates that keep a healthy
//! pump above them, with one side feeding both engines too.

/// Pressure in psi without flow, and pounds an hour at which nothing is left of it, for the jet pump at full speed of
/// the engine whose fuel stream drives it. Estimates.
const JET: (f64, f64) = (25.0, 2500.0);
/// The same for the electric pump. Estimates.
const ELECTRIC: (f64, f64) = (22.0, 6000.0);

/// A pump as it can push now.
#[derive(Debug, Default, Clone, Copy, PartialEq)]
pub struct Pump {
    /// psi when nothing flows.
    pub head: f64,
    /// Pounds an hour when nothing holds against it.
    pub most: f64,
}

impl Pump {
    /// The jet pump with its engine at this percentage of speed: pressure grows with the square, flow with the speed.
    pub fn jet(speed: f64) -> Pump {
        let share = (speed / 100.0).clamp(0.0, 1.1);
        Pump { head: JET.0 * share * share, most: JET.1 * share }
    }

    /// The electric pump.
    pub fn electric() -> Pump {
        Pump { head: ELECTRIC.0, most: ELECTRIC.1 }
    }

    /// Pounds an hour that it gives against this pressure. A flap keeps fuel from running back through it.
    fn gives(&self, pressure: f64) -> f64 {
        if pressure >= self.head { 0.0 } else { self.most * (1.0 - pressure / self.head).sqrt() }
    }

    /// The pressure at its outlet while the pipe has this one: the flap hides a stronger pump from it.
    pub fn outlet(&self, pipe: f64) -> f64 {
        self.head.min(pipe)
    }
}

/// The pressure in a pipe that takes this many pounds an hour from these pumps, and what each of them gives. 0 when
/// they cannot keep up.
pub fn meet<const N: usize>(pumps: [Pump; N], flow: f64) -> (f64, [f64; N]) {
    let gives = |pressure: f64| pumps.map(|pump| pump.gives(pressure));
    let (mut low, mut high) = (0.0, pumps.iter().fold(0.0, |most: f64, pump| most.max(pump.head)));
    for _ in 0..40 {
        let middle = (low + high) / 2.0;
        if gives(middle).iter().sum::<f64>() > flow { low = middle } else { high = middle }
    }
    (low, gives(low))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn pressure_falls_with_the_flow() {
        let alone = |flow| meet([Pump::jet(100.0)], flow).0;
        assert!((alone(0.0) - 25.0).abs() < 1e-6 && alone(700.0) < alone(300.0) && alone(2600.0) == 0.0);
    }

    #[test]
    fn the_stronger_pump_gives_more_and_the_sum_is_right() {
        let (pressure, gives) = meet([Pump::jet(70.0), Pump::electric()], 1400.0);
        assert!((gives[0] + gives[1] - 1400.0).abs() < 0.01 && gives[1] > gives[0]);
        assert!(Pump::jet(70.0).outlet(pressure) <= pressure);
        assert_eq!(meet([Pump::default(); 2], 0.0), (0.0, [0.0; 2]));
    }
}
