//! The weather radar's box in the nose: whether it has power, is warm and may send. AOM volume 2, PDF pages 857 to 860.
//! Its picture is the simulator's own, which a screen asks for: avionics/src/kit/weather.ts.
use crate::faults::{Fault, Faults};
use crate::power::Power;

/// Seconds from power to the first picture: about 45, page 858.
const WARM: f64 = 45.0;

/// What a pilot has chosen in the menu RADAR, in the numbers of `L:DO328_WXR_MODE_1` and `_2`.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub enum Mode {
    /// Standby: nothing is sent.
    #[default]
    Standby,
    /// The test picture. It sends, too.
    Test,
    /// Weather.
    Weather,
    /// Ground map.
    Ground,
}

/// What it does, in the numbers of `L:DO328_WXR_STATE`.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub enum State {
    /// No power.
    #[default]
    Off,
    /// It warms up and does not send yet.
    Warming,
    /// On the ground it stays in standby by itself, so that nobody gets into its beam.
    Forced,
    /// It does what is chosen.
    Ready,
    /// Broken.
    Failed,
}

/// The radar.
#[derive(Debug, Default, Clone, Copy)]
pub struct Radar {
    /// What it does now.
    pub state: State,
    warm: f64,
    /// Both pilots have lifted the forced standby, for this time on the ground.
    freed: bool,
}

impl Radar {
    /// One step. On the ground both pilots have to choose something else than standby at the same time; after that each
    /// may go back to standby or test: page 857.
    pub fn step(&mut self, power: Power, faults: Faults, on_ground: bool, modes: [Mode; 2], seconds: f64) {
        if !power.fed("F5") {
            *self = Radar::default();
            return;
        }
        self.warm = (self.warm + seconds).min(WARM);
        self.freed = on_ground && (self.freed || modes.iter().all(|&mode| mode != Mode::Standby));
        self.state = if faults.has(Fault::WeatherRadar) {
            State::Failed
        } else if on_ground && !self.freed {
            State::Forced
        } else if self.warm < WARM {
            State::Warming
        } else {
            State::Ready
        };
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::electrics::breakers::Pulled;
    use crate::electrics::{Bus, Electrics};

    const STANDBY: [Mode; 2] = [Mode::Standby; 2];

    fn run(radar: &mut Radar, broken: bool, out: bool, on_ground: bool, modes: [Mode; 2], seconds: f64) -> State {
        let (mut electrics, mut faults) = (Electrics::default(), Faults::default());
        electrics.volts[Bus::Extra1 as usize] = 28.0;
        faults.set(Fault::WeatherRadar, broken);
        let pulled: Pulled = out.then_some("F5").into_iter().collect();
        radar.step(Power { electrics: &electrics, pulled: &pulled }, faults, on_ground, modes, seconds);
        radar.state
    }

    #[test]
    fn it_warms_up_with_power_and_starts_again_after_its_breaker() {
        let radar = &mut Radar::default();
        assert_eq!(run(radar, false, false, false, STANDBY, 44.0), State::Warming);
        assert_eq!(run(radar, false, false, false, STANDBY, 1.0), State::Ready);
        assert_eq!(run(radar, true, false, false, STANDBY, 1.0), State::Failed);
        assert_eq!(run(radar, false, true, false, STANDBY, 1.0), State::Off);
        assert_eq!(run(radar, false, false, false, STANDBY, 1.0), State::Warming);
    }

    #[test]
    fn on_the_ground_both_pilots_have_to_ask_for_it() {
        let (radar, both, one) = (&mut Radar::default(), [Mode::Weather, Mode::Test], [Mode::Weather, Mode::Standby]);
        assert_eq!(run(radar, false, false, true, one, 60.0), State::Forced);
        assert_eq!(run(radar, false, false, true, both, 1.0), State::Ready);
        assert_eq!(run(radar, false, false, true, one, 1.0), State::Ready, "then one may go back");
        assert_eq!(run(radar, false, false, false, one, 1.0), State::Ready);
        assert_eq!(run(radar, false, false, true, one, 1.0), State::Forced, "the next landing asks again");
    }
}
