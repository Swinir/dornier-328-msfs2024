use super::advice::Advice;
use super::threat::Level;
use super::voice::Voice::{self, *};
use super::{Inputs, Mode, Reading, Seen, State, Traffic};
use crate::clock::STEP;

/// Two aircraft on the same meridian, and a crew that does as it is told.
struct Scene {
    now: Traffic,
    inputs: Inputs,
    time: f64,
    altitude: f64,
    /// Feet of the ground.
    ground: f64,
    /// Nautical miles north and east of us, feet, knots to the north and feet a minute.
    other: [f64; 5],
    said: Vec<Voice>,
    obeys: bool,
    /// Seconds for which the needle has been in the wrong place.
    late: f64,
    nearest: f64,
}

/// Knots of our own, to the north.
const OURS: f64 = 240.0;

/// High up, with another one ahead that comes towards us with 240 knots.
fn meets(ahead: f64, above: f64, climbs: f64) -> Scene {
    let (powered, mode, height, pressure) = (true, Mode::Full, Some(12000.0), Some(12000.0));
    Scene {
        now: Traffic::default(),
        inputs: Inputs { powered, mode, height, pressure, ..Default::default() },
        time: 100.0,
        altitude: 12000.0,
        ground: 0.0,
        other: [ahead, 0.0, 12000.0 + above, -240.0, climbs],
        said: Vec::new(),
        obeys: true,
        late: 0.0,
        nearest: f64::INFINITY,
    }
}

impl Scene {
    fn at(mut self, height: f64) -> Self {
        self.ground = self.altitude - height;
        self
    }

    fn set(&mut self, change: impl FnOnce(&mut Inputs)) -> &mut Self {
        change(&mut self.inputs);
        self
    }

    /// The needle goes where it belongs, 5 seconds after it should.
    fn crew(&mut self) {
        let Some(Advice { green: Some([low, high]), .. }) = self.now.advice.filter(|_| self.obeys) else {
            self.late = 0.0;
            return;
        };
        self.late += STEP;
        let wanted = f64::midpoint(low, high);
        if self.late > 5.0 {
            let most = 0.25 * 32.17 * 60.0 * STEP;
            self.inputs.climb += (wanted - self.inputs.climb).clamp(-most, most);
        }
    }

    fn fly(&mut self, seconds: f64) -> &mut Self {
        for _ in 0..(seconds / STEP).round() as u32 {
            let whole = self.time.floor();
            self.time += STEP;
            self.altitude += self.inputs.climb / 60.0 * STEP;
            self.other[0] += (self.other[3] - OURS) / 3600.0 * STEP;
            self.other[2] += self.other[4] / 60.0 * STEP;
            self.crew();
            let [north, east, altitude, ..] = self.other;
            if north.hypot(east) < 0.3 {
                self.nearest = self.nearest.min((altitude - self.altitude).abs());
            }
            self.inputs.height = self.inputs.height.map(|_| self.altitude - self.ground);
            self.inputs.pressure = self.inputs.pressure.map(|_| self.altitude);
            let place = [47.0, 9.0];
            let there = [place[0] + north / 60.0, place[1] + east / 60.0 / 47_f64.to_radians().cos()];
            let others = vec![(7, there, altitude)];
            self.inputs.reading = (self.time.floor() > whole).then_some(Reading {
                time: self.time,
                place,
                altitude: self.altitude,
                others,
            });
            let before = self.now.voice(&self.inputs);
            self.now.step(&self.inputs, STEP);
            let voice = self.now.voice(&self.inputs);
            self.said.extend(voice.filter(|_| voice != before));
        }
        self
    }

    fn seen(&self) -> Seen {
        self.now.shown(7).0
    }

    fn told(&self) -> (&[Voice], bool) {
        (&self.said, self.now.advice.is_some())
    }
}

#[test]
fn the_table_of_the_booklet() {
    let level = |height, pressure| Level::of(height, pressure);
    assert!(level(900.0, 900.0).command.is_none() && level(1100.0, 1100.0).command.is_some());
    assert_eq!(level(2400.0, 6000.0).wanted, 350.0);
    assert_eq!([4000.0, 15000.0, 25000.0].map(|feet| level(9000.0, feet).wanted), [300.0, 400.0, 600.0]);
    assert_ne!(level(9000.0, 15000.0), level(9000.0, 25000.0));
}

#[test]
fn one_that_meets_us_is_traffic_then_a_threat_and_then_gone() {
    let mut scene = meets(12.0, 0.0, 0.0);
    assert_eq!(scene.fly(40.0).seen(), Seen::Other);
    // 45 seconds before
    assert_eq!((scene.fly(10.0).seen(), scene.now.alerts()), (Seen::Alert, true));
    assert_eq!(scene.told(), (&[Traffic][..], false));
    scene.fly(12.0);
    assert_eq!(scene.seen(), Seen::Threat);
    let said = scene.said.clone();
    assert!(said == [Traffic, Climb] || said == [Traffic, Descend], "{said:?}");
    scene.fly(60.0);
    assert_eq!(scene.said.last(), Some(&Clear));
    assert!(scene.nearest > 400.0, "{} feet", scene.nearest);
    assert!(!scene.now.alerts() && scene.now.advice.is_none());
}

#[test]
fn the_way_that_does_not_cross_and_as_mild_as_can_be() {
    let red = |above: f64, climbs: f64, ours: f64| {
        let mut scene = meets(6.0, above, climbs);
        scene.obeys = false;
        scene.set(|it| it.climb = ours);
        while scene.now.advice.is_none() {
            assert!(scene.fly(1.0).time < 200.0, "nothing said");
        }
        let advice = scene.now.advice.unwrap();
        (scene.said[1], advice.red, advice.green)
    };
    let end = 9900.0;
    assert_eq!(red(300.0, 0.0, 0.0), (Descend, [-1500.0, end], Some([-2000.0, -1500.0])));
    assert_eq!(red(-300.0, 0.0, 0.0), (Climb, [-end, 1500.0], Some([1500.0, 2000.0])));
    // far enough as long as we stay
    let (voice, red_band, green) = red(550.0, 0.0, 0.0);
    assert_eq!((voice, green), (Monitor, None));
    assert!(red_band[0] >= 0.0 && red_band[1] == end, "{red_band:?}");
}

#[test]
fn a_climb_under_level_traffic_is_reduced() {
    // 1,500 ft/min up, and the other one 1,250 ft above at first: 500 ft more than we shall have when we meet
    let mut scene = meets(6.0, 1300.0, 0.0);
    scene.set(|it| it.climb = 1500.0);
    scene.fly(80.0);
    assert_eq!(scene.said[..2], [Traffic, ReduceClimb], "{:?}", scene.said);
    assert_eq!(scene.said.last(), Some(&Clear));
    assert!(scene.nearest > 300.0, "{} feet", scene.nearest);
}

#[test]
fn a_crew_that_does_not_answer_is_asked_for_more() {
    let mut scene = meets(6.0, -150.0, 0.0);
    scene.obeys = false;
    scene.fly(40.0);
    assert_eq!(scene.said[..3], [Traffic, Climb, IncreaseClimb]);
    assert_eq!(scene.now.advice.map(|it| it.red[1]), Some(2500.0));
}

#[test]
fn one_that_turns_against_the_command_turns_it_round() {
    let mut scene = meets(8.0, -200.0, 0.0);
    while !scene.said.contains(&Climb) {
        scene.fly(1.0);
    }
    scene.other[4] = 4000.0;
    scene.fly(40.0);
    assert!(scene.said.contains(&DescendNow), "{:?}", scene.said);
    assert_eq!(scene.said.iter().filter(|&&voice| voice == DescendNow).count(), 1);
}

#[test]
fn enough_altitude_won_takes_the_command_back() {
    let mut scene = meets(6.0, -390.0, 0.0);
    scene.fly(80.0);
    assert_eq!(scene.said, [Traffic, Climb, Monitor, Clear]);
}

#[test]
fn near_the_ground_it_asks_for_less() {
    // no descent under 1,000 ft
    let mut scene = meets(5.0, 200.0, 0.0).at(960.0);
    scene.now.low = [false, true];
    scene.fly(60.0);
    assert!(!scene.said.contains(&Descend), "{:?}", scene.said);
    // nothing at all under 900 ft, but the disc is there
    let mut scene = meets(3.0, 0.0, 0.0).at(800.0);
    assert_eq!(scene.fly(8.0).seen(), Seen::Alert);
    assert_eq!(scene.fly(60.0).told(), (&[][..], false));
    // others that stand on the ground do not count
    let mut scene = meets(3.0, -1450.0, 0.0).at(1500.0);
    assert_eq!(scene.fly(8.0).seen(), Seen::Not);
}

#[test]
fn one_that_flies_along_is_near() {
    let along = |miles: f64, above: f64| {
        let mut scene = meets(0.0, above, 0.0);
        (scene.other[1], scene.other[3]) = (miles, OURS);
        scene.fly(20.0).seen()
    };
    assert_eq!([along(5.9, 1100.0), along(6.1, 0.0), along(3.0, -1300.0)], [Seen::Near, Seen::Other, Seen::Other]);
}

#[test]
fn one_that_passes_beside_us_is_only_traffic() {
    let mut scene = meets(6.0, 0.0, 0.0);
    scene.other[1] = 0.9;
    scene.fly(80.0);
    assert_eq!(scene.told(), (&[Traffic][..], false));
    let mut scene = meets(6.0, 3000.0, 0.0);
    assert_eq!(scene.fly(80.0).told(), (&[][..], false), "far above");
}

#[test]
fn traffic_only_has_no_commands_and_off_has_nothing() {
    let mut scene = meets(6.0, 0.0, 0.0);
    scene.set(|it| it.mode = Mode::TrafficOnly).fly(80.0);
    assert_eq!((scene.told(), scene.now.state), ((&[Traffic][..], false), State::TrafficOnly));
    let mut scene = meets(6.0, 0.0, 0.0);
    scene.set(|it| it.mode = Mode::Off).fly(30.0);
    assert_eq!((scene.told(), scene.now.state, scene.seen()), ((&[][..], false), State::Off, Seen::Not));
}

#[test]
fn the_self_test_lasts_eight_seconds_and_says_how_it_went() {
    let mut scene = meets(60.0, 0.0, 0.0);
    scene.fly(2.0).set(|it| it.test = true).fly(7.0);
    assert_eq!((scene.now.state, scene.now.advice, scene.now.alerts()), (State::Test, Some(Advice::TEST), true));
    scene.fly(30.0);
    assert_eq!(
        (scene.said.as_slice(), scene.now.state, scene.now.alerts()),
        (&[Test, TestPass][..], State::Full, false)
    );
    let mut scene = meets(60.0, 0.0, 0.0);
    scene.set(|it| (it.broken, it.test) = (true, true)).fly(12.0);
    assert_eq!((scene.said.as_slice(), scene.now.state), (&[Test, TestFail][..], State::Fail));
}

#[test]
fn it_fails_without_what_it_needs() {
    let cases: [fn(&mut Inputs); 4] =
        [|it| it.powered = false, |it| it.broken = true, |it| it.height = None, |it| it.pressure = None];
    for change in cases {
        let mut scene = meets(5.0, 0.0, 0.0);
        scene.fly(15.0);
        assert!(scene.now.advice.is_some());
        scene.set(change).fly(1.0);
        assert_eq!((scene.now.state, scene.now.advice, scene.now.alerts()), (State::Fail, None, false));
    }
    // and without news of the traffic
    let mut now = Traffic::default();
    let inputs = meets(5.0, 0.0, 0.0).inputs;
    let mut fly = |seconds: f64| {
        (0..(seconds / STEP) as u32).for_each(|_| now.step(&inputs, STEP));
        now.state
    };
    assert_eq!((fly(9.0), fly(2.0)), (State::Full, State::Fail));
}

#[test]
fn the_ground_is_more_important() {
    let mut scene = meets(6.0, 0.0, 0.0);
    scene.set(|it| it.muted = true).fly(80.0);
    assert!(scene.said.is_empty());
}
