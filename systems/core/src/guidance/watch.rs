//! What the computer notices by itself: a sensor that is gone, a mode that it gives up, an aircraft that is out of trim.
//! The messages are on PDF pages 153 to 155, 648 and 653 of AOM volume 2, and on pages 238 to 243 of the quick reference
//! handbook. No manual of the turboprop tells how long it waits.
use super::inputs::Inputs;

/// Seconds without heading, and without air data, before a mode is given up. The first is the jet's, the second an
/// estimate.
pub const WAITS: f64 = 2.0;
/// The same without the beam. Jet.
pub const WAITS_BEAM: f64 = 30.0;

/// The part of a surface's way that the autopilot holds steadily when the aircraft is out of trim, aileron then
/// elevator, and the part that it should have trimmed away. Estimates, as all numbers from here on; the aileron's is
/// what the simulator's autopilot, our servo, can reach: it gives up at about a third (seen there on 2027-01-01).
const MISTRIM: [f64; 2] = [0.2, 1.0 / 3.0];
/// See [`MISTRIM`].
const PULLS: f64 = 0.05;
/// Seconds of it before the crew is told.
const STEADY: f64 = 5.0;
/// The part of its way that a trim moves at least in this time.
const MOVES: f64 = 1e-3;
/// Degrees of pitch that a jammed elevator leaves between what is wanted and what is flown, and for how many seconds.
const LOAD: (f64, f64) = (1.0, 1.0);

/// Messages that stay until the crew acknowledges them or chooses a mode again.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub struct Notes {
    /// FGC HDG HLD OFF: the heading was lost, the wings are only levelled.
    pub heading_hold: bool,
    /// FGC LAT MODE OFF.
    pub lateral: bool,
    /// FGC VERT MODE OFF.
    pub vertical: bool,
    /// FGC NAV SOURCE: the button does not go with the source, or the source was changed under a mode.
    pub source: bool,
}

/// For how many seconds something has been missing on the coupled side.
#[derive(Debug, Default, Clone, Copy)]
pub struct Missing {
    /// Attitude and heading.
    pub heading: f64,
    /// Speed and altitude.
    pub air: f64,
    /// The station of the radio mode that is armed or flown.
    pub beam: f64,
    /// The glideslope that is flown.
    pub glide: f64,
    /// The FMS profile that VNAV flies.
    pub profile: f64,
}

/// Counts the seconds of something, from 0 each time that it begins.
pub fn count(since: &mut f64, there: bool, seconds: f64) {
    *since = if there { *since + seconds } else { 0.0 };
}

/// Whether the autopilot's surfaces and the trim do what they should.
#[derive(Debug, Default, Clone)]
pub struct Surfaces {
    /// EL TRIM FAIL: until the autopilot is off.
    pub no_trim: bool,
    /// EL MISTRIM: 1 for NOSE UP, -1 for NOSE DN. What is out of trim nose up is held down by the autopilot.
    pub pitch: i8,
    /// AIL MISTRIM: the way to trim, 1 for the right.
    pub roll: i8,
    /// ELEV DISC LOAD HI: until the elevator is free.
    pub load: bool,
    /// Seconds of a steady pull, of one that the trim should take over, of a steady roll, and of the load.
    since: [f64; 4],
    trim: f64,
    /// The signs of both efforts.
    ways: [f64; 2],
}

impl Surfaces {
    /// One step. `flies`: the servos hold the surfaces. `missed`: degrees of pitch between what is wanted and flown.
    pub(super) fn step(&mut self, inputs: &Inputs, flies: bool, missed: f64, seconds: f64) {
        let [_, jams] = inputs.jammed;
        self.load &= jams;
        if !flies {
            *self = Surfaces { load: self.load, ..Default::default() };
            return;
        }
        let ways = inputs.efforts.map(f64::signum);
        let same = [0, 1].map(|i| ways[i] == self.ways[i]);
        let [roll, pull] = inputs.efforts;
        let [pulls, untrimmed, rolls, loads] = &mut self.since;
        count(pulls, same[1] && pull.abs() > MISTRIM[1], seconds);
        count(rolls, same[0] && roll.abs() > MISTRIM[0], seconds);
        let moved = (inputs.trim - self.trim).abs() > MOVES;
        // the jam itself cuts the automatic trim off, PDF page 343: that is not its failure
        count(untrimmed, same[1] && pull.abs() > PULLS && !moved && !jams, seconds);
        if *untrimmed == 0.0 {
            self.trim = inputs.trim;
        }
        count(loads, jams && missed.abs() > LOAD.0, seconds);
        self.no_trim |= *untrimmed >= STEADY;
        self.load |= *loads >= LOAD.1;
        self.pitch = if *pulls >= STEADY { -ways[1] as i8 } else { 0 };
        self.roll = if *rolls >= STEADY { ways[0] as i8 } else { 0 };
        self.ways = ways;
    }
}
