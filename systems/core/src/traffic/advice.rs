//! The commands to the crew, up or down: AOM volume 2, PDF pages 875 to 879, and pages 29 to 34 of the FAA's booklet.
use super::threat::{Level, closest};
use super::tracks::Track;
use super::voice::Voice;

/// Feet a minute that a command allows at the least, from the mildest to the climb: the booklet's table 3. In the
/// descent all signs are the other way round.
const LIMITS: [f64; 5] = [-2000.0, -1000.0, -500.0, 0.0, CLIMB];
/// "Climb" and "increase climb", and how much further the green goes: pages 875 and 878. For the lesser ones the green
/// is as wide: estimate.
const CLIMB: f64 = 1500.0;
const MORE: f64 = 2500.0;
const GREEN: f64 = 500.0;
/// Seconds until a crew answers the first command and a later one, and feet a second squared with which it does.
const ANSWERS: (f64, f64) = (5.0, 0.25 * 32.17);
const ANSWERS_AGAIN: (f64, f64) = (2.5, 0.35 * 32.17);
/// Feet over the ground under which it does not ask for more of a descent: page 879.
const NO_MORE: f64 = 1450.0;
/// Feet a minute that a needle may be off: estimate.
const CLOSE: f64 = 100.0;
/// Readings, one a second, after which a command may be turned round and after which it may be made stronger, when the
/// crew had time to answer, and the seconds that must be left for either. Estimates.
const PATIENT: u32 = 5;
const VERY_PATIENT: u32 = 8;
const LEFT: f64 = 4.0;
/// Feet that count as the same altitude, and those at which a command that does not help is turned round. Estimates.
const LEVEL: f64 = 100.0;
/// Of the wanted feet: under this much more is asked for, and a command that was taken back comes again. Estimates.
const HALF: f64 = 0.5;
const MOST: f64 = 0.75;

/// A command: in feet a minute, from the lower to the upper end.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Advice {
    /// Where the needle must not be.
    pub red: [f64; 2],
    /// Where it belongs, if it has to go there.
    pub green: Option<[f64; 2]>,
}

/// Beyond the ends of the scale.
const END: f64 = 9900.0;

impl Advice {
    /// The picture of the self test, read off the drawing on PDF page 538.
    pub const TEST: Advice = Advice { red: [300.0, END], green: Some([0.0, 300.0]) };
}

/// Which way, and how much.
#[derive(Debug, Clone, Copy, PartialEq)]
struct Order {
    up: bool,
    /// For the way down with the other sign.
    limit: f64,
    corrects: bool,
}

/// It decides.
#[derive(Debug, Default, Clone)]
pub struct Adviser {
    /// What the crew sees.
    pub advice: Option<Advice>,
    order: Option<Order>,
    /// Readings since the order last changed.
    age: u32,
    turned: bool,
    /// Enough altitude was won, and the order taken back.
    eased: bool,
}

/// Feet that an aircraft gains in so many seconds when its crew goes from one climb to another, in feet a minute.
fn gains(from: f64, to: f64, seconds: f64, (waits, pull): (f64, f64)) -> f64 {
    let (from, to) = (from / 60.0, to / 60.0);
    let changing = (seconds - waits).clamp(0.0, (to - from).abs() / pull);
    let then = (seconds - waits - changing).max(0.0);
    let during = from * changing + (to - from).signum() * pull * changing * changing / 2.0;
    from * seconds.min(waits) + during + to * then
}

/// What it looks at.
struct Case<'a> {
    threats: &'a [Track],
    climb: f64,
    wanted: f64,
    /// The least climb that it may ask for on the way down, with the other sign.
    deepest: f64,
}

impl Case<'_> {
    /// Feet to the nearest threat when both are closest and we go from this climb to another one: positive on the right
    /// side of it.
    fn room(&self, up: bool, climb: f64, answers: (f64, f64)) -> f64 {
        let way = if up { 1.0 } else { -1.0 };
        let least = |track: &Track| {
            let seconds = closest(track).0;
            let other = track.above + track.climb / 60.0 * seconds;
            way * (gains(self.climb, climb, seconds, answers) - other)
        };
        self.threats.iter().map(least).fold(f64::INFINITY, f64::min)
    }

    /// The same with a command that is followed.
    fn apart(&self, up: bool, limit: f64, answers: (f64, f64)) -> f64 {
        let way = if up { 1.0 } else { -1.0 };
        // a command to climb is no reason to climb less
        let own = if limit > 0.0 { limit.max(way * self.climb) } else { limit };
        self.room(up, way * own, answers)
    }

    fn allowed(&self, up: bool, limit: f64) -> bool {
        up || limit <= self.deepest
    }

    /// The mildest limit that gives enough room, or else the hardest one that there is at first.
    fn limit(&self, up: bool, wanted: f64) -> f64 {
        let mut all = LIMITS.into_iter().filter(|&limit| self.allowed(up, limit));
        let enough = all.clone().find(|&limit| self.apart(up, limit, ANSWERS) >= wanted);
        enough.or(all.next_back()).unwrap_or(0.0)
    }

    /// Whether we would have to pass the altitude of one of them.
    fn crosses(&self, up: bool) -> bool {
        self.threats.iter().any(|track| if up { track.above > LEVEL } else { track.above < -LEVEL })
    }

    fn order(&self, up: bool, limit: f64) -> Order {
        let now = if up { self.climb } else { -self.climb };
        Order { up, limit, corrects: now < limit - CLOSE }
    }

    /// The booklet's page 29: the way that does not cross, if it gives enough room, or else the one that gives more.
    fn choose(&self) -> Order {
        let [up, down] = [true, false].map(|up| {
            let limit = if self.allowed(up, CLIMB) { CLIMB } else { 0.0 };
            (self.apart(up, limit, ANSWERS), self.crosses(up))
        });
        let rises = match (up, down) {
            ((room, false), (_, true)) if room >= self.wanted => true,
            ((_, true), (room, false)) if room >= self.wanted => false,
            _ => up.0 >= down.0,
        };
        self.order(rises, self.limit(rises, self.wanted))
    }
}

impl Order {
    fn advice(self) -> Advice {
        let Order { up, limit, corrects } = self;
        let turned = |[low, high]: [f64; 2]| if up { [low, high] } else { [-high, -low] };
        Advice { red: turned([-END, limit]), green: corrects.then(|| turned([limit, limit + GREEN])) }
    }

    fn voice(self, crosses: bool) -> Voice {
        match (self.corrects, self.limit > 0.0, self.up) {
            (false, ..) => Voice::Monitor,
            (_, false, true) => Voice::ReduceDescent,
            (_, false, false) => Voice::ReduceClimb,
            (_, _, true) if crosses => Voice::ClimbCrossing,
            (_, _, false) if crosses => Voice::DescendCrossing,
            (.., true) => Voice::Climb,
            (.., false) => Voice::Descend,
        }
    }
}

impl Adviser {
    /// Once a second: what is to be said. `height` is that over the ground, and whether it is too low for a descent.
    /// Without `speaks` the end of a command is not told.
    pub fn step(
        &mut self,
        threats: &[Track],
        level: Level,
        climb: f64,
        height: (f64, bool),
        speaks: bool,
    ) -> Option<Voice> {
        let there = self.order.is_some();
        if threats.is_empty() {
            *self = Adviser::default();
            return (there && speaks).then_some(Voice::Clear);
        }
        let deepest = match height {
            (_, true) => 0.0,
            (..NO_MORE, _) => CLIMB,
            _ => MORE,
        };
        let case = Case { threats, climb, wanted: level.wanted, deepest };
        self.age += 1;
        let Some(order) = self.order else {
            let order = case.choose();
            self.set(order);
            return Some(order.voice(case.crosses(order.up)));
        };
        let (order, voice) = self.change(order, &case);
        if voice.is_some() {
            self.set(order);
        }
        // the green comes when the needle leaves the place where it was to stay
        let now = Order { corrects: order.corrects || case.order(order.up, order.limit).corrects, ..order };
        (self.order, self.advice) = (Some(order), Some(now.advice()));
        voice
    }

    fn set(&mut self, order: Order) {
        (self.order, self.advice, self.age) = (Some(order), Some(order.advice()), 0);
    }

    /// Stronger, the other way round, or milder.
    fn change(&mut self, order: Order, case: &Case) -> (Order, Option<Voice>) {
        let Order { up, limit, .. } = order;
        if !case.allowed(up, limit) {
            return (case.order(up, case.deepest), None);
        }
        let left = case.threats.iter().map(|track| closest(track).0).fold(0.0, f64::max);
        if left < LEFT {
            return (order, None);
        }
        let positive = limit > 0.0;
        let now = |track: &Track| if up { -track.above } else { track.above };
        let won = case.threats.iter().map(now).fold(f64::INFINITY, f64::min);
        if positive && won >= case.wanted {
            self.eased = true;
            return (Order { corrects: false, ..case.order(up, 0.0) }, Some(Voice::Monitor));
        }
        if !positive {
            let hardest = case.limit(up, case.wanted * if self.eased { MOST } else { 1.0 });
            let harder = case.order(up, hardest);
            let stronger = hardest > limit;
            return if stronger { (harder, Some(harder.voice(false))) } else { (order, None) };
        }
        if self.age < PATIENT {
            return (order, None);
        }
        let room = case.apart(up, limit, ANSWERS_AGAIN);
        let turns = case.allowed(!up, CLIMB) && !self.turned;
        if turns && room < LEVEL && case.apart(!up, CLIMB, ANSWERS_AGAIN) > room + LEVEL {
            self.turned = true;
            let voice = if up { Voice::DescendNow } else { Voice::ClimbNow };
            return (case.order(!up, CLIMB), Some(voice));
        }
        // as it goes now, and not as it was ordered: the crew may not answer
        let goes = case.room(up, case.climb, ANSWERS_AGAIN);
        let late = self.age >= VERY_PATIENT && goes < case.wanted * HALF;
        if limit < MORE && case.allowed(up, MORE) && late {
            return (case.order(up, MORE), Some(if up { Voice::IncreaseClimb } else { Voice::IncreaseDescent }));
        }
        (order, None)
    }
}
