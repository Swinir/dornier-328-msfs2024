//! A made-up VOR, ILS and route for the made-up aircraft: what is shown at the place where it is.
use super::aircraft::Aircraft;
use crate::guidance::feel::{GRAVITY, KNOT};
use crate::guidance::inputs::{Inputs, Radio, Source};
use crate::guidance::limits::turn;

/// Feet of a mile.
const MILE: f64 = 6076.12;

/// Degrees from north to east of the way from one place to another, and feet along the ground between them.
fn way(from: [f64; 2], to: [f64; 2]) -> (f64, f64) {
    let (east, north) = (to[0] - from[0], to[1] - from[1]);
    (east.atan2(north).to_degrees().rem_euclid(360.0), east.hypot(north))
}

/// The place so many feet from another in this direction.
pub fn place(from: [f64; 2], direction: f64, feet: f64) -> [f64; 2] {
    let way = direction.to_radians();
    [from[0] + feet * way.sin(), from[1] + feet * way.cos()]
}

pub struct Vor {
    pub at: [f64; 2],
    /// The course that the crew has set.
    pub course: f64,
}

impl Vor {
    pub fn tell(&self, aircraft: &Aircraft, inputs: &mut Inputs) {
        let (radial, along) = way(self.at, aircraft.at);
        let from = turn(self.course, radial).abs() < 90.0;
        // the needle is to the right when the beam is: left of the radial that is flown from, or to
        let off = if from { turn(radial, self.course) } else { turn(self.course + 180.0, radial) };
        let radio = Radio {
            source: Source::Vor,
            frequency: 113.5,
            received: true,
            course: self.course,
            deviation: (off * 15.0).clamp(-200.0, 200.0),
            glide: None,
            from,
            distance: Some(along.hypot(aircraft.altitude) / MILE),
            ..Default::default()
        };
        inputs.radios = [radio; 2];
    }
}

/// A runway with its localizer past the far end and its glideslope 3 degrees up from 1,000 ft past the near one.
pub struct Ils {
    pub threshold: [f64; 2],
    pub course: f64,
    pub dme: bool,
}

/// Feet of the runway.
const LONG: f64 = 7000.0;

impl Ils {
    pub fn tell(&self, aircraft: &Aircraft, inputs: &mut Inputs) {
        let antenna = place(self.threshold, self.course, LONG + 1000.0);
        let foot = place(self.threshold, self.course, 1000.0);
        let (bearing, along) = way(antenna, aircraft.at);
        // the same side of the runway gives the same needle on both sides of the antenna
        let front = turn(self.course + 180.0, bearing);
        let off = if front.abs() <= 90.0 { front } else { turn(bearing, self.course) };
        let to_foot = way(aircraft.at, foot).1;
        let up = (aircraft.altitude / to_foot).atan().to_degrees();
        let radio = Radio {
            source: Source::Localizer,
            frequency: 110.3,
            received: true,
            course: self.course,
            deviation: (off * 60.0).clamp(-200.0, 200.0),
            glide: Some(((3.0 - up) * 150.0 / 0.7).clamp(-200.0, 200.0)),
            from: false,
            distance: self.dme.then(|| along.hypot(aircraft.altitude) / MILE),
            ..Default::default()
        };
        inputs.radios = [radio; 2];
        inputs.radio_altitude = (aircraft.altitude < 2500.0).then_some(aircraft.altitude);
    }
}

/// The legs of a made-up route, steered as the FMS unit does it: `avionics/src/small/fms_steer.ts`.
pub struct Route {
    places: Vec<[f64; 2]>,
    /// The place that is flown to.
    pub leg: usize,
    /// No steering, as in a holding pattern.
    pub silent: bool,
}

impl Route {
    pub fn new(places: Vec<[f64; 2]>) -> Self {
        Route { places, leg: 1, silent: false }
    }

    pub fn tell(&mut self, aircraft: &Aircraft, inputs: &mut Inputs) {
        let (from, to) = (self.places[self.leg - 1], self.places[self.leg]);
        let (course, _) = way(from, to);
        if let Some(&next) = self.places.get(self.leg + 1) {
            let (bearing, far) = way(aircraft.at, to);
            // the turn begins as far before the place as a bank of 23 degrees needs
            let bend = turn(course, way(to, next).0).abs().min(120.0).to_radians();
            let speed = inputs.true_speed * KNOT / 0.3048;
            let radius = speed * speed / (GRAVITY / 0.3048 * 23_f64.to_radians().tan());
            if far * turn(course, bearing).to_radians().cos() <= radius * (bend / 2.0).tan() {
                self.leg += 1;
            }
        }
        let (course, _) = way(self.places[self.leg - 1], self.places[self.leg]);
        let (bearing, out) = way(self.places[self.leg - 1], aircraft.at);
        let radio = Radio {
            source: Source::Fms,
            received: !self.silent,
            course,
            aside: out * turn(course, bearing).to_radians().sin() / MILE,
            ..Default::default()
        };
        inputs.radios = [radio; 2];
    }
}
