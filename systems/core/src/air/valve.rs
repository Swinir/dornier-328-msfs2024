//! A valve that needs its time to travel and can stick.

/// Seconds from shut to open: estimate.
const TRAVEL: f64 = 1.5;
/// Seconds that a valve may be on its way before it counts as failed: estimate.
const PATIENCE: f64 = 5.0;

/// One valve.
#[derive(Debug, Clone, Copy, Default, PartialEq)]
pub struct Valve {
    /// From 0, shut, to 1, open.
    pub place: f64,
    late: f64,
}

impl Valve {
    /// Drives it. `selected` is what the crew asks for, `open` what it is driven to; it fails when it is not where the
    /// crew wants it.
    pub fn step(&mut self, selected: bool, open: bool, stuck: bool, seconds: f64) {
        let goal = f64::from(u8::from(open));
        if !stuck {
            self.place += (goal - self.place).clamp(-seconds / TRAVEL, seconds / TRAVEL);
        }
        self.late = if self.open() == selected { 0.0 } else { self.late + seconds };
    }

    /// Whether air can go through.
    pub fn open(&self) -> bool {
        self.place > 0.5
    }

    /// Whether it is not where it was asked to be.
    pub fn failed(&self) -> bool {
        self.late > PATIENCE
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn it_travels_and_fails_when_it_does_not_come() {
        let mut valve = Valve::default();
        valve.step(true, true, false, 0.5);
        assert!(!valve.open() && !valve.failed());
        valve.step(true, true, false, 1.0);
        assert!(valve.open());
        (0..60).for_each(|_| valve.step(false, false, true, 0.1));
        assert!(valve.open() && valve.failed());
        (0..20).for_each(|_| valve.step(false, false, false, 0.1));
        assert!(!valve.open() && !valve.failed());
    }
}
