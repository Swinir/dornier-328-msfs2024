//! Where the switches stand when a flight begins. The simulator loads the aircraft cold and only a moment later starts
//! the engines of a flight that begins on the runway or in the air, so the cockpit cannot know by itself. A parked
//! aircraft stands as the last crew has left it, one that is ready as its crew has set it before the take-off.
//! AOM volume 1, PDF pages 108, 128, 145 to 147, 160, 164, 178, 179, 183 and 184.
use crate::reads::SIDES;
use crate::vars::{Given, Own, Vars};

/// Our switches, `L:DO328_<NAME>`: parked, ready on the runway, in the air. The cockpit leaves them to us: `placed` in
/// `data/cockpit-controls.json`.
pub const PLACES: [(&str, [f64; 3]); 20] = [
    ("NWS", [1.0, 0.0, 0.0]),
    ("ANTI_SKID", [1.0, 0.0, 0.0]),
    ("AIR_PACK_LH", [1.0, 0.0, 0.0]),
    ("AIR_PACK_RH", [1.0, 0.0, 0.0]),
    // the right one stays on for the APU, which has its fuel from there
    ("FUEL_ELPMP_AUTO_LH", [1.0, 0.0, 0.0]),
    ("FUEL_ELPMP_AUTO_RH", [0.0, 0.0, 0.0]),
    // all of the APU is off, its generator too, until the crew has started it
    ("APU_MASTER", [0.0; 3]),
    ("ELEC_GEN_APU", [1.0; 3]),
    ("AIR_BLEED_APU", [0.0; 3]),
    ("HYD_STBY_PUMP", [0.0, 1.0, 1.0]),
    ("EMERGENCY_LIGHTS", [0.0, 1.0, 1.0]),
    // ON before the start; AUTO in the air is an estimate
    ("SIGN_SEAT_BELT", [0.0, 2.0, 1.0]),
    ("SIGN_NO_SMOKING", [0.0, 2.0, 1.0]),
    ("GUST_LOCK", [1.0, 0.0, 0.0]),
    ("BRAKE", [2.0, 0.0, 0.0]),
    // the standby trims, which lock the normal ones out while their button is lit
    ("AILERON_TRIM_RESET", [0.0; 3]),
    ("ELEVATOR_TRIM_RESET", [0.0; 3]),
    // on for take-off and approach, off in the climb
    ("FEATHER_AUTO", [1.0, 1.0, 0.0]),
    // a lever left at MAX by the flight before would keep the engines' link from finding running engines
    ("CONDITION_L", [0.0, 100.0, 100.0]),
    ("CONDITION_R", [0.0, 100.0, 100.0]),
];

/// Feet over the ground under which a flight begins on the runway, and not in the air. Estimate.
const HANGS: f64 = 50.0;

/// The link.
pub struct Places {
    ours: Vec<Own>,
    burns: [Option<Given>; 2],
    ground: Option<Given>,
    height: Option<Given>,
    caged: Option<Given>,
    probes: [Option<Given>; 3],
    autopilot: Option<Given>,
    begun: bool,
    ready: bool,
}

impl Places {
    /// Finds the variables.
    pub fn new(vars: &mut impl Vars) -> Self {
        Places {
            ours: PLACES.iter().map(|(name, _)| vars.own(&format!("DO328_{name}"))).collect(),
            burns: [1, 2].map(|n| vars.given("GENERAL ENG COMBUSTION", "bool", Some(n))),
            ground: vars.given("SIM ON GROUND", "bool", None),
            height: vars.given("RADIO HEIGHT", "feet", None),
            caged: vars.given("ATTITUDE CAGE", "bool", None),
            probes: [1, 2, 3].map(|n| vars.given("PITOT HEAT SWITCH", "enum", Some(n))),
            autopilot: vars.given("AUTOPILOT MASTER", "bool", None),
            begun: false,
            ready: false,
        }
    }

    /// At the first step an aircraft that stands with cold engines is parked. Once in a flight, when its engines are
    /// `found` running, it is made ready. Gives whether that has just been done to one on the ground.
    pub fn step(&mut self, vars: &mut impl Vars, found: bool) -> bool {
        let on = |vars: &_, given: Option<Given>| given.is_some_and(|given| Vars::given_value(vars, given) > 0.5);
        let first = !std::mem::replace(&mut self.begun, true);
        let burns = self.burns.iter().any(|&one| on(vars, one));
        let stands = on(vars, self.ground);
        let mut begins = false;
        if !self.ready && (found || (first && burns)) {
            self.ready = true;
            // the simulator lets the wheels down onto the runway from just above it
            begins = stands || self.height.is_some_and(|height| vars.given_value(height) < HANGS);
            self.put(vars, if begins { 1 } else { 2 });
        } else if first && stands {
            self.put(vars, 0);
        }
        // The simulator puts its autopilot on some time after it has loaded a flight, and then it holds against the pilot
        // in the take-off. It may only fly above 80 ft: AOM volume 1, section "Minimum Altitudes for Autopilot Use".
        if stands && on(vars, self.autopilot) {
            vars.event("AUTOPILOT_OFF", &[]);
        }
        begins
    }

    /// Puts all of them to the place with this number, the simulator's own switches with them.
    fn put(&self, vars: &mut impl Vars, place: usize) {
        for (&own, (_, places)) in self.ours.iter().zip(PLACES) {
            vars.set_own(own, places[place]);
        }
        let parked = place == 0;
        for side in 1..=SIDES.len() as u32 {
            vars.event("ENGINE_BLEED_AIR_SOURCE_SET", &[side, u32::from(!parked)]);
        }
        // the standby horizon; there is only an event that turns it over
        if self.caged.is_some_and(|caged| (vars.given_value(caged) > 0.5) != parked) {
            vars.event("ATTITUDE_CAGE_BUTTON", &[]);
        }
        // the simulator heats only the captain's probe by itself; the crew has all three on before the take-off
        for (index, probe) in (1..).zip(self.probes) {
            if probe.is_some_and(|probe| (vars.given_value(probe) > 0.5) == parked) {
                vars.event("PITOT_HEAT_TOGGLE", &[index]);
            }
        }
    }
}

#[cfg(test)]
mod tests;
