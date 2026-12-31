//! When another aircraft is a danger: table 2 and pages 24 to 29 of the FAA's booklet.
use super::tracks::Track;

/// Feet over the estimated ground under which another aircraft counts as standing there, and our own height from which
/// nobody asks: the booklet's page 28.
pub const ALOFT: f64 = 360.0;
const HIGH: f64 = 1750.0;

/// The altitude of the ground under us, if it matters.
pub fn ground(height: f64, altitude: f64) -> Option<f64> {
    (height < HIGH).then_some(altitude - height)
}

/// A protected space.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Zone {
    /// Seconds to the closest approach.
    seconds: f64,
    /// Nautical miles that alone are too near.
    miles: f64,
    /// Feet that alone are too near.
    feet: f64,
}

/// How sensitive it is.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Level {
    /// The space of the traffic advisory.
    pub alert: Zone,
    /// That of the resolution advisory.
    pub command: Option<Zone>,
    /// Feet that a command wants between the two.
    pub wanted: f64,
}

/// Nautical miles squared a second at which two that are near each other still count as closing: estimate.
const SLOWLY: f64 = 0.003;

impl Level {
    /// Table 2, by the height over the ground at first and by the pressure altitude above that.
    pub fn of(height: f64, pressure: f64) -> Level {
        let zone = |seconds, miles, feet| Zone { seconds, miles, feet };
        let level = |alert, command, wanted| Level { alert, command: Some(command), wanted };
        match (height, pressure) {
            (..1000.0, _) => Level { alert: zone(20.0, 0.30, 850.0), command: None, wanted: 300.0 },
            (..2350.0, _) => level(zone(25.0, 0.33, 850.0), zone(15.0, 0.20, 600.0), 300.0),
            (_, ..5000.0) => level(zone(30.0, 0.48, 850.0), zone(20.0, 0.35, 600.0), 300.0),
            (_, ..10000.0) => level(zone(40.0, 0.75, 850.0), zone(25.0, 0.55, 600.0), 350.0),
            (_, ..20000.0) => level(zone(45.0, 1.00, 850.0), zone(30.0, 0.80, 600.0), 400.0),
            _ => level(zone(48.0, 1.30, 850.0), zone(35.0, 1.10, 700.0), 600.0),
        }
    }
}

impl Zone {
    /// Whether one comes into it. `vertical` is in feet a minute, positive when the other one rises against us. With
    /// `aside` one that will pass far enough beside us does not count; that this is the zone's own radius is an estimate.
    pub fn threatens(&self, track: &Track, vertical: f64, aside: bool) -> bool {
        let range = track.away[0].hypot(track.away[1]);
        // nautical miles squared a second
        let grows = track.away[0] * track.speed[0] + track.away[1] * track.speed[1];
        let near = if range <= self.miles {
            grows < SLOWLY
        } else {
            grows < 0.0 && (self.miles * self.miles - range * range) / grows <= self.seconds
        };
        let above = track.above;
        let meets = above * vertical < 0.0 && -above / (vertical / 60.0) <= self.seconds;
        let passes = aside && closest(track).1 > self.miles;
        near && !passes && (above.abs() <= self.feet || meets)
    }

    /// Whether one that was a threat still is, for a command lasts until the two have passed: the booklet's page 33. How
    /// much further beside us it has to go by is an estimate.
    pub fn stays(&self, track: &Track) -> bool {
        let (seconds, miles) = closest(track);
        seconds > 0.0 && miles <= 1.5 * self.miles
    }
}

/// Seconds until two are closest, and the nautical miles between them then.
pub fn closest(track: &Track) -> (f64, f64) {
    let ([north, east], [up, right]) = (track.away, track.speed);
    let fast = up * up + right * right;
    let seconds = if fast > 1e-9 { (-(north * up + east * right) / fast).max(0.0) } else { 0.0 };
    (seconds, (north + up * seconds).hypot(east + right * seconds))
}
