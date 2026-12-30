//! A valve that an electric motor turns.

/// Seconds from one end to the other. Estimate; the manual gives 5 seconds as the longest.
const TRAVEL: f64 = 1.0;
/// Seconds after which a valve that is not where it should be has failed. AOM volume 2, PDF pages 374 and 376.
pub const LATE: f64 = 5.0;

/// Its place.
#[derive(Debug, Default, Clone, Copy)]
pub struct Valve {
    /// 0 closed, 1 open.
    pub open: f64,
    late: f64,
}

impl Valve {
    /// Turns it towards the order. Without power it stays.
    pub fn turn(&mut self, wanted: bool, power: bool, stuck: bool, seconds: f64) {
        let aim = f64::from(u8::from(wanted));
        if power && !stuck {
            let most = seconds / TRAVEL;
            self.open += (aim - self.open).clamp(-most, most);
        }
        self.late = if self.open == aim { 0.0 } else { self.late + seconds };
    }

    /// The same, for a valve whose monitor also takes a lost supply for a failure while it is to be open.
    pub fn turn_watched(&mut self, wanted: bool, power: bool, stuck: bool, seconds: f64) {
        let late = self.late;
        self.turn(wanted, power, stuck, seconds);
        if wanted && !power {
            self.late = late + seconds;
        }
    }

    /// Puts it where it is wanted at once: when the aircraft appears in the simulator.
    pub fn set(&mut self, wanted: bool) {
        *self = Valve { open: f64::from(u8::from(wanted)), late: 0.0 };
    }

    /// Whether anything comes through.
    pub fn passes(&self) -> bool {
        self.open > 0.0
    }

    /// Whether it has not done as it was told for too long.
    pub fn failed(&self) -> bool {
        self.late >= LATE
    }
}
