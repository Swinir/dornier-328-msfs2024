//! The audio panels' link: reads their knobs and keys, and sets the loudness of the simulator's radios to what
//! `do328_core::audio` says is heard.
//!
//! What the simulator cannot do: it has no loudness for the marker beacons and a DME that is not held, only on and off,
//! and it does not split a station's speech from its morse code. It does not say when somebody transmits, so the sidetone cannot be
//! lowered then.
use do328_core::audio::{Audio, Heard, Key, Knobs};
use do328_core::radios::Radios;

use crate::vars::{Given, Own, Vars};

/// The microphone keys of a panel, as in `data/cockpit-controls.json`, in the order of `Key`.
const KEYS: [(&str, Key); 7] = [
    ("MIC_VHF1", Key::Com1),
    ("MIC_VHF2", Key::Com2),
    ("MIC_AUX", Key::Aux),
    ("MIC_HF", Key::Hf),
    ("MIC_INT", Key::Interphone),
    ("MIC_PA", Key::Address),
    ("MIC_EMER", Key::Emergency),
];
/// The knobs, and where they stand when the aircraft is loaded: the radios to talk with are heard, the stations' morse
/// code is not, and the microphone is that of the headset. Estimates.
const KNOBS: [(&str, f64); 13] = [
    ("VOL_VHF1", 80.0),
    ("VOL_VHF2", 80.0),
    ("VOL_NAV1", 0.0),
    ("VOL_NAV2", 0.0),
    ("VOL_ADF1", 0.0),
    ("VOL_ADF2", 0.0),
    ("VOL_DME", 50.0),
    ("MARKER_MUTE", 0.0),
    ("SPEAKER", 100.0),
    ("HEADPHONE", 100.0),
    ("SIDETONE", 50.0),
    // 0 is MASK, 1 is MIC
    ("MIC_MASK", 1.0),
    // 0 is ID, 1 BOTH, 2 VOICE
    ("ID_VOICE", 1.0),
];

/// What the simulator is told: the event, and the variable with its index that shows whether it was done.
pub const ORDERS: [(&str, &str, Option<u32>); 22] = [
    ("COM1_VOLUME_SET", "COM VOLUME", Some(1)),
    ("COM2_VOLUME_SET", "COM VOLUME", Some(2)),
    ("COM1_RECEIVE_SELECT", "COM RECEIVE", Some(1)),
    ("COM2_RECEIVE_SELECT", "COM RECEIVE", Some(2)),
    ("NAV1_VOLUME_SET_EX1", "NAV VOLUME", Some(1)),
    ("NAV2_VOLUME_SET_EX1", "NAV VOLUME", Some(2)),
    ("RADIO_VOR1_IDENT_SET", "NAV SOUND", Some(1)),
    ("RADIO_VOR2_IDENT_SET", "NAV SOUND", Some(2)),
    ("ADF_VOLUME_SET", "ADF VOLUME", Some(1)),
    ("ADF2_VOLUME_SET", "ADF VOLUME", Some(2)),
    ("RADIO_ADF_IDENT_SET", "ADF SOUND", Some(1)),
    ("RADIO_ADF2_IDENT_SET", "ADF SOUND", Some(2)),
    ("RADIO_DME1_IDENT_SET", "", None),
    ("RADIO_DME2_IDENT_SET", "", None),
    // the NAV receivers that stand for held DMEs: systems.cfg
    ("NAV3_VOLUME_SET_EX1", "NAV VOLUME", Some(3)),
    ("NAV4_VOLUME_SET_EX1", "NAV VOLUME", Some(4)),
    ("RADIO_VOR3_IDENT_SET", "NAV SOUND", Some(3)),
    ("RADIO_VOR4_IDENT_SET", "NAV SOUND", Some(4)),
    ("MARKER_BEACON_TEST_MUTE", "MARKER BEACON TEST MUTE", None),
    ("MARKER_BEACON_SENSITIVITY_HIGH", "MARKER BEACON SENSITIVITY HIGH", None),
    ("PILOT_TRANSMITTER_SET", TRANSMITTERS[0], None),
    ("COPILOT_TRANSMITTER_SET", TRANSMITTERS[1], None),
];
const TRANSMITTERS: [&str; 2] = ["PILOT TRANSMITTER TYPE", "COPILOT TRANSMITTER TYPE"];
/// The place of the captain's transmitter in [`ORDERS`]; the first officer's follows.
const TRANSMITTER: usize = 20;
/// The simulator's number for no transmitter.
const NOBODY: u32 = 4;

/// Steps to wait for the simulator to do what it was told, and how often it is told again: one that does not say what
/// it has done is not asked for ever.
const PATIENCE: u32 = 20;
const TRIES: u32 = 3;

/// The kind of view in which the player sits in the cockpit, and the number of the first officer's seat among them.
const COCKPIT: i64 = 1;
const RIGHT_SEAT: i64 = 5;

/// One order, sent when it changes and again when the simulator shows something else.
struct Order {
    event: &'static str,
    shown: Option<Given>,
    sent: Option<u32>,
    wait: u32,
    tries: u32,
}

impl Order {
    fn send(&mut self, vars: &mut impl Vars, wanted: u32, steps: u32) {
        self.wait = self.wait.saturating_sub(steps);
        let fresh = self.sent != Some(wanted);
        let differs = self.shown.is_some_and(|given| (vars.given_value(given) - f64::from(wanted)).abs() > 1.0 - 1e-6);
        if fresh || differs && self.wait == 0 && self.tries < TRIES {
            vars.event(self.event, &[wanted.cast_signed()]);
            self.tries = if fresh { 0 } else { self.tries + 1 };
            (self.sent, self.wait) = (Some(wanted), PATIENCE);
        }
    }
}

/// A panel's variables.
struct Panel {
    keys: [(Own, bool); KEYS.len()],
    knobs: [Own; KNOBS.len()],
    mute: (Own, bool),
    /// The key that is in, by its place in [`KEYS`].
    key: Own,
}

/// The link.
pub struct Link {
    now: Audio,
    panels: [Panel; 2],
    orders: [Order; ORDERS.len()],
    view: [Option<Given>; 2],
    beacon: Option<Given>,
    transmitters: [Option<Given>; 2],
    /// What the transmitters showed last.
    showed: [f64; 2],
    nav_audio: Own,
    /// The frequencies that the DMEs are held on, 0 for none: avionics/src/kit/dme.ts.
    held: [Own; 2],
    /// 0 for nothing, 1 for the captain's panel and 2 for the first officer's.
    heard: Own,
    seat: usize,
    /// Which panels have power.
    alive: [bool; 2],
    begun: bool,
}

/// Whether a button has been pushed since the last look.
fn pushed(vars: &impl Vars, (own, before): &mut (Own, bool)) -> bool {
    let now = vars.own_value(*own) > 0.5;
    !std::mem::replace(before, now) && now
}

impl Link {
    /// Finds the variables.
    pub fn new(vars: &mut impl Vars) -> Self {
        let panels = ["L", "R"].map(|side| {
            let mut own = |name: &str| vars.own(&format!("DO328_{name}_{side}"));
            Panel {
                keys: KEYS.map(|(name, _)| (own(name), false)),
                knobs: KNOBS.map(|(name, _)| own(name)),
                mute: (vars.own(&format!("DO328_MARKER_MUTE_{side}_PUSH")), false),
                key: vars.own(&format!("DO328_AUDIO_KEY_{side}")),
            }
        });
        let orders = ORDERS.map(|(event, name, index)| {
            let unit = if name.ends_with("VOLUME") {
                "percent"
            } else if TRANSMITTERS.contains(&name) {
                "enum"
            } else {
                "bool"
            };
            let shown = (!name.is_empty()).then(|| vars.given(name, unit, index)).flatten();
            Order { event, shown, sent: None, wait: 0, tries: 0 }
        });
        Link {
            now: Audio::default(),
            panels,
            transmitters: [0, 1].map(|side| orders[TRANSMITTER + side].shown),
            orders,
            view: [0, 1].map(|index| vars.given("CAMERA VIEW TYPE AND INDEX", "enum", Some(index))),
            beacon: vars.given("MARKER BEACON STATE", "enum", None),
            showed: [0.0; 2],
            nav_audio: vars.own("DO328_CLEARANCE_NAV_AUDIO"),
            held: [1, 2].map(|n| vars.own(&format!("DO328_DME_HOLD_{n}"))),
            heard: vars.own("DO328_AUDIO_HEARD"),
            seat: 0,
            alive: [false; 2],
            begun: false,
        }
    }

    /// The hands on the panels, then the orders to the simulator.
    pub fn steps(&mut self, vars: &mut impl Vars, steps: u32, radios: &Radios) {
        if !std::mem::replace(&mut self.begun, true) {
            for panel in &self.panels {
                panel.knobs.iter().zip(KNOBS).for_each(|(&own, (_, start))| vars.set_own(own, start));
            }
        }
        self.alive = radios.audio;
        self.sit(vars);
        self.press(vars);
        let knobs = self.panels.each_ref().map(|panel| read(vars, &panel.knobs));
        let nav_audio = vars.own_value(self.nav_audio) > 0.5;
        let heard = self.now.heard(self.seat, &knobs, radios, nav_audio);
        let microphones = [0, 1].map(|seat| self.now.transmits(seat, radios).map_or(NOBODY, |com| com as u32));
        let held = self.held.map(|own| vars.own_value(own) > 0.0);
        for (order, wanted) in self.orders.iter_mut().zip(wanted(&heard, held, microphones)) {
            order.send(vars, wanted, steps);
        }
        for (side, panel) in self.panels.iter().enumerate() {
            vars.set_own(panel.key, f64::from(self.now.key(side) as u8));
        }
        vars.set_own(self.heard, heard.panel.map_or(0.0, |panel| panel as f64 + 1.0));
    }

    /// Whether a microphone key PA is in, on a panel that has power.
    pub fn announces(&self) -> bool {
        (0..2).any(|side| self.alive[side] && self.now.key(side) == Key::Address)
    }

    /// Looks in which seat the player sits. Outside, and in views of details, he stays where he was.
    fn sit(&mut self, vars: &impl Vars) {
        let [Some(kind), Some(which)] = self.view else { return };
        if vars.given_value(kind).round() as i64 == COCKPIT {
            self.seat = usize::from(vars.given_value(which).round() as i64 == RIGHT_SEAT);
        }
    }

    fn press(&mut self, vars: &impl Vars) {
        for (side, panel) in self.panels.iter_mut().enumerate() {
            for (key, (_, name)) in panel.keys.iter_mut().zip(KEYS) {
                if pushed(vars, key) {
                    self.now.press(side, name);
                }
            }
        }
        // a key of the player's keyboard or the simulator's own window has chosen a radio, not we
        for side in 0..2 {
            let (order, Some(given)) = (&self.orders[TRANSMITTER + side], self.transmitters[side]) else { continue };
            let shows = vars.given_value(given);
            let changed = shows != std::mem::replace(&mut self.showed[side], shows);
            if changed && order.wait == 0 && order.sent.is_some_and(|sent| f64::from(sent) != shows) {
                match shows.round() as i64 {
                    0 => self.now.press(side, Key::Com1),
                    1 => self.now.press(side, Key::Com2),
                    _ => {}
                }
            }
        }
        let passing = self.beacon.is_some_and(|given| vars.given_value(given) > 0.5);
        let mutes = self.panels.each_mut().map(|panel| pushed(vars, &mut panel.mute));
        self.now.mute(mutes, passing);
    }
}

/// A panel's knobs, in the order of [`KNOBS`].
fn read(vars: &impl Vars, knobs: &[Own; KNOBS.len()]) -> Knobs {
    let [com1, com2, nav1, nav2, adf1, adf2, dme, sense, speaker, headphone, sidetone, mic, ident] =
        knobs.map(|own| vars.own_value(own));
    Knobs {
        com: [com1, com2],
        nav: [nav1, nav2],
        adf: [adf1, adf2],
        dme,
        sense,
        speaker,
        headphone,
        sidetone,
        mask: mic < 0.5,
        voice: ident > 1.5,
    }
}

/// The values of [`ORDERS`].
fn wanted(heard: &Heard, held: [bool; 2], microphones: [u32; 2]) -> [u32; ORDERS.len()] {
    let loud = |part: f64| part.round().clamp(0.0, 100.0) as u32;
    let is = |state: bool| u32::from(state);
    let Heard { com, nav, adf, nav_ident, adf_ident, dme, .. } = heard;
    [
        loud(com[0]),
        loud(com[1]),
        is(com[0] > 0.0),
        is(com[1] > 0.0),
        loud(nav[0]),
        loud(nav[1]),
        is(nav_ident[0]),
        is(nav_ident[1]),
        loud(adf[0]),
        loud(adf[1]),
        is(adf_ident[0]),
        is(adf_ident[1]),
        is(dme[0] > 0.0 && !held[0]),
        is(dme[1] > 0.0 && !held[1]),
        loud(dme[0]),
        loud(dme[1]),
        is(dme[0] > 0.0 && held[0]),
        is(dme[1] > 0.0 && held[1]),
        is(!heard.marker),
        is(heard.sensitive),
        microphones[0],
        microphones[1],
    ]
}

#[cfg(test)]
mod tests;
