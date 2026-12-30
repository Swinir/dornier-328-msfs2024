//! Turns the uneven time between two pictures into even steps.

/// Length of one step in seconds.
pub const STEP: f64 = 0.05;
/// The most steps made for one picture. After a long stop the simulation drops the rest instead of racing after it.
pub const MOST: u32 = 20;

/// Time that has passed but is not simulated yet.
#[derive(Debug, Default, Clone)]
pub struct Clock {
    rest: f64,
}

impl Clock {
    /// How many steps of [`STEP`] are due after `seconds` more.
    pub fn due(&mut self, seconds: f64) -> u32 {
        if !seconds.is_finite() || seconds <= 0.0 {
            return 0;
        }
        self.rest += seconds;
        let steps = (self.rest / STEP + 1e-9).floor();
        if steps > f64::from(MOST) {
            self.rest = 0.0;
            return MOST;
        }
        self.rest = (self.rest - steps * STEP).max(0.0);
        steps as u32
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn uneven_pictures_give_even_steps() {
        let mut clock = Clock::default();
        let steps: u32 = [0.016, 0.017, 0.033, 0.021, 0.013].iter().map(|&seconds| clock.due(seconds)).sum();
        assert_eq!(steps, 2);
        assert_eq!((0..600).map(|_| clock.due(1.0 / 60.0)).sum::<u32>(), 200);
    }

    #[test]
    fn a_long_stop_is_not_made_up_for() {
        let mut clock = Clock::default();
        assert_eq!(clock.due(30.0), MOST);
        assert_eq!(clock.due(0.01), 0);
    }

    #[test]
    fn nonsense_makes_no_step() {
        let mut clock = Clock::default();
        assert_eq!([0.0, -1.0, f64::NAN, f64::INFINITY].map(|seconds| clock.due(seconds)), [0; 4]);
        assert_eq!(clock.due(STEP), 1);
    }
}
