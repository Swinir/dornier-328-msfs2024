//! The signs, the cockpit's ceiling lamp and the emergency lights: what `do328_core::cabin_lights` decides, told to the
//! simulator, which has no AUTO and no TIMER. Breakers: AOM volume 2, PDF page 295.
use do328_core::cabin_lights::{Emergency, EmergencyLights, Sign, Timer};
use do328_core::clock::STEP;
use do328_core::electrics::{Bus, Electrics, breakers::Pulled};
use do328_core::power::Power;

use crate::vars::{Given, Own, Vars};

/// Our switch, the simulator's, and the event that turns that one over.
const SIGNS: [(&str, &str, &str); 2] = [
    ("SIGN_SEAT_BELT", "CABIN SEATBELTS ALERT SWITCH", "CABIN_SEATBELTS_ALERT_SWITCH_TOGGLE"),
    ("SIGN_NO_SMOKING", "CABIN NO SMOKING ALERT SWITCH", "CABIN_NO_SMOKING_ALERT_SWITCH_TOGGLE"),
];
/// Steps to wait for the simulator to do what it was told, before it is told again.
const PATIENCE: u32 = 20;
/// The simulator's number for the cockpit's lamp, as in `LIGHT_COCKPIT` of `data/cockpit-controls.json`.
const LAMP: u32 = 2;

/// The link.
pub struct Link {
    signs: [(Own, Option<Given>, u32); 2],
    gear: [Option<Given>; 3],
    cockpit: Own,
    timer: Timer,
    out: bool,
    emergency: Own,
    lights: EmergencyLights,
    lit: Own,
}

impl Link {
    /// Finds the variables.
    pub fn new(vars: &mut impl Vars) -> Self {
        Link {
            signs: SIGNS
                .map(|(ours, theirs, _)| (vars.own(&format!("DO328_{ours}")), vars.given(theirs, "bool", None), 0)),
            gear: ["CENTER", "LEFT", "RIGHT"]
                .map(|leg| vars.given(&format!("GEAR {leg} POSITION"), "percent over 100", None)),
            cockpit: vars.own("DO328_LIGHT_COCKPIT"),
            timer: Timer::default(),
            out: false,
            emergency: vars.own("DO328_EMERGENCY_LIGHTS"),
            lights: EmergencyLights::default(),
            lit: vars.own("DO328_EMERGENCY_LIGHTS_LIT"),
        }
    }

    /// The steps that are due, and the orders to the simulator.
    pub fn steps(&mut self, vars: &mut impl Vars, due: u32, now: &Electrics, pulled: &Pulled) {
        let power = Power { electrics: now, pulled };
        let place = |vars: &_, own: Own| Vars::own_value(vars, own).round() as i64;
        let down = self.gear.iter().flatten().all(|&leg| vars.given_value(leg) > 0.999);
        for ((ours, theirs, wait), (_, _, event)) in self.signs.iter_mut().zip(SIGNS) {
            let Some(theirs) = *theirs else { continue };
            *wait = wait.saturating_sub(due);
            let switch = [Sign::Off, Sign::Auto, Sign::On][place(vars, *ours).clamp(0, 2) as usize];
            let lit = switch.lit(down) && power.fed("K8");
            if *wait == 0 && lit != (vars.given_value(theirs) > 0.5) {
                vars.event(event, &[]);
                *wait = PATIENCE;
            }
        }
        let seconds = f64::from(due) * STEP;
        let over = self.timer.over(place(vars, self.cockpit) == 0, seconds);
        if over && !self.out {
            vars.event("CABIN_LIGHTS_SET", &[0, LAMP]);
        }
        self.out = over;
        let switch = [Emergency::Off, Emergency::Arm, Emergency::On][place(vars, self.emergency).clamp(0, 2) as usize];
        self.lights.step(switch, [Bus::Extra1, Bus::Extra2].map(|bus| power.bus(bus)), seconds);
        vars.set_own(self.lit, f64::from(u8::from(self.lights.lit)));
    }
}

#[cfg(test)]
mod tests;
