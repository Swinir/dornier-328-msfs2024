//! The others: where they are, how they move, and how much they matter.
use super::threat::{self, Level};

/// How much one matters. The numbers are those that the screens read.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub enum Seen {
    /// Not at all: it is on the ground.
    #[default]
    Not,
    /// Other traffic: a hollow diamond.
    Other,
    /// Within 6 nautical miles and 1,200 ft: a filled diamond.
    Near,
    /// A traffic advisory: an amber disc.
    Alert,
    /// A resolution advisory: a red square.
    Threat,
}

/// News of the traffic.
#[derive(Debug, Default, Clone)]
pub struct Reading {
    /// Seconds of the simulator's time.
    pub time: f64,
    /// Our own latitude and longitude in degrees.
    pub place: [f64; 2],
    /// Our own altitude over the sea in feet, measured as that of the others.
    pub altitude: f64,
    /// Number, latitude, longitude and altitude of each.
    pub others: Vec<(u32, [f64; 2], f64)>,
}

/// One of them.
#[derive(Debug, Default, Clone, Copy)]
pub struct Track {
    /// Its number, never 0.
    pub id: u32,
    /// How much it matters.
    pub seen: Seen,
    /// Feet a minute.
    pub climb: f64,
    /// Nautical miles to the north and to the east of us.
    pub away: [f64; 2],
    /// Nautical miles a second.
    pub speed: [f64; 2],
    /// Feet above us.
    pub above: f64,
    altitude: f64,
    /// How often it was read.
    age: u32,
    /// Readings for which it has not mattered so much any more.
    calmer: u32,
}

/// Of each new speed this much counts, against the simulator's uneven time: estimate.
const FRESH: f64 = 0.4;
/// Readings from which its speed counts.
const KNOWN: u32 = 3;
/// Readings for which an alert stays when its cause goes, so that it does not flicker: estimate.
const LINGERS: u32 = 4;
/// Page 883: nautical miles and feet of near traffic.
const NEAR: (f64, f64) = (6.0, 1200.0);

/// All of them.
#[derive(Debug, Default, Clone)]
pub struct Tracks {
    all: Vec<Track>,
    time: f64,
}

impl Tracks {
    /// Every one.
    pub fn all(&self) -> impl Iterator<Item = &Track> {
        self.all.iter()
    }

    /// Those that matter so much.
    pub fn seen(&self, seen: Seen) -> impl Iterator<Item = &Track> {
        self.all.iter().filter(move |track| track.seen == seen)
    }

    /// News of them. Whoever is not in it is gone.
    pub fn take(&mut self, reading: &Reading) {
        let seconds = reading.time - self.time;
        self.time = reading.time;
        let [north, east] = reading.place;
        let old = std::mem::take(&mut self.all);
        for &(id, place, altitude) in &reading.others {
            // the shorter way round the date line
            let turn = (place[1] - east + 540.0).rem_euclid(360.0) - 180.0;
            let away = [(place[0] - north) * 60.0, turn * 60.0 * north.to_radians().cos()];
            let new = Track { id, away, altitude, above: altitude - reading.altitude, age: 1, ..Default::default() };
            let last = old.iter().find(|track| track.id == id).filter(|_| seconds > 0.0 && seconds < 5.0);
            self.all.push(last.map_or(new, |last| {
                let fresh = if last.age == 1 { 1.0 } else { FRESH };
                let toward = |old: f64, new: f64| old + fresh * (new - old);
                Track {
                    climb: toward(last.climb, (altitude - last.altitude) / seconds * 60.0),
                    speed: [0, 1].map(|i| toward(last.speed[i], (away[i] - last.away[i]) / seconds)),
                    age: last.age + 1,
                    seen: last.seen,
                    calmer: last.calmer,
                    ..new
                }
            }));
        }
    }

    /// How much each of them matters now. True when one has just become an alert. `ground` is the ground's altitude, if
    /// it is near enough to matter.
    pub fn judge(&mut self, level: Level, climb: f64, ground: Option<f64>, stands: bool, commands: bool) -> bool {
        let mut news = false;
        for track in &mut self.all {
            let now = track.matters(level, climb, ground, stands, commands);
            // a threat ends when it goes away, but an alert that stays an alert is not said again
            let calmer = now < track.seen && track.seen >= Seen::Alert;
            track.calmer = if calmer { track.calmer + 1 } else { 0 };
            if track.seen == Seen::Threat && !commands || !calmer || track.calmer >= LINGERS || stands {
                news |= now == Seen::Alert && track.seen < Seen::Alert;
                (track.seen, track.calmer) = (now, 0);
            }
        }
        news
    }
}

impl Track {
    fn matters(&self, level: Level, climb: f64, ground: Option<f64>, stands: bool, commands: bool) -> Seen {
        if ground.is_some_and(|ground| self.altitude < ground + threat::ALOFT) {
            return Seen::Not;
        }
        let vertical = self.climb - climb;
        let known = self.age >= KNOWN && !stands;
        let stays = |zone: threat::Zone| self.seen == Seen::Threat && zone.stays(self);
        if known && commands && level.command.is_some_and(|zone| stays(zone) || zone.threatens(self, vertical, true)) {
            return Seen::Threat;
        }
        if known && level.alert.threatens(self, vertical, false) {
            return Seen::Alert;
        }
        let near = self.away[0].hypot(self.away[1]) <= NEAR.0 && self.above.abs() <= NEAR.1;
        if near { Seen::Near } else { Seen::Other }
    }
}
