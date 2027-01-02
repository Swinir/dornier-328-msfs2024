//! What goes wrong between the pilots and the surfaces: a jam, the disconnect units that part the captain's circuit from
//! the first officer's, a trim that does not answer. AOM volume 2, PDF pages 343 to 350; quick reference handbook, PDF
//! pages 112 to 131.
//!
//! The simulator has one stick for each axis and one place for both ailerons and both elevators. So the module holds the
//! simulator's control where the surfaces together stand: at the jam, and once a disconnect unit is open in the middle
//! between the free surface and the one that is stuck, which leaves half of the control. The jam is always in the first
//! officer's circuit, so that the captain keeps the left surface, with the aileron's trim tab.

/// How far from the jam the pilots must ask, of the way from the middle to a stop, and for how many seconds, until the
/// disconnect unit opens. Estimates: the real one opens at 39 daN on the wheel, training manual ATA 27.
const FORCE: f64 = 0.6;
const HELD: f64 = 1.0;
/// Less than this is no movement of the simulator's control.
const NOISE: f64 = 1e-3;

/// One axis: -1 to 1, as the simulator has it.
#[derive(Debug, Default, Clone)]
pub struct Axis {
    /// The disconnect unit has opened.
    pub open: bool,
    /// Where the jam holds the surfaces.
    pub stuck: Option<f64>,
    /// Where the pilot, or the autopilot, wants them.
    pub wanted: f64,
    set: Option<f64>,
    pushed: f64,
}

/// What an axis feels beside the pilot.
#[derive(Debug, Default, Clone, Copy)]
pub struct Felt {
    /// It is jammed.
    pub jams: bool,
    /// It has a disconnect unit. The rudder has none.
    pub parts: bool,
    /// The aircraft stands: only then the mechanics can close the unit again.
    pub stands: bool,
    /// What else turns the aircraft, as a part of the control's way.
    pub push: f64,
    /// Where the pilot's stick stands, if that is known. While the control is held elsewhere only this tells it.
    pub stick: Option<f64>,
}

impl Axis {
    /// One picture. `at` is where the simulator's control is. Gives where it must be set, if the simulator is not to have
    /// what the pilot wants.
    pub fn step(&mut self, at: f64, felt: Felt, seconds: f64) -> Option<f64> {
        // a control that stands where we have set it has not been moved by the pilot since
        let moved = self.set.is_none_or(|set| (at - set).abs() > NOISE);
        match felt.stick.filter(|_| self.set.is_some()) {
            Some(stick) => self.wanted = stick,
            None if moved => self.wanted = at,
            None => (),
        }
        self.stuck = felt.jams.then(|| self.stuck.unwrap_or(self.wanted));
        let pulls = !self.open && felt.parts && self.stuck.is_some_and(|stuck| (self.wanted - stuck).abs() > FORCE);
        self.pushed = if pulls { self.pushed + seconds } else { 0.0 };
        self.open = (self.open || self.pushed > HELD) && (felt.jams || !felt.stands);
        let bent = self.open || felt.jams || felt.push != 0.0;
        if !bent && self.set.is_none() {
            return None;
        }
        let place = (self.surfaces().iter().sum::<f64>() / 2.0 + felt.push).clamp(-1.0, 1.0);
        self.set = bent.then_some(place);
        ((at - place).abs() > NOISE / 10.0).then_some(place)
    }

    /// Whether the simulator's control stands elsewhere than the pilot wants.
    pub fn shaped(&self) -> bool {
        self.set.is_some()
    }

    /// Where the captain's and the first officer's surface stand. One that hangs loose lies in the wind, in the middle.
    pub fn surfaces(&self) -> [f64; 2] {
        match (self.open, self.stuck) {
            (true, stuck) => [self.wanted, stuck.unwrap_or(0.0)],
            (false, Some(stuck)) => [stuck; 2],
            (false, None) => [self.wanted; 2],
        }
    }
}

/// Knots at which the elevator's trim changes from its fast to its slow motor: AOM volume 2, PDF pages 330 and 343.
const CHANGES: f64 = 200.0;
/// How much faster the fast motor is: estimate. The simulator's trim has one speed, taken to be the fast one.
const FASTER: f64 = 2.0;
/// Degrees between both tabs that the crew is told of: PDF page 329.
const APART: f64 = 2.0;

/// The elevator's trim with its two speeds and its two tabs.
#[derive(Debug, Default, Clone)]
pub struct Pitch {
    /// The motor stayed fast, or slow, as the change of speed failed.
    fast: Option<bool>,
    /// The slow motor runs.
    slow: bool,
    /// The degrees at which the right tab is stuck.
    stuck: Option<f64>,
    /// It runs too fast above 200 kt, or too slowly under them.
    pub wrong: [bool; 2],
}

impl Pitch {
    /// Looks at the failures. `middle` is the simulator's one tab in degrees: that between both.
    pub fn step(&mut self, middle: f64, airspeed: f64, stays: bool, apart: bool) {
        let fast = airspeed < CHANGES;
        self.fast = stays.then(|| self.fast.unwrap_or(fast));
        self.slow = !self.fast.unwrap_or(fast);
        self.stuck = apart.then(|| self.stuck.unwrap_or(middle));
        self.wrong = [self.fast == Some(true) && airspeed > CHANGES, self.fast == Some(false) && airspeed < CHANGES];
    }

    /// The speed of the motor that runs, of the fast one's.
    pub fn speed(&self) -> f64 {
        if self.slow { 1.0 / FASTER } else { 1.0 }
    }

    /// How much of a movement of the simulator's trim is left: the slow motor does less, and one tab that moves does
    /// half of what both do.
    pub fn share(&self) -> f64 {
        if self.stuck.is_some() { self.speed() / 2.0 } else { self.speed() }
    }

    /// Degrees of the left and the right tab.
    pub fn tabs(&self, middle: f64) -> [f64; 2] {
        self.stuck.map_or([middle; 2], |right| [2.0 * middle - right, right])
    }

    /// They are too far apart.
    pub fn asymmetric(&self, middle: f64) -> bool {
        let [left, right] = self.tabs(middle);
        (left - right).abs() > APART
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const JAM: Felt = Felt { jams: true, parts: true, stands: false, push: 0.0, stick: None };
    const FLIES: Felt = Felt { jams: false, ..JAM };

    /// The simulator's control while the pilot holds the stick there, for some seconds at 20 pictures each. It reports
    /// the stick again only when that moves, or always.
    fn held(axis: &mut Axis, at: &mut f64, stick: f64, felt: Felt, seconds: f64, always: bool) {
        *at = stick;
        for _ in 0..(seconds * 20.0) as u32 {
            *at = axis.step(*at, felt, 0.05).unwrap_or(*at);
            if always && axis.set.is_some() {
                let place = *at;
                assert!(axis.step(stick, felt, 0.0).is_none_or(|set| (set - place).abs() < 1e-9));
            }
        }
    }

    #[test]
    fn a_jam_holds_the_surfaces_until_the_unit_opens_and_then_half_is_left() {
        for always in [false, true] {
            let (mut axis, mut at) = (Axis::default(), 0.0);
            held(&mut axis, &mut at, 0.1, FLIES, 1.0, always);
            assert_eq!((at, axis.set), (0.1, None));
            held(&mut axis, &mut at, 0.1, JAM, 1.0, always);
            held(&mut axis, &mut at, 0.6, JAM, 5.0, always);
            assert!((at - 0.1).abs() < 1e-9 && !axis.open, "not pushed hard: {at}");
            held(&mut axis, &mut at, -0.9, JAM, 0.5, always);
            assert!((at - 0.1).abs() < 1e-9 && !axis.open, "not long enough");
            held(&mut axis, &mut at, -0.9, JAM, 1.0, always);
            assert!((at + 0.4).abs() < 1e-9 && axis.open, "{at}");
            assert_eq!(axis.surfaces(), [-0.9, 0.1]);
            held(&mut axis, &mut at, 0.5, JAM, 0.1, always);
            assert!((at - 0.3).abs() < 1e-9, "{at}");
        }
    }

    #[test]
    fn a_unit_closes_only_on_the_ground_and_not_while_the_jam_is_there() {
        let (mut axis, mut at) = (Axis::default(), 0.0);
        axis.step(0.0, JAM, 0.05);
        held(&mut axis, &mut at, 1.0, JAM, 2.0, false);
        held(&mut axis, &mut at, 0.8, Felt { stands: true, ..JAM }, 1.0, false);
        assert!(axis.open);
        held(&mut axis, &mut at, 0.8, FLIES, 1.0, false);
        assert!(axis.open && (at - 0.4).abs() < 1e-9, "the other surface hangs loose: {at}");
        held(&mut axis, &mut at, 0.8, Felt { stands: true, ..FLIES }, 1.0, false);
        assert!(!axis.open && at == 0.8 && axis.set.is_none(), "{at}");
    }

    #[test]
    fn a_stick_that_the_simulator_follows_slowly_opens_the_unit_too() {
        let mut axis = Axis::default();
        axis.step(0.0, JAM, 0.05);
        // the simulator gets a little way towards the stick in each picture, and is put back
        let felt = Felt { stick: Some(-0.8), ..JAM };
        for _ in 0..30 {
            axis.step(-0.05, felt, 0.05);
        }
        assert!(axis.open);
        assert_eq!(axis.step(-0.05, felt, 0.05), Some(-0.4));
        axis.step(-0.4, Felt { stands: true, ..FLIES }, 0.05);
        assert_eq!(axis.wanted, -0.8, "and when all is well again the simulator gets the stick's place");
    }

    #[test]
    fn a_rudder_stays_jammed_however_hard_it_is_pushed() {
        let (mut axis, mut at) = (Axis::default(), 0.0);
        axis.step(0.0, Felt { parts: false, ..JAM }, 0.05);
        held(&mut axis, &mut at, 1.0, Felt { parts: false, ..JAM }, 9.0, false);
        assert_eq!((at, axis.open), (0.0, false));
        held(&mut axis, &mut at, 0.7, FLIES, 0.1, false);
        assert_eq!(at, 0.7);
    }

    #[test]
    fn a_push_comes_on_top_and_does_not_grow() {
        let (mut axis, mut at) = (Axis::default(), 0.0);
        held(&mut axis, &mut at, 0.2, Felt { push: -0.3, ..FLIES }, 3.0, false);
        assert!((at + 0.1).abs() < 1e-9 && axis.wanted == 0.2, "{at}");
        // when it ends the simulator gets the pilot's place back
        assert_eq!(axis.step(at, FLIES, 0.05), Some(0.2));
        assert_eq!(axis.step(0.2, FLIES, 0.05), None);
    }

    #[test]
    fn the_trim_runs_fast_below_200_kt_and_slowly_above() {
        let mut pitch = Pitch::default();
        for (airspeed, share) in [(150.0, 1.0), (199.0, 1.0), (201.0, 0.5), (150.0, 1.0)] {
            pitch.step(5.0, airspeed, false, false);
            assert_eq!(pitch.share(), share, "{airspeed}");
        }
    }

    #[test]
    fn a_trim_speed_that_stays_is_wrong_on_one_side_of_200_kt() {
        for (begins, wrong_at, share, wrong) in [(160.0, 230.0, 1.0, [true, false]), (230.0, 160.0, 0.5, [false, true])]
        {
            let mut pitch = Pitch::default();
            pitch.step(5.0, begins, false, false);
            assert_eq!((pitch.wrong, pitch.share()), ([false; 2], share));
            pitch.step(5.0, begins, true, false);
            assert_eq!((pitch.wrong, pitch.share()), ([false; 2], share));
            pitch.step(5.0, wrong_at, true, false);
            assert_eq!((pitch.wrong, pitch.share()), (wrong, share));
        }
    }

    #[test]
    fn a_tab_that_is_stuck_leaves_the_other_one_and_half_the_trim() {
        let mut pitch = Pitch::default();
        pitch.step(5.0, 210.0, false, true);
        assert_eq!((pitch.tabs(5.0), pitch.share(), pitch.asymmetric(5.9)), ([5.0; 2], 0.25, false), "slow motor");
        pitch.step(6.2, 210.0, false, true);
        assert!(pitch.asymmetric(6.2) && (pitch.tabs(6.2)[0] - 7.4).abs() < 1e-9 && pitch.tabs(6.2)[1] == 5.0);
    }
}
