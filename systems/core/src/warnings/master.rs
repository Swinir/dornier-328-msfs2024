//! The red words and the two MASTER buttons: AOM volume 1, PDF page 196, and volume 2, page 315.

/// The words of the red warning panel that have a cause. GAL FIRE has none yet.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Word {
    /// ENG FIRE, left.
    FireLeft,
    /// ENG FIRE, right.
    FireRight,
    /// APU FIRE.
    FireApu,
    /// OIL PRS, left.
    OilLeft,
    /// OIL PRS, right.
    OilRight,
    /// BAT1 OVHT.
    Battery1,
    /// BAT2 OVHT.
    Battery2,
    /// OXYGEN.
    Oxygen,
    /// CAB ALT.
    Cabin,
    /// DOORS.
    Doors,
    /// PFD: both primary flight displays are dark.
    Displays,
    /// T/O CONF.
    Configuration,
    /// LAV FIRE.
    Lavatory,
    /// CARG FIRE.
    Baggage,
}

/// How many there are.
pub const WORDS: usize = 14;
/// All of them, in their order.
pub const ALL: [Word; WORDS] = [
    Word::FireLeft,
    Word::FireRight,
    Word::FireApu,
    Word::OilLeft,
    Word::OilRight,
    Word::Battery1,
    Word::Battery2,
    Word::Oxygen,
    Word::Cabin,
    Word::Doors,
    Word::Displays,
    Word::Configuration,
    Word::Lavatory,
    Word::Baggage,
];

impl Word {
    /// Whether the bell rings for it. That it does so for the last two is an estimate.
    fn burns(self) -> bool {
        matches!(self, Word::FireLeft | Word::FireRight | Word::FireApu | Word::Lavatory | Word::Baggage)
    }

    /// Whether the triple chime comes with it: fires have the bell, the take-off configuration its horn.
    fn chimes(self) -> bool {
        !self.burns() && self != Word::Configuration
    }

    /// Whether the take-off phase holds its chime back: the tables on the pages 77, 121, 239, 933 and 1002 of volume 2.
    /// They have none for PFD, so that it is not held back is an estimate.
    fn held(self) -> bool {
        self.chimes() && self != Word::Displays
    }
}

/// The MASTER buttons.
#[derive(Debug, Default, Clone)]
pub struct Master {
    /// The red halves flash.
    pub flashes: bool,
    /// The fire bell is asked for.
    pub bell: bool,
    lit: [bool; WORDS],
    /// Fires that nobody has answered, and words whose chime is still to come.
    owed: [bool; WORDS],
}

impl Master {
    /// One step with the words that are lit. True when the triple chime begins. Without power it forgets all, so that
    /// what is there when the power comes is new.
    pub fn step(&mut self, words: &[bool; WORDS], powered: bool, pressed: bool, takeoff: bool) -> bool {
        if !powered {
            *self = Master::default();
            return false;
        }
        if pressed {
            (self.flashes, self.owed) = (false, [false; WORDS]);
        }
        let mut rings = false;
        for word in ALL {
            let i = word as usize;
            if words[i] && !self.lit[i] {
                (self.flashes, self.owed[i]) = (true, true);
            }
            self.owed[i] &= words[i];
            // one that the take-off held back rings after it, if it is still there: estimate
            if self.owed[i] && word.chimes() && !(takeoff && word.held()) {
                (rings, self.owed[i]) = (true, false);
            }
        }
        self.lit = *words;
        self.bell = ALL.iter().any(|&word| word.burns() && self.owed[word as usize]);
        rings
    }
}
