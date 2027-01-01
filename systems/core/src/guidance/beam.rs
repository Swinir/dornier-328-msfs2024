//! What the computer knows of the beam that is armed or flown: how long, how fast the needle moves, capture or track,
//! and the cone over a VOR; and the same for the route of the FMS. AOM volume 2, PDF pages 161 to 165; "jet" is the
//! training manual ATA 22 of the 328-300.
use super::feel::KNOT;
use super::inputs::{Inputs, Radio, Source};
use super::lateral::Mode;
use super::laws::beam::{Beside, Gain};
use super::laws::{glideslope, heading};
use super::limits;
use super::rate::Rate;

/// Feet of a mile.
const MILE: f64 = 6076.12;

/// Seconds a mode waits at least before it captures. Jet, page 33.
const ARMED: f64 = 3.0;
/// Millivolts of a degree: VOR and localizer. Two dots are 10 and 2.5 degrees (general knowledge).
const PER_DEGREE: [f64; 2] = [15.0, 60.0];
/// Feet taken to a VOR that no DME measures. Estimate.
const SOMEWHERE: f64 = 60_000.0;
/// Seconds over which the wind's angle is evened out. Estimate.
const EVEN: f64 = 10.0;
/// Seconds from the capture, millivolts, and feet a second across, under which a beam is tracked: localizer, VOR.
/// With the bank under 6 degrees. Jet, pages 33 to 35.
const TRACKS: [(f64, f64, f64); 2] = [(30.0, 20.0, 30.0), (90.0, f64::INFINITY, 50.0)];
/// Over a VOR, jet, page 35: it begins this long into the track; without DME beyond these millivolts, growing by these
/// a second; it ends this long after the flag has turned, and longer when high or slow, within these millivolts and
/// under these feet a second.
const CONE: (f64, f64, f64, f64, f64, f64) = (3.0, 75.0, 8.0, 3.0, 75.0, 25.0);
/// Seconds after that at which it ends whatever the needle shows: after a large change of course the aircraft would
/// otherwise fly on beside the new beam for many miles. Estimate, ours.
const LONGEST: f64 = 30.0;
/// Feet of height for each mile of DME under which the VOR is taken to be below. Our reading of "under a quarter of
/// the altitude": miles against thousands of feet.
const BELOW: f64 = 4000.0;
/// Close beams are followed more gently than the needle's speed would suggest: localizer, VOR. Estimates.
const GAINS: [Gain; 2] = [Gain { near: 15.0, damp: 4.0 }, Gain { near: 25.0, damp: 7.0 }];
/// The same for a leg of the FMS; the miles within which it is captured whatever the heading does; and the degrees by
/// which its course jumps at least when the next leg is flown. Estimates.
const ROUTE: Gain = Gain { near: 20.0, damp: 5.0 };
const CLOSE: f64 = 1.0;
const ANOTHER: f64 = 2.0;

/// The beam of the radio mode that is armed or flown.
#[derive(Debug, Default, Clone)]
pub struct Beam {
    tuned: (Source, f64),
    /// Seconds armed, or since the capture.
    since: f64,
    /// Past the capture: the beam is tracked.
    pub track: bool,
    tracked: f64,
    /// Over a VOR: the radio is not listened to and the course is flown. OS.
    pub station: bool,
    turned: f64,
    from: bool,
    needle: Rate,
    wind: f64,
    /// Miles beside the leg of the FMS, and its course.
    aside: Rate,
    leg: f64,
}

/// The course to fly to, and millivolts of deviation from it: on the back course both the other way round.
fn signal(radio: &Radio, mode: Mode) -> (f64, f64) {
    let back = mode == Mode::BackCourse;
    if back { (radio.course + 180.0, -radio.deviation) } else { (radio.course, radio.deviation) }
}

/// 0 for a localizer, 1 for a VOR.
fn kind(mode: Mode) -> usize {
    usize::from(mode.source() == Some(Source::Vor))
}

impl Beam {
    /// Nothing seen yet of the station that is tuned.
    pub fn new(radio: &Radio) -> Self {
        Beam { tuned: (radio.source, radio.frequency), from: radio.from, ..Default::default() }
    }

    /// Whether the radio still has the same station.
    pub fn same(&self, radio: &Radio) -> bool {
        self.tuned == (radio.source, radio.frequency)
    }

    /// The beam was caught now.
    pub fn capture(&mut self) {
        (self.since, self.track, self.tracked, self.station) = (0.0, false, 0.0, false);
    }

    /// Feet to the transmitter.
    fn distance(inputs: &Inputs, radio: &Radio, mode: Mode) -> f64 {
        let otherwise = || if kind(mode) == 1 { SOMEWHERE } else { glideslope::to_localizer(inputs) };
        radio.distance.map_or_else(otherwise, |miles| miles * MILE)
    }

    fn beside(&self, inputs: &Inputs, radio: &Radio, mode: Mode) -> Beside {
        let (course, millivolts) = signal(radio, mode);
        let distance = Self::distance(inputs, radio, mode);
        let per_degree = PER_DEGREE[1 - kind(mode)];
        let flip = if mode == Mode::BackCourse { -1.0 } else { 1.0 };
        Beside {
            millivolts,
            feet: distance * (millivolts / per_degree).to_radians().tan(),
            closing: -flip * distance * (self.needle.each_second / per_degree).to_radians(),
            across: limits::turn(course, inputs.heading),
            speed: inputs.true_speed * KNOT / 0.3048,
        }
    }

    /// One step, armed or flown.
    pub fn step(&mut self, inputs: &Inputs, radio: &Radio, mode: Mode, seconds: f64) {
        self.since += seconds;
        if radio.received {
            self.needle.step(radio.deviation, seconds);
        }
        if mode == Mode::Lnav {
            self.measure(inputs, radio, seconds);
            return;
        }
        let turned = radio.from != self.from;
        if self.station {
            self.turned = if turned { self.turned + seconds } else { 0.0 };
            self.leave(inputs, radio, mode);
            return;
        }
        self.from = radio.from;
        if !self.track {
            return;
        }
        self.tracked += seconds;
        let (course, _) = signal(radio, mode);
        self.wind += (limits::turn(course, inputs.heading) - self.wind) * seconds / EVEN;
        if kind(mode) == 1 && self.tracked >= CONE.0 {
            let grows = self.needle.each_second * radio.deviation.signum();
            let wild = radio.deviation.abs() > CONE.1 && grows > CONE.2;
            let below = radio.distance.map(|miles| miles < inputs.altitude / BELOW);
            self.station = below.unwrap_or(wild);
            self.turned = 0.0;
        }
    }

    /// How fast the line of the FMS comes nearer. On a new leg it begins with what the heading says.
    fn measure(&mut self, inputs: &Inputs, radio: &Radio, seconds: f64) {
        if !radio.received {
            return;
        }
        if self.aside.last.is_none() || limits::turn(self.leg, radio.course).abs() > ANOTHER {
            let across = limits::turn(radio.course, inputs.heading).to_radians();
            let miles = inputs.true_speed * KNOT / 0.3048 * across.sin() / MILE;
            self.aside = Rate { last: None, each_second: miles };
        }
        self.leg = radio.course;
        self.aside.step(radio.aside, seconds);
    }

    /// What the aircraft does beside the line of the FMS: the line is to the left when the aircraft is to its right.
    fn route(&self, inputs: &Inputs, radio: &Radio) -> Beside {
        let feet = -radio.aside * MILE;
        Beside {
            // for the capture alone: close, or within the reach of the turn toward the line
            millivolts: if radio.aside.abs() <= CLOSE { 0.0 } else { 100.0 * feet.signum() },
            feet,
            closing: self.aside.each_second * MILE,
            across: limits::turn(radio.course, inputs.heading),
            speed: inputs.true_speed * KNOT / 0.3048,
        }
    }

    fn leave(&mut self, inputs: &Inputs, radio: &Radio, mode: Mode) {
        // longer when high or slow: the seconds it takes to fly half the height
        let longer = 0.5 * inputs.altitude.max(0.0) / (inputs.true_speed.max(100.0) * KNOT / 0.3048);
        let beside = self.beside(inputs, radio, mode);
        let due = self.turned - (CONE.3 + longer);
        let near = radio.deviation.abs() < CONE.4 && beside.closing.abs() < CONE.5;
        if radio.received && due >= 0.0 && (near || due >= LONGEST) {
            self.capture();
        }
    }

    /// Whether the armed mode captures now.
    pub fn trips(&self, inputs: &Inputs, radio: &Radio, mode: Mode) -> bool {
        let beside = if mode == Mode::Lnav { self.route(inputs, radio) } else { self.beside(inputs, radio, mode) };
        radio.received && self.since >= ARMED && beside.trips(Self::banks(mode, false))
    }

    /// Degrees of bank at most. Jet, page 49; a localizer as anything, PDF page 160.
    fn banks(mode: Mode, track: bool) -> f64 {
        match mode {
            Mode::Lnav => limits::BANKS_HEADING[0],
            Mode::Vor if !track => 24.0,
            Mode::VorApproach if !track => 30.0,
            Mode::Vor | Mode::VorApproach => 14.0,
            _ => limits::BANK,
        }
    }

    /// Degrees of bank to fly, and degrees a second to roll there with (jet, pages 33 and 49).
    pub fn bank(&mut self, inputs: &Inputs, radio: &Radio, mode: Mode) -> (f64, f64) {
        let most = Self::banks(mode, self.track || self.station);
        let rate = match mode {
            Mode::Vor => 4.0,
            Mode::VorApproach => 7.0,
            _ if self.track => 5.5,
            _ => 7.0,
        };
        let (course, _) = signal(radio, mode);
        if mode == Mode::Lnav {
            let bank = if radio.received { self.route(inputs, radio).bank(ROUTE, most) } else { 0.0 };
            return (bank, rate);
        }
        if self.station || !radio.received {
            // the course itself, against the wind that the track has shown
            return (heading::bank(inputs.heading, course + self.wind, inputs.true_speed, most), rate);
        }
        let beside = self.beside(inputs, radio, mode);
        let wanted = beside.bank(GAINS[kind(mode)], most);
        let (after, within, across) = TRACKS[kind(mode)];
        if !self.track
            && self.since >= after
            && radio.deviation.abs() < within
            && beside.closing.abs() < across
            && inputs.bank.abs() < 6.0
        {
            (self.track, self.wind) = (true, beside.across);
        }
        (wanted, rate)
    }
}
