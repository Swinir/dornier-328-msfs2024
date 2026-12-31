//! The curves of the ground proximity warning as data, and the one function that looks at them: AOM volume 2, PDF pages
//! 888 to 896. The corner points are written in the charts; between two of them the limit is a straight line.

/// What is told, the most important first: no manual gives the order, so it is an estimate after the usual one of such
/// computers.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Alert {
    /// Mode 1, inside the inner curve: sinks much too fast.
    PullUp,
    /// Mode 2A: the ground comes up, flaps not set for landing.
    Rising,
    /// Mode 2B: the same with landing flaps.
    RisingFlaps,
    /// Modes 4A and 4B when fast, and 4C: too little room over the ground.
    Terrain,
    /// Mode 4A: low with the gear not down.
    Gear,
    /// Mode 4B: low with the gear down and the flaps not set for landing.
    Flaps,
    /// Mode 1, between the outer and the inner curve.
    Sinks,
    /// Mode 3: loses height after a take-off or a go-around.
    Loses,
    /// Mode 5, the inner field: far below the glide slope.
    GlideHard,
    /// Mode 5, the outer field.
    GlideSoft,
}

/// How many there are.
pub const ALERTS: usize = 10;
/// All of them, in their order.
pub const ALL: [Alert; ALERTS] = [
    Alert::PullUp,
    Alert::Rising,
    Alert::RisingFlaps,
    Alert::Terrain,
    Alert::Gear,
    Alert::Flaps,
    Alert::Sinks,
    Alert::Loses,
    Alert::GlideHard,
    Alert::GlideSoft,
];

/// What the curves are asked about.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Situation {
    /// Feet over the ground by the radio altimeter.
    pub height: f64,
    /// Knots.
    pub airspeed: f64,
    /// Feet a minute of the descent, by the air data.
    pub sink: f64,
    /// Feet a minute at which the ground comes nearer, by the radio altimeter.
    pub closure: f64,
    /// All legs are down and locked.
    pub gear: bool,
    /// The flaps are set for landing, or the button says so.
    pub flaps: bool,
    /// After a take-off or a go-around: the greatest height so far, and the feet of altitude lost since the highest one.
    pub climb: Option<Climb>,
    /// Dots that the aircraft is below the glide slope. None without one.
    pub below: Option<f64>,
}

/// See [`Situation::climb`].
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Climb {
    /// Feet over the ground.
    pub reached: f64,
    /// Feet of altitude.
    pub lost: f64,
}

type Curve = [(f64, f64)];

/// Mode 1, page 888: feet over the ground, and feet a minute of the descent.
pub const OUTER: [(f64, f64); 2] = [(10.0, 964.0), (2450.0, 5007.0)];
/// See [`OUTER`].
pub const INNER: [(f64, f64); 3] = [(10.0, 1482.0), (284.0, 1710.0), (2450.0, 7125.0)];
/// Mode 2A, page 890: feet over the ground, and feet a minute at which they grow less.
pub const CLOSURE: [(f64, f64); 4] = [(30.0, 2038.0), (1220.0, 3545.0), (1650.0, 5733.0), (2450.0, 9800.0)];
/// Mode 2A's upper end by the knots. The page gives 8.9 ft for each knot between the two.
pub const CLOSURE_TOP: [(f64, f64); 2] = [(220.0, 1650.0), (310.0, 2450.0)];
/// Mode 2B, page 891. Its lower end moves with the rate of descent, but the page does not say how: here it stays.
pub const CLOSURE_FLAPS: [(f64, f64); 2] = [(200.0, 2253.0), (789.0, 3000.0)];
/// Mode 3, page 892: feet over the ground, and feet of altitude lost.
pub const LOSS: [(f64, f64); 2] = [(10.0, 5.0), (1500.0, 143.0)];
/// Mode 4A, page 893: knots, and the least feet over the ground.
pub const GEAR: [(f64, f64); 2] = [(190.0, 500.0), (250.0, 1000.0)];
/// Mode 4B, page 894.
pub const FLAPS: [(f64, f64); 2] = [(148.0, 150.0), (250.0, 1000.0)];
/// Mode 4C, page 895: the greatest height so far, and the least now. Never more than [`GEAR`] at that speed. Where the
/// chart begins, near 150 ft, is measured in it.
pub const CLIMB: [(f64, f64); 3] = [(150.0, 100.0), (667.0, 500.0), (1333.0, 1000.0)];
/// Mode 5, page 896: dots below the glide slope, and the least feet over the ground at which it still counts.
pub const SOFT: [(f64, f64); 2] = [(1.3, 150.0), (2.98, 30.0)];
/// See [`SOFT`].
pub const HARD: [(f64, f64); 2] = [(2.0, 150.0), (3.68, 30.0)];
/// The greatest feet over the ground of both.
pub const GLIDE_TOP: [f64; 2] = [1000.0, 300.0];
/// Below this mode 4 is silent.
pub const LOWEST: f64 = 30.0;

/// The value of a curve; before its first and after its last corner it stays as it is there.
pub fn along(curve: &Curve, at: f64) -> f64 {
    let after = curve.iter().position(|&(x, _)| x >= at).unwrap_or(curve.len());
    match (after.checked_sub(1).map(|i| curve[i]), curve.get(after)) {
        (Some((x0, y0)), Some(&(x1, y1))) => y0 + (y1 - y0) * (at - x0) / (x1 - x0),
        (Some((_, y)), None) | (None, Some(&(_, y))) => y,
        (None, None) => 0.0,
    }
}

/// How bad a value is against a curve over the height: 1 on the curve, 0 outside its ends.
fn beyond(curve: &Curve, height: f64, top: f64, value: f64) -> f64 {
    if (curve[0].0..=top).contains(&height) { value / along(curve, height) } else { 0.0 }
}

/// How bad each alert is: from 1 on it is there, and 1.2 is 20 % worse than its limit. Else 0.
pub fn alerts(now: &Situation) -> [f64; ALERTS] {
    let mut found = [0.0; ALERTS];
    let height = now.height;
    let mut put = |alert: Alert, bad: f64| found[alert as usize] = if bad >= 1.0 { bad } else { 0.0 };

    let inner = beyond(&INNER, height, 2450.0, now.sink);
    put(Alert::PullUp, inner);
    put(Alert::Sinks, if inner < 1.0 { beyond(&OUTER, height, 2450.0, now.sink) } else { 0.0 });

    if now.flaps {
        put(Alert::RisingFlaps, beyond(&CLOSURE_FLAPS, height, 789.0, now.closure));
    } else {
        put(Alert::Rising, beyond(&CLOSURE, height, along(&CLOSURE_TOP, now.airspeed), now.closure));
    }

    // the least height, and what is wrong when the aircraft is under it
    let (least, alert) = match now.climb {
        Some(climb) => {
            put(Alert::Loses, beyond(&LOSS, height, 1500.0, climb.lost));
            let least = if climb.reached < CLIMB[0].0 { 0.0 } else { along(&CLIMB, climb.reached) };
            // the chart names the flaps for its lower part, the text of the page the terrain for all of it
            (least.min(along(&GEAR, now.airspeed)), Alert::Terrain)
        }
        None if !now.gear => {
            (along(&GEAR, now.airspeed), if now.airspeed > GEAR[0].0 { Alert::Terrain } else { Alert::Gear })
        }
        None if !now.flaps => {
            (along(&FLAPS, now.airspeed), if now.airspeed > FLAPS[0].0 { Alert::Terrain } else { Alert::Flaps })
        }
        None => (0.0, Alert::Terrain),
    };
    put(alert, if height >= LOWEST { least / height } else { 0.0 });

    if let Some(below) = now.below.filter(|_| now.gear) {
        let field = |curve: &Curve, top: f64| {
            let there = below >= curve[0].0 && (along(curve, below)..=top).contains(&height);
            if there { below / curve[0].0 } else { 0.0 }
        };
        let hard = field(&HARD, GLIDE_TOP[1]);
        put(Alert::GlideHard, hard);
        put(Alert::GlideSoft, if hard < 1.0 { field(&SOFT, GLIDE_TOP[0]) } else { 0.0 });
    }
    found
}
