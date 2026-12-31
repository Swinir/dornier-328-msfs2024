//! The heat of the main wheels' four brakes, and what their probes tell: AOM volume 2, PDF pages 713, 714 and 723.
//!
//! No manual gives a brake's mass or how fast it cools. Every number here is an estimate, chosen so that three things
//! come out as the books have them: a normal landing ends near the amber line of 135 degrees, 400 degrees need a stop
//! with full brakes, and five minutes in the wind with the gear down bring a hot brake back under the line (quick
//! reference handbook, PDF page 189). The weight of the aircraft does not count: full brakes always brake alike.

/// Newtons with which one wheel brakes at most: a quarter of 12,000 kg at the 14 ft/s2 of `systems.cfg`. Estimate.
const FORCE: f64 = 12_800.0;
/// Joules that make a brake one degree warmer: about 20 kg of steel. Estimate.
const CAPACITY: f64 = 10_300.0;
/// Seconds in which most of the heat is gone: in still air, and in the wind of [`WIND`] knots. Estimates.
const STILL: f64 = 2_400.0;
const BLOWN: f64 = 200.0;
const WIND: f64 = 180.0;
/// The inner wheels get less air than the outer ones. Estimate.
const AIR: [f64; 4] = [1.0, 0.85, 0.85, 1.0];
/// Seconds that the heat needs from the discs to the probe. Estimate.
const PROBE: f64 = 30.0;
/// Metres a second in a knot.
const KNOT: f64 = 0.514_444;

/// The brakes: outer left, inner left, inner right, outer right.
#[derive(Debug, Clone)]
pub struct Heat {
    /// Degrees Celsius of the discs.
    pub discs: [f64; 4],
    /// Degrees at the probes, which the screens show.
    pub probes: [f64; 4],
    /// How many degrees the probes would change in a minute if it went on so: the magenta line, PDF page 714.
    pub trend: [f64; 4],
    /// The probes that give no signal.
    pub dead: [bool; 4],
}

impl Heat {
    /// Brakes that nobody has used for hours.
    pub fn cold(outside: f64) -> Self {
        Heat { discs: [outside; 4], probes: [outside; 4], trend: [0.0; 4], dead: [false; 4] }
    }

    /// One step. `works` is how hard each side brakes a wheel that turns, 0 to 1, `rolling` the knots over the ground,
    /// `wind` the knots of the air, and `out` whether each main leg is in it.
    pub fn step(&mut self, works: [f64; 2], rolling: f64, (wind, out): (f64, [bool; 2]), outside: f64, seconds: f64) {
        for (i, disc) in self.discs.iter_mut().enumerate() {
            let side = i / 2;
            let blown = if out[side] { wind.max(0.0) / WIND * AIR[i] / BLOWN } else { 0.0 };
            *disc += works[side] * FORCE * rolling.max(0.0) * KNOT / CAPACITY * seconds;
            *disc -= (*disc - outside) * (1.0 / STILL + blown) * seconds;
            let change = (*disc - self.probes[i]) / PROBE;
            self.probes[i] += change * seconds;
            self.trend[i] = change * 60.0;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::clock::STEP;

    /// Slows down on the runway from this speed in knots, with this much of the brakes and this deceleration in m/s2, and
    /// gives the highest that a probe shows in the two minutes from the touch of the pedals.
    fn stopped(mut speed: f64, share: f64, slows: f64) -> f64 {
        let (mut heat, mut most) = (Heat::cold(15.0), 0.0);
        for _ in 0..(120.0 / STEP) as u32 {
            let works = if speed > 0.0 { [share; 2] } else { [0.0; 2] };
            heat.step(works, speed, (speed, [true; 2]), 15.0, STEP);
            speed = (speed - slows / KNOT * STEP).max(0.0);
            most = heat.probes.into_iter().fold(most, f64::max);
        }
        most
    }

    #[test]
    fn a_normal_landing_ends_near_the_amber_line() {
        // reverse and drag do the greater part: 70 kt, two fifths of the brakes
        let most = stopped(70.0, 0.4, 2.5);
        assert!((100.0..160.0).contains(&most), "{most}");
    }

    #[test]
    fn only_a_stop_with_full_brakes_burns_them() {
        let (rejected, firm) = (stopped(108.0, 1.0, 4.3), stopped(90.0, 0.6, 3.5));
        assert!(rejected > 400.0 && rejected < 550.0, "{rejected}");
        assert!(firm < 350.0, "{firm}");
    }

    /// Minutes until all probes are under 135 degrees again, from a hot brake.
    fn cooled(from: f64, wind: f64, out: bool) -> f64 {
        let mut heat = Heat::cold(from);
        let mut minutes = 0.0;
        while heat.probes.iter().any(|&at| at >= 135.0) && minutes < 200.0 {
            heat.step([0.0; 2], 0.0, (wind, [out; 2]), 15.0, STEP);
            minutes += STEP / 60.0;
        }
        minutes
    }

    #[test]
    fn five_minutes_in_the_wind_cool_a_hot_brake_and_the_ground_takes_much_longer() {
        assert!((2.0..5.0).contains(&cooled(300.0, 180.0, true)), "{}", cooled(300.0, 180.0, true));
        assert!(cooled(300.0, 0.0, true) > 25.0, "{}", cooled(300.0, 0.0, true));
        assert!(cooled(300.0, 200.0, false) > 25.0, "a gear that is up gets no air");
    }

    #[test]
    fn the_trend_is_what_a_minute_would_change_and_the_inner_ones_stay_warmer() {
        let mut heat = Heat::cold(15.0);
        (0..100).for_each(|_| heat.step([1.0, 0.0], 60.0, (60.0, [true; 2]), 15.0, STEP));
        assert!(heat.trend[0] > 100.0 && heat.trend[3].abs() < 1e-9 && heat.probes[2] < 15.1);
        (0..6000).for_each(|_| heat.step([0.0; 2], 0.0, (120.0, [true; 2]), 15.0, STEP));
        assert!(heat.trend[0] < 0.0 && heat.probes[1] > heat.probes[0]);
        let before = heat.probes[0];
        let told = heat.trend[0];
        heat.step([0.0; 2], 0.0, (120.0, [true; 2]), 15.0, STEP);
        assert!((heat.probes[0] - before - told * STEP / 60.0).abs() < 0.01);
    }
}
