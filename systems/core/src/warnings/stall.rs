//! The test buttons of stick shaker and stick pusher: AOM volume 2, PDF page 364. The warning in flight waits for its
//! angles, which no manual gives.

/// Percent of the column's way forward that still counts as neutral: estimate.
const NEUTRAL: f64 = -5.0;
/// Seconds that the pusher takes to move the columns: estimate.
const PUSH: f64 = 0.4;

/// The buttons and what feeds them.
#[derive(Debug, Default, Clone)]
pub struct Inputs {
    /// Each side's button is held.
    pub test: [bool; 2],
    /// Each side's warning has power.
    pub powered: [bool; 2],
    /// The PUSHER button is not at OFF, and the pusher has power.
    pub pusher: bool,
    /// Percent of the columns' way, plus is pulled.
    pub column: f64,
}

/// What moves.
#[derive(Debug, Default, Clone)]
pub struct Stall {
    /// Each side's shaker.
    pub shakes: [bool; 2],
    /// How far the pusher has the columns, 0 to 1.
    pub pushed: f64,
}

impl Stall {
    /// One step. One button shakes its own column, both together push. The tests are for the ground.
    pub fn step(&mut self, inputs: &Inputs, on_ground: bool, seconds: f64) {
        self.shakes = [0, 1].map(|i| on_ground && inputs.test[i] && inputs.powered[i]);
        let begun = self.pushed > 0.0 || inputs.column >= NEUTRAL;
        let pushes = self.shakes == [true; 2] && inputs.pusher && begun;
        let way = if pushes { seconds } else { -seconds } / PUSH;
        self.pushed = (self.pushed + way).clamp(0.0, 1.0);
    }
}
