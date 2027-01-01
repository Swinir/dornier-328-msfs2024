//! What an air data source shows when its pitot probe or its static port is blocked. The blocked side keeps the
//! pressure that it had, and the open one goes on: quick reference handbook, PDF page 248 ("erratic or frozen"), and
//! the physics of the instruments. Formulas of the standard atmosphere up to 36,000 ft.

/// Knots of sound at sea level.
const SOUND: f64 = 661.479;

/// The static pressure at a pressure altitude in feet, as a share of that at sea level.
fn pressure(feet: f64) -> f64 {
    (1.0 - 6.875_59e-6 * feet).powf(5.255_88)
}

/// By how much the pitot pressure stands over the static one at this calibrated airspeed, as the same share.
fn impact(knots: f64) -> f64 {
    (1.0 + 0.2 * (knots / SOUND).powi(2)).powf(3.5) - 1.0
}

/// One pitot probe with its static port.
#[derive(Debug, Default, Clone, Copy)]
pub struct Probe {
    /// The pitot pressure that a blocked probe holds.
    pitot: Option<f64>,
    /// The pressure altitude that a blocked port holds.
    feet: Option<f64>,
}

/// What the instruments of one probe show.
#[derive(Debug, Default, Clone, Copy, PartialEq)]
pub struct Shown {
    /// Knots.
    pub ias: f64,
    /// Mach number.
    pub mach: f64,
    /// Feet to add to the true altitude: 0 with an open static port.
    pub off: f64,
}

impl Probe {
    /// One step, from the true calibrated airspeed and pressure altitude.
    pub fn step(&mut self, pitot_blocked: bool, static_blocked: bool, knots: f64, feet: f64) -> Shown {
        let total = pressure(feet) + impact(knots.max(0.0));
        self.pitot = pitot_blocked.then(|| self.pitot.unwrap_or(total));
        self.feet = static_blocked.then(|| self.feet.unwrap_or(feet));
        let (total, seen) = (self.pitot.unwrap_or(total), self.feet.unwrap_or(feet));
        let (over, still) = ((total - pressure(seen)).max(0.0), pressure(seen));
        Shown {
            ias: SOUND * (5.0 * ((over + 1.0).powf(2.0 / 7.0) - 1.0)).sqrt(),
            mach: (5.0 * ((over / still + 1.0).powf(2.0 / 7.0) - 1.0)).sqrt(),
            off: seen - feet,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn near(one: f64, other: f64, by: f64) -> bool {
        (one - other).abs() <= by
    }

    #[test]
    fn open_ones_show_the_truth() {
        let shown = Probe::default().step(false, false, 210.0, 15_000.0);
        assert!(near(shown.ias, 210.0, 0.01), "{shown:?}");
        assert!(near(shown.mach, 0.42, 0.01), "{shown:?}");
        assert_eq!(shown.off, 0.0);
    }

    #[test]
    fn a_blocked_pitot_probe_reads_like_an_altimeter() {
        let mut probe = Probe::default();
        probe.step(true, false, 200.0, 10_000.0);
        // higher, at the same speed: the static pressure falls and the speed seems to rise
        let higher = probe.step(true, false, 200.0, 12_000.0);
        assert!(higher.ias > 240.0, "{higher:?}");
        // low down the held pressure is less than the air's: nothing shows
        assert_eq!(probe.step(true, false, 200.0, 0.0).ias, 0.0);
        // open again, it is right at once
        assert!(near(probe.step(false, false, 180.0, 9_000.0).ias, 180.0, 0.01));
    }

    #[test]
    fn a_blocked_static_port_holds_the_altitude() {
        let mut probe = Probe::default();
        probe.step(false, true, 200.0, 10_000.0);
        let higher = probe.step(false, true, 200.0, 12_000.0);
        assert_eq!(higher.off, -2_000.0, "it still shows 10,000 ft");
        assert!(higher.ias < 170.0, "the speed seems to fall in a climb: {higher:?}");
        assert!(probe.step(false, true, 200.0, 8_000.0).ias > 225.0, "and to rise in a descent");
    }

    #[test]
    fn with_both_blocked_nothing_moves() {
        let mut probe = Probe::default();
        let first = probe.step(true, true, 200.0, 10_000.0);
        let later = probe.step(true, true, 250.0, 14_000.0);
        assert_eq!((later.ias, later.mach), (first.ias, first.mach));
        assert_eq!(later.off, -4_000.0);
    }
}
