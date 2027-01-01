//! The computer itself: its test when it gets power, and the time that it takes to begin again. AOM volume 2, PDF page
//! 159, and the quick reference handbook, PDF pages 238 and 241. The seconds are in the data sheet, under autopilot.

/// Seconds of the test on the ground and in flight.
const TESTS: [f64; 2] = [60.0, 20.0];
/// Seconds after the autopilot was taken off because it could not trim.
const RESETS: f64 = 20.0;

/// What it does.
#[derive(Debug, Default, Clone, Copy, PartialEq)]
pub enum Computer {
    /// It works. A flight that begins with power on begins like this.
    #[default]
    Runs,
    /// It has no power, or has failed.
    Dead,
    /// It tests itself for so many seconds more: FGC SYSTEM TEST.
    Tests(f64),
    /// It begins again, for so many seconds more: FGC FAIL.
    Resets(f64),
}

impl Computer {
    /// One step. `works`: it has power and is whole.
    pub(super) fn step(&mut self, works: bool, on_ground: bool, seconds: f64) {
        *self = match *self {
            _ if !works => Computer::Dead,
            Computer::Dead => Computer::Tests(TESTS[usize::from(!on_ground)]),
            Computer::Tests(left) if left > seconds => Computer::Tests(left - seconds),
            Computer::Resets(left) if left > seconds => Computer::Resets(left - seconds),
            _ => Computer::Runs,
        };
    }

    /// It begins again.
    pub(super) fn reset(&mut self) {
        *self = Computer::Resets(RESETS);
    }

    /// FGC FAIL.
    pub fn failed(self) -> bool {
        matches!(self, Computer::Dead | Computer::Resets(_))
    }
}
