//! What it says: AOM volume 2, PDF pages 871 to 878. How long each takes is an estimate.

/// The voices. Their numbers are those of `L:DO328_TCAS_VOICE`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Voice {
    /// "Traffic, traffic".
    Traffic = 1,
    /// "Monitor vertical speed".
    Monitor,
    /// "Climb, climb, climb".
    Climb,
    /// "Descend, descend, descend".
    Descend,
    /// "Climb, crossing climb", twice.
    ClimbCrossing,
    /// "Descend, crossing descend", twice.
    DescendCrossing,
    /// "Reduce climb, reduce climb".
    ReduceClimb,
    /// "Reduce descent, reduce descent".
    ReduceDescent,
    /// "Climb, climb now", twice.
    ClimbNow,
    /// "Descend, descend now", twice.
    DescendNow,
    /// "Increase climb, increase climb".
    IncreaseClimb,
    /// "Increase descent, increase descent".
    IncreaseDescent,
    /// "Clear of conflict".
    Clear,
    /// "TCAS test".
    Test,
    /// "TCAS test pass".
    TestPass,
    /// "TCAS test fail".
    TestFail,
}

impl Voice {
    fn lasts(self) -> f64 {
        match self {
            Voice::ClimbCrossing | Voice::DescendCrossing => 3.5,
            Voice::ClimbNow | Voice::DescendNow => 3.0,
            Voice::Traffic | Voice::Test | Voice::Clear => 1.2,
            Voice::Monitor | Voice::TestPass | Voice::TestFail => 1.6,
            _ => 2.2,
        }
    }
}

/// Says one of them. A new one cuts the last one off.
#[derive(Debug, Default, Clone)]
pub struct Speaker {
    /// What is said now.
    pub voice: Option<Voice>,
    left: f64,
}

impl Speaker {
    /// Begins one.
    pub fn say(&mut self, voice: Voice) {
        *self = Speaker { voice: Some(voice), left: voice.lasts() };
    }

    /// Time goes by.
    pub fn step(&mut self, seconds: f64) {
        self.left -= seconds;
        if self.left <= 0.0 {
            self.voice = None;
        }
    }
}
