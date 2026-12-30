//! How well one angle follows what was asked: when it was there, how far it went beyond, and whether it swings.
use std::collections::VecDeque;

/// Degrees from the target that count as there, for a small change; for a large one it is a tenth of the change.
const NEAR: f64 = 0.5;
/// Seconds over which the swing is taken, and between two looks for it.
const WINDOW: f64 = 10.0;
const PAUSE: f64 = 0.1;

/// One angle since the last change of its target, in degrees and seconds.
#[derive(Debug, Default)]
pub struct Watch {
    from: f64,
    target: f64,
    gone: f64,
    reached: Option<f64>,
    over: f64,
    since: f64,
    recent: VecDeque<f64>,
}

impl Watch {
    /// A new target, asked for at the angle `now`.
    pub fn ask(&mut self, now: f64, target: f64) {
        *self = Watch { from: now, target, ..Watch::default() };
    }

    /// The angle `seconds` later.
    pub fn see(&mut self, now: f64, seconds: f64) {
        self.gone += seconds;
        let step = self.target - self.from;
        if self.reached.is_none() && (now - self.target).abs() <= NEAR.max(step.abs() / 10.0) {
            self.reached = Some(self.gone);
        }
        self.over = self.over.max((now - self.target) * step.signum());
        self.since += seconds;
        if self.since >= PAUSE || self.recent.is_empty() {
            self.since = 0.0;
            self.recent.push_back(now);
            if self.recent.len() > (WINDOW / PAUSE) as usize {
                self.recent.pop_front();
            }
        }
    }

    /// The target.
    pub fn target(&self) -> f64 {
        self.target
    }

    /// Seconds since it was asked; seconds until it was there, -1 if never; degrees beyond; degrees between the lowest
    /// and the highest of the last ten seconds.
    pub fn results(&self) -> [f64; 4] {
        let highest = self.recent.iter().copied().fold(f64::MIN, f64::max);
        let lowest = self.recent.iter().copied().fold(f64::MAX, f64::min);
        [self.gone, self.reached.unwrap_or(-1.0), self.over, (highest - lowest).max(0.0)]
    }
}
