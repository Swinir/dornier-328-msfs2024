//! The test buttons of the flight controls. TRIM TEST: a trim that was just operated runs back while it is held.
//! TEST TAB LOCK: the rudder limiter's actuator goes to the lock while it is held. AOM volume 2, PDF pages 323 and 355.

/// Steps in which a trim must have moved to be the one that is tested: 10 seconds, an estimate.
const RECENT: u32 = 200;
/// Of a trim's whole way, in a second: estimate.
const SPEED: f64 = 1.0 / 30.0;
/// Less than this part of the way is no movement.
const NOISE: f64 = 1e-4;

/// Steps the tab lock's actuator takes each way: 5 seconds, PDF page 355. Page 323 says 6.
const TRAVEL: u32 = 100;

/// The test of the rudder's tab lock.
#[derive(Debug, Default, Clone)]
pub struct TabLock {
    way: u32,
    locked: bool,
}

impl TabLock {
    /// `held` is the button, `moves` whether the normal motor can run. Gives whether the light ACTR GO is on.
    pub fn step(&mut self, held: bool, moves: bool, due: u32) -> bool {
        if moves {
            self.way = if held { (self.way + due).min(TRAVEL) } else { self.way.saturating_sub(due) };
            self.locked = self.way == TRAVEL || self.way > 0 && self.locked;
        }
        self.locked
    }
}

/// One trim.
#[derive(Debug, Default, Clone)]
pub struct Trim {
    last: Option<f64>,
    way: f64,
    age: u32,
}

impl Trim {
    /// One step with the trim's place, 0 to 1. Gives the new place while the button moves it.
    pub fn step(&mut self, place: f64, tests: bool, seconds: f64) -> Option<f64> {
        let last = self.last.replace(place).unwrap_or(place);
        if tests {
            let to = (place - self.way * SPEED * seconds).clamp(0.0, 1.0);
            self.last = Some(to);
            return (self.way != 0.0 && to != place).then_some(to);
        }
        self.age += 1;
        if (place - last).abs() > NOISE {
            (self.way, self.age) = ((place - last).signum(), 0);
        } else if self.age > RECENT {
            self.way = 0.0;
        }
        None
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_trim_that_was_operated_runs_back_while_the_button_is_held() {
        for (moved, back) in [(0.52, -1.0), (0.48, 1.0)] {
            let mut trim = Trim::default();
            assert_eq!([0.5, moved].map(|place| trim.step(place, false, 0.05)), [None; 2]);
            let mut place = moved;
            (0..20).for_each(|_| place = trim.step(place, true, 0.05).expect("it runs"));
            assert!((place - moved - back / 30.0).abs() < 1e-9);
            assert_eq!(trim.step(place, false, 0.05), None);
        }
    }

    #[test]
    fn one_that_nobody_has_touched_stays() {
        let mut trim = Trim::default();
        assert_eq!([false, true, true].map(|tests| trim.step(0.5, tests, 0.05)), [None; 3]);
        trim.step(0.6, false, 0.05);
        (0..=RECENT).for_each(|_| assert_eq!(trim.step(0.6, false, 0.05), None));
        assert_eq!(trim.step(0.6, true, 0.05), None, "that was too long ago");
    }
}
