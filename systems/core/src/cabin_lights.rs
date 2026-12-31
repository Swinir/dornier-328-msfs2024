//! Signs and lights that switch themselves: AOM volume 2, PDF pages 734, 735, 757 and 758.

/// Seconds that the cockpit's ceiling lamp burns at TIMER. The manual says 3 to 5 minutes: the middle is an estimate.
const TIMER: f64 = 240.0;
/// Seconds for which the emergency lights' batteries last, and in which they fill again.
const LASTS: f64 = 600.0;
const FILLS: f64 = 28.0 * 3600.0;

/// A sign's switch: SEAT BELT or NO SMOKING.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Sign {
    /// Dark.
    Off,
    /// Lit while the gear is down.
    Auto,
    /// Lit.
    On,
}

impl Sign {
    /// Whether it is lit, with power.
    pub fn lit(self, gear_down: bool) -> bool {
        self == Sign::On || (self == Sign::Auto && gear_down)
    }
}

/// The switch CKP at TIMER.
#[derive(Debug, Default, Clone)]
pub struct Timer(f64);

impl Timer {
    /// One step with the switch at TIMER or not. True once the time is over.
    pub fn over(&mut self, runs: bool, seconds: f64) -> bool {
        self.0 = if runs { (self.0 + seconds).min(TIMER) } else { 0.0 };
        self.0 >= TIMER
    }
}

/// The switch EMG LIGHTS.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Emergency {
    /// Dark.
    Off,
    /// Lit when both non-essential buses are dead.
    Arm,
    /// Lit.
    On,
}

/// The emergency lights with their own batteries.
#[derive(Debug, Clone)]
pub struct EmergencyLights {
    /// They burn.
    pub lit: bool,
    /// Of their batteries, 0 to 1.
    pub charge: f64,
}

impl Default for EmergencyLights {
    fn default() -> Self {
        EmergencyLights { lit: false, charge: 1.0 }
    }
}

impl EmergencyLights {
    /// One step with the non-essential buses alive or dead. That these fill the batteries is an estimate.
    pub fn step(&mut self, switch: Emergency, alive: [bool; 2], seconds: f64) {
        let wanted = switch == Emergency::On || (switch == Emergency::Arm && alive == [false; 2]);
        self.lit = wanted && self.charge > 0.0;
        if self.lit {
            self.charge = (self.charge - seconds / LASTS).max(0.0);
        } else if !wanted && alive != [false; 2] {
            self.charge = (self.charge + seconds / FILLS).min(1.0);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_sign_at_auto_follows_the_gear() {
        assert_eq!([Sign::Off, Sign::Auto, Sign::On].map(|sign| sign.lit(true)), [false, true, true]);
        assert_eq!([Sign::Off, Sign::Auto, Sign::On].map(|sign| sign.lit(false)), [false, false, true]);
    }

    #[test]
    fn the_timer_is_over_after_four_minutes_and_begins_again() {
        let mut timer = Timer::default();
        assert!(!(0..239).any(|_| timer.over(true, 1.0)));
        assert!(!(0..1).all(|_| timer.over(true, 0.5)) && timer.over(true, 1.0) && timer.over(true, 1.0));
        assert!(!timer.over(false, 1.0) && !timer.over(true, 1.0));
    }

    #[test]
    fn the_emergency_lights_follow_their_switch_and_the_buses() {
        let lit = |switch, alive| {
            let mut lights = EmergencyLights::default();
            lights.step(switch, alive, 0.05);
            lights.lit
        };
        for (alive, wanted) in [([true; 2], false), ([true, false], false), ([false; 2], true)] {
            assert_eq!(lit(Emergency::Arm, alive), wanted, "{alive:?}");
            assert!(lit(Emergency::On, alive) && !lit(Emergency::Off, alive));
        }
    }

    #[test]
    fn their_batteries_last_ten_minutes_and_fill_in_28_hours() {
        let mut lights = EmergencyLights::default();
        (0..599).for_each(|_| lights.step(Emergency::On, [true; 2], 1.0));
        assert!(lights.lit);
        (0..3).for_each(|_| lights.step(Emergency::On, [true; 2], 1.0));
        assert!(!lights.lit);
        lights.step(Emergency::Off, [false; 2], 3600.0);
        assert_eq!(lights.charge, 0.0, "a dead aircraft fills nothing");
        (0..14).for_each(|_| lights.step(Emergency::Arm, [true, false], 3600.0));
        assert!((lights.charge - 0.5).abs() < 0.01);
    }
}
