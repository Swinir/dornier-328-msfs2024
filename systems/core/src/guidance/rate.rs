//! How fast a needle moves, evened out over a second.

/// Seconds over which it is evened out. Estimate.
const EVEN: f64 = 1.0;

/// A value and how fast it moves.
#[derive(Debug, Default, Clone)]
pub struct Rate {
    /// The value of the step before.
    pub last: Option<f64>,
    /// How much it grows in a second.
    pub each_second: f64,
}

impl Rate {
    /// One step with the value of the moment.
    pub fn step(&mut self, value: f64, seconds: f64) {
        let moved = (value - self.last.replace(value).unwrap_or(value)) / seconds;
        self.each_second += (moved - self.each_second) * seconds / EVEN;
    }
}
