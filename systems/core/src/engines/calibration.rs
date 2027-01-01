//! Hardware power levers, calibrated by the player (issue #101): which raw value of their axis stands for which place
//! of the aircraft's lever. The raw values are whatever the simulator's events give, rising or falling.
use super::levers::{FLIGHT_IDLE, REVERSE};

/// A lever this near ground idle or flight idle, in percent of its way, rests there: estimate.
const REST: f64 = 1.0;

/// The raw values at the four places. Hardware without reverse leaves that one out.
#[derive(Debug, Clone, Copy)]
pub struct Points {
    /// Full reverse.
    pub reverse: Option<f64>,
    /// Ground idle.
    pub ground_idle: f64,
    /// The flight idle stop.
    pub flight_idle: f64,
    /// Full power.
    pub full: f64,
}

/// Percent of the power lever for a raw value. None while the places do not follow each other along the axis.
pub fn percent(points: Points, raw: f64) -> Option<f64> {
    let forward = (points.full - points.ground_idle).signum();
    let places = [
        points.reverse.map(|at| (at, REVERSE)),
        Some((points.ground_idle, 0.0)),
        Some((points.flight_idle, FLIGHT_IDLE)),
        Some((points.full, 100.0)),
    ];
    let places: Vec<(f64, f64)> = places.into_iter().flatten().map(|(at, is)| (at * forward, is)).collect();
    if !places.windows(2).all(|pair| pair[0].0 < pair[1].0) {
        return None;
    }
    let raw = (raw * forward).clamp(places[0].0, places[places.len() - 1].0);
    let pair = places.windows(2).find(|pair| raw <= pair[1].0)?;
    let [(low, from), (high, to)] = [pair[0], pair[1]];
    let is = from + (to - from) * (raw - low) / (high - low);
    Some([0.0, FLIGHT_IDLE].into_iter().find(|rest| (is - rest).abs() < REST).unwrap_or(is))
}

#[cfg(test)]
mod tests {
    use super::*;

    const POINTS: Points =
        Points { reverse: Some(-16000.0), ground_idle: -8000.0, flight_idle: -4000.0, full: 16000.0 };

    fn at(points: Points, raw: f64) -> f64 {
        percent(points, raw).expect("places in order")
    }

    #[test]
    fn each_place_gives_its_percent_and_between_them_it_goes_evenly() {
        for (raw, is) in [(-16000.0, -25.0), (-8000.0, 0.0), (-4000.0, 10.5), (16000.0, 100.0)] {
            assert!((at(POINTS, raw) - is).abs() < 1e-9, "{raw}");
        }
        assert!((at(POINTS, -12000.0) + 12.5).abs() < 1e-9);
        assert!((at(POINTS, 6000.0) - 55.25).abs() < 1e-9);
    }

    #[test]
    fn beyond_the_ends_it_stays_and_near_an_idle_it_rests_there() {
        assert_eq!((at(POINTS, -16383.0), at(POINTS, 16383.0)), (-25.0, 100.0));
        assert_eq!((at(POINTS, -8100.0), at(POINTS, -4100.0)), (0.0, 10.5));
    }

    #[test]
    fn an_axis_may_fall_and_may_have_no_reverse() {
        let falling = Points { reverse: None, ground_idle: 16000.0, flight_idle: 12000.0, full: -16000.0 };
        assert!((at(falling, -2000.0) - 55.25).abs() < 1e-9);
        assert_eq!(at(falling, 16383.0), 0.0);
    }

    #[test]
    fn places_out_of_order_give_nothing() {
        let crossed = Points { flight_idle: -9000.0, ..POINTS };
        assert_eq!(percent(crossed, 0.0), None);
        let flat = Points { full: -8000.0, ..POINTS };
        assert_eq!(percent(flat, 0.0), None);
        let behind = Points { reverse: Some(0.0), ..POINTS };
        assert_eq!(percent(behind, 0.0), None);
    }
}
