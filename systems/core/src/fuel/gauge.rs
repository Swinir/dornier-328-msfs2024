//! What the screens show for the fuel of one side. AOM volume 2, PDF pages 375 and 393: when a gauge fails, the figure
//! at the engine's start less what was burnt takes its place; without such a figure there are only dashes.

/// Where the figure comes from.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub enum Shown {
    /// From the sensors in the tanks.
    #[default]
    Gauged,
    /// Counted down.
    Calculated,
    /// There is none.
    Nothing,
}

/// One side's figure.
#[derive(Debug, Default, Clone)]
pub struct Gauge {
    /// Where it is from.
    pub shown: Shown,
    /// The figure in pounds.
    pub pounds: f64,
    start: Option<f64>,
    drawn: f64,
}

/// What a gauge is told.
pub struct Reading {
    /// Pounds in the tanks.
    pub there: f64,
    /// The sensors do not answer.
    pub failed: bool,
    /// The side's engine runs.
    pub running: bool,
    /// On its wheels.
    pub on_ground: bool,
    /// Pounds drawn from this side in this step.
    pub drawn: f64,
    /// What is left of the figure set by hand.
    pub counted: Option<f64>,
}

impl Gauge {
    /// One step.
    pub fn step(&mut self, now: &Reading) {
        if now.running && self.start.is_none() {
            (self.start, self.drawn) = ((!now.failed).then_some(now.there), 0.0);
        } else if !now.running && now.on_ground {
            self.start = None;
        }
        self.drawn += now.drawn;
        let count = now.counted.or(self.start.map(|start| (start - self.drawn).max(0.0)));
        (self.shown, self.pounds) = match (now.failed, count) {
            (false, _) => (Shown::Gauged, now.there),
            (true, Some(count)) => (Shown::Calculated, count),
            (true, None) => (Shown::Nothing, 0.0),
        };
    }
}
