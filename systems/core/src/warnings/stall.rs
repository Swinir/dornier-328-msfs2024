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
    /// Each side's warning has power, and its vane works: without one the shaker of its side and the pusher are lost,
    /// QRH, PDF page 250.
    pub powered: [bool; 2],
    /// Each side's shaker works.
    pub shakers: [bool; 2],
    /// The PUSHER button is not at OFF.
    pub button: bool,
    /// The pusher has power and works.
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
    /// The pusher is off. Once the button was at OFF in flight it stays so until the ground: QRH, PDF page 124.
    pub disarmed: bool,
}

impl Stall {
    /// One step. One button shakes its own column, both together push. The tests are for the ground.
    pub fn step(&mut self, inputs: &Inputs, on_ground: bool, seconds: f64) {
        self.disarmed = !inputs.button || self.disarmed && !on_ground;
        let asked = [0, 1].map(|i| on_ground && inputs.test[i] && inputs.powered[i]);
        self.shakes = [0, 1].map(|i| asked[i] && inputs.shakers[i]);
        let begun = self.pushed > 0.0 || inputs.column >= NEUTRAL;
        let pushes = asked == [true; 2] && inputs.pusher && !self.disarmed && begun;
        let way = if pushes { seconds } else { -seconds } / PUSH;
        self.pushed = (self.pushed + way).clamp(0.0, 1.0);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn whole() -> Inputs {
        Inputs { test: [true; 2], powered: [true; 2], shakers: [true; 2], button: true, pusher: true, column: 0.0 }
    }

    /// What moves after a second of both buttons on the ground.
    fn tested(inputs: &Inputs) -> ([bool; 2], f64) {
        let mut stall = Stall::default();
        (0..20).for_each(|_| stall.step(inputs, true, 0.05));
        (stall.shakes, stall.pushed)
    }

    #[test]
    fn a_shaker_fails_alone_but_a_vane_takes_the_pusher_with_it() {
        assert_eq!(tested(&whole()), ([true; 2], 1.0));
        assert_eq!(tested(&Inputs { shakers: [false, true], ..whole() }), ([false, true], 1.0));
        assert_eq!(tested(&Inputs { powered: [false, true], ..whole() }), ([false, true], 0.0));
        assert_eq!(tested(&Inputs { pusher: false, ..whole() }), ([true; 2], 0.0));
    }

    #[test]
    fn a_pusher_that_was_switched_off_in_flight_stays_off_until_the_ground() {
        let mut stall = Stall::default();
        let mut disarmed = |button, on_ground| {
            stall.step(&Inputs { button, ..whole() }, on_ground, 0.05);
            stall.disarmed
        };
        assert!(!disarmed(true, false));
        assert!(disarmed(false, false) && disarmed(true, false));
        assert!(!disarmed(true, true) && disarmed(false, true) && !disarmed(true, true));
    }
}
