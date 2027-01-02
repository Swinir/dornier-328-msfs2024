//! The test buttons of stick shaker and stick pusher: AOM volume 2, PDF page 364. The warning in flight waits for its
//! angles, which no manual gives.

/// Percent of the column's way forward that still counts as neutral: estimate.
const NEUTRAL: f64 = -5.0;
/// Seconds that the pusher takes to move the columns: estimate.
const PUSH: f64 = 0.4;
/// Seconds after which a pusher that has not come back is told of: AOM volume 2, PDF page 329.
const LATE: f64 = 3.0;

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
    /// It does not come back when it is let go.
    pub sticks: bool,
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
    /// It was let go 3 seconds ago and has not come back: PUSH RESET FAIL.
    pub stuck: bool,
    held: f64,
}

impl Stall {
    /// One step. One button shakes its own column, both together push. The tests are for the ground.
    pub fn step(&mut self, inputs: &Inputs, on_ground: bool, seconds: f64) {
        self.disarmed = !inputs.button || self.disarmed && !on_ground;
        let asked = [0, 1].map(|i| on_ground && inputs.test[i] && inputs.powered[i]);
        self.shakes = [0, 1].map(|i| asked[i] && inputs.shakers[i]);
        let begun = self.pushed > 0.0 || inputs.column >= NEUTRAL;
        let pushes = asked == [true; 2] && inputs.pusher && !self.disarmed && begun;
        // without its button a pusher that does not reset has no power, and lets go too: QRH, PDF page 125
        let back = if !inputs.sticks || self.disarmed { -seconds } else { 0.0 };
        self.pushed = (self.pushed + if pushes { seconds } else { back } / PUSH).clamp(0.0, 1.0);
        self.held = if !pushes && self.pushed > 0.0 { self.held + seconds } else { 0.0 };
        self.stuck = self.held >= LATE;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn whole() -> Inputs {
        let (test, powered, shakers) = ([true; 2], [true; 2], [true; 2]);
        Inputs { test, powered, shakers, button: true, pusher: true, sticks: false, column: 0.0 }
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
    fn one_that_does_not_reset_stays_forward_and_tells_it_after_3_s() {
        let mut stall = Stall::default();
        let broken = Inputs { sticks: true, ..whole() };
        (0..20).for_each(|_| stall.step(&broken, true, 0.05));
        assert_eq!((stall.pushed, stall.stuck), (1.0, false));
        let rest = Inputs { test: [false; 2], ..broken };
        (0..59).for_each(|_| stall.step(&rest, true, 0.05));
        assert_eq!((stall.pushed, stall.stuck), (1.0, false));
        (0..2).for_each(|_| stall.step(&rest, true, 0.05));
        assert!(stall.stuck);
        // the button OFF takes the pusher's power
        (0..20).for_each(|_| stall.step(&Inputs { button: false, ..rest.clone() }, true, 0.05));
        assert_eq!((stall.pushed, stall.stuck), (0.0, false));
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
