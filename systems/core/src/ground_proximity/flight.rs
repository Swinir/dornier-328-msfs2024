//! What the ground proximity warning remembers of the flight: whether it climbs out or not, how high it was, and how
//! fast the ground comes nearer. AOM volume 2, PDF pages 892, 895 and 897.
use super::Inputs;
use super::curves::{Climb, Situation};

/// Seconds over which the change of the radio height is smoothed, so that a wall or a roof is no mountain: estimate.
const SMOOTH: f64 = 2.0;
/// Feet under which an approach that is broken off counts as a go-around: page 892.
const GO_AROUND: f64 = 245.0;
/// When the climb is over, "by climb performance and time" on page 892. The height is the upper end of mode 3's chart;
/// the seconds above a lower height, for an aircraft that levels off, are estimates.
const CLIMBED: f64 = 1500.0;
const LEVEL: (f64, f64) = (700.0, 60.0);

/// What it remembers.
#[derive(Debug, Default, Clone)]
pub struct Flight {
    /// The smoothed radio height, and the last one.
    slow: Option<f64>,
    last: Option<f64>,
    stands: bool,
    /// The gear and the flaps were set for landing.
    set: bool,
    /// The greatest height and the highest altitude of the climb.
    climb: Option<(f64, f64)>,
    level: f64,
}

/// What has just happened.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub struct News {
    /// The wheels have touched the ground.
    pub landed: bool,
    /// An approach was broken off low over the ground.
    pub goes_around: bool,
}

impl Flight {
    /// One step at this radio height.
    pub fn step(&mut self, inputs: &Inputs, height: f64, seconds: f64) -> (Situation, News) {
        let slow = self.slow.get_or_insert(height);
        let closure = (*slow - height) / SMOOTH * 60.0;
        *slow += (height - *slow) * (seconds / SMOOTH).min(1.0);

        let set = inputs.gear && inputs.flaps;
        let left = std::mem::replace(&mut self.set, set) && !set;
        let goes_around = left && !inputs.on_ground && height < GO_AROUND;
        let stood = std::mem::replace(&mut self.stands, inputs.on_ground);
        let landed = inputs.on_ground && !stood;
        // on the ground a take-off is next once the flaps are not set for landing any more; before that a hop after the
        // touchdown would count as one. Estimate
        if inputs.on_ground || goes_around {
            self.climb = (goes_around || !inputs.flaps).then_some((height, inputs.altitude));
            self.level = 0.0;
        }
        if let Some((reached, highest)) = &mut self.climb {
            (*reached, *highest) = (reached.max(height), highest.max(inputs.altitude));
            self.level += if *reached > LEVEL.0 { seconds } else { 0.0 };
        }
        if self.climb.is_some_and(|(reached, _)| reached >= CLIMBED) || self.level >= LEVEL.1 {
            self.climb = None;
        }
        self.last = Some(height);
        let climb = self.climb.map(|(reached, highest)| Climb { reached, lost: highest - inputs.altitude });
        let situation = Situation {
            height,
            airspeed: inputs.airspeed,
            sink: inputs.sink,
            closure,
            gear: inputs.gear,
            flaps: inputs.flaps || inputs.flaps_button && inputs.buttons,
            climb,
            below: inputs.below,
        };
        (situation, News { landed, goes_around })
    }

    /// The radio height before this step.
    pub fn last(&self) -> Option<f64> {
        self.last
    }
}
