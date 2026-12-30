//! The latch of a power lever: in the air it stops at flight idle. On the real lever the pilot lifts it after the
//! touchdown; a joystick that stands at idle by then has the lever go on to where it was asked to be.
use do328_core::engines::levers::FLIGHT_IDLE;

use crate::vars::{Given, Vars};

/// One lever.
pub struct Latch {
    lever: Option<Given>,
    asked: Option<f64>,
}

impl Latch {
    /// For the simulator's throttle lever.
    pub fn new(lever: Option<Given>) -> Self {
        Latch { lever, asked: None }
    }

    /// Where the lever stands, in percent, after the latch has had its say.
    pub fn hold(&mut self, vars: &mut impl Vars, on_ground: bool) -> f64 {
        let Some(lever) = self.lever else { return 0.0 };
        let now = vars.given_value(lever);
        let place = if on_ground {
            // the reverse needs a move of the lever on the ground
            self.asked.take().filter(|_| (now - FLIGHT_IDLE).abs() < 0.1).map_or(now, |asked| asked.max(0.0))
        } else if now < FLIGHT_IDLE - 0.1 {
            self.asked = Some(now);
            FLIGHT_IDLE
        } else {
            self.asked = self.asked.filter(|_| now < FLIGHT_IDLE + 0.1);
            now
        };
        if place != now {
            vars.set_given(lever, place);
        }
        place
    }
}
