//! A battery: what is left in it, how warm it is, and the voltage that follows.
use crate::network::Source;

/// Volts of the cells by what is left of the charge. Nickel-cadmium cells hold their voltage until nearly empty. The
/// nominal voltage is the manual's; the curve is an estimate from cells of this kind.
const REST: [(f64, f64); 6] = [(0.0, 10.0), (0.05, 21.0), (0.15, 23.4), (0.5, 24.4), (0.9, 25.2), (1.0, 25.8)];
/// Volts above which it takes a charge. Full at the generators' 28.5 V. Estimate.
const CHARGING: [(f64, f64); 4] = [(0.0, 22.0), (0.5, 26.0), (0.8, 27.3), (1.0, 28.5)];
/// The part of the current that goes into the charge. Estimate.
const KEPT: f64 = 0.9;
/// Joules that warm it by one degree, for each ampere hour of its size, and watts lost for each degree. Estimates.
const WARMTH: f64 = 900.0;
const COOLING: f64 = 0.15;

/// The value at `x` on the lines between the points.
pub(crate) fn on(points: &[(f64, f64)], x: f64) -> f64 {
    let after = points.iter().position(|&(place, _)| place >= x).unwrap_or(points.len() - 1).max(1);
    let ((x0, y0), (x1, y1)) = (points[after - 1], points[after]);
    y0 + ((x - x0) / (x1 - x0)).clamp(0.0, 1.0) * (y1 - y0)
}

/// One battery.
#[derive(Debug, Clone)]
pub struct Battery {
    /// Its size in ampere hours.
    pub size: f64,
    /// What is left, 0 to 1.
    pub charge: f64,
    /// Its temperature in degrees Celsius.
    pub heat: f64,
    ohms: f64,
}

impl Battery {
    /// A full battery of `size` ampere hours that loses a volt for each `1 / ohms` amperes.
    pub fn new(size: f64, ohms: f64) -> Self {
        Battery { size, charge: 1.0, heat: 15.0, ohms }
    }

    /// Its volts without a load.
    pub fn rest(&self) -> f64 {
        on(&REST, self.charge)
    }

    /// The battery as a part of the circuit.
    pub fn source(&self, at: usize) -> Source {
        let (give, take) = (on(&REST, self.charge), on(&CHARGING, self.charge));
        Source { at, give, take: take.max(give), conductance: 1.0 / self.ohms, most: f64::INFINITY }
    }

    /// Gives `amps` for some seconds, or takes them when less than 0, while `burning` watts of a fault heat it.
    pub fn step(&mut self, amps: f64, burning: f64, outside: f64, seconds: f64) {
        let kept = if amps < 0.0 { amps * KEPT } else { amps };
        self.charge = (self.charge - kept * seconds / 3600.0 / self.size).clamp(0.0, 1.0);
        let watts = amps * amps * self.ohms + burning - COOLING * self.size * (self.heat - outside);
        self.heat += watts * seconds / (WARMTH * self.size);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn it_gives_its_size() {
        let mut battery = Battery::new(40.0, 0.012);
        for _ in 0..3599 {
            battery.step(40.0, 0.0, 15.0, 1.0);
        }
        assert!(battery.charge > 0.0 && battery.charge < 0.001);
        assert!(battery.source(0).give < 10.5);
    }

    #[test]
    fn a_full_one_takes_nothing_from_a_healthy_bus() {
        assert_eq!(Battery::new(40.0, 0.012).source(0).take, 28.5);
    }

    #[test]
    fn a_heavy_load_warms_it_slowly() {
        let mut battery = Battery::new(40.0, 0.012);
        for _ in 0..600 {
            battery.step(150.0, 0.0, 15.0, 1.0);
        }
        assert!((18.0..25.0).contains(&battery.heat), "{}", battery.heat);
    }
}
