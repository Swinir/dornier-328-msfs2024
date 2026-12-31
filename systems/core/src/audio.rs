//! The two audio panels: which microphone key is in, and what is heard of the radios. AOM volume 2, PDF pages 181 to
//! 183 and 205 to 209.
//!
//! The simulator has one loudspeaker for the player, so one rule says whose panel is heard: that of the seat in which
//! the player sits. While that one is dead, the loudspeaker of the other one is heard, and its microphone keys count.
use crate::radios::Radios;

/// The keys that choose where the microphone goes, and EMER, in the order of their variables.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub enum Key {
    /// VHF COM 1.
    #[default]
    Com1,
    /// VHF COM 2.
    Com2,
    /// A radio that this aircraft does not have.
    Aux,
    /// Short wave, which this aircraft does not have.
    Hf,
    /// The interphone.
    Interphone,
    /// The passenger address.
    Address,
    /// COM 1 past all of the panel's electronics.
    Emergency,
}

/// The knobs of a panel, each from 0 to 100. A volume at 0 stands for the knob that is pushed in, so off: the
/// cockpit's knobs only turn.
#[derive(Debug, Default, Clone, Copy)]
#[allow(missing_docs)]
pub struct Knobs {
    pub com: [f64; 2],
    pub nav: [f64; 2],
    pub adf: [f64; 2],
    /// Under the middle DME 1, over it DME 2.
    pub dme: f64,
    /// The marker beacons' receiver: HI SENS over the middle.
    pub sense: f64,
    pub speaker: f64,
    pub headphone: f64,
    /// The control ST/SPKR: at 0 it is pushed in and the loudspeaker is off.
    pub sidetone: f64,
    /// The microphone of the oxygen mask, which switches the loudspeaker on.
    pub mask: bool,
    /// The selector stands at VOICE, which takes the morse code away.
    pub voice: bool,
}

/// What is heard: loudness from 0 to 100.
#[derive(Debug, Default, Clone, Copy, PartialEq)]
#[allow(missing_docs)]
pub struct Heard {
    /// The panel it comes from.
    pub panel: Option<usize>,
    pub com: [f64; 2],
    pub nav: [f64; 2],
    pub adf: [f64; 2],
    /// Whether the morse code of each station is heard.
    pub nav_ident: [bool; 2],
    pub adf_ident: [bool; 2],
    pub dme: [f64; 2],
    pub marker: bool,
    pub sensitive: bool,
}

/// How far the DME knob must be from its middle, where both stations are at their least. Estimate.
const MIDDLE: f64 = 2.0;
/// The least loudness of NAV 1 when the clearance head's key NAV AUDIO has it on. Estimate.
const NAV_AUDIO: f64 = 50.0;

#[derive(Debug, Default, Clone, Copy)]
struct Panel {
    key: Key,
    emergency: bool,
    muted: bool,
}

/// Both panels, the captain's first.
#[derive(Debug, Default, Clone)]
pub struct Audio([Panel; 2]);

impl Audio {
    /// A push. One key at a time is in. EMER comes out again by itself or by any other key: estimate.
    pub fn press(&mut self, side: usize, key: Key) {
        let panel = &mut self.0[side];
        if key == Key::Emergency {
            panel.emergency = !panel.emergency;
        } else {
            (panel.key, panel.emergency) = (key, false);
        }
    }

    /// The key that is in.
    pub fn key(&self, side: usize) -> Key {
        if self.0[side].emergency { Key::Emergency } else { self.0[side].key }
    }

    /// MUTE takes the sound of one marker beacon away, until the aircraft has left it: estimate.
    pub fn mute(&mut self, pushed: [bool; 2], passing: bool) {
        for (panel, pushed) in self.0.iter_mut().zip(pushed) {
            panel.muted = passing && (panel.muted || pushed);
        }
    }

    /// The panel that serves this seat. EMER works on a dead one too.
    fn serving(&self, seat: usize, radios: &Radios) -> Option<usize> {
        let other = 1 - seat;
        if radios.audio[seat] || self.0[seat].emergency { Some(seat) } else { radios.audio[other].then_some(other) }
    }

    /// The COM radio, 0 or 1, that the microphone of this seat goes to.
    pub fn transmits(&self, seat: usize, radios: &Radios) -> Option<usize> {
        match self.key(self.serving(seat, radios)?) {
            Key::Com1 | Key::Emergency => Some(0),
            Key::Com2 => Some(1),
            _ => None,
        }
    }

    /// What the player hears in this seat. `nav_audio`: the clearance head has NAV 1 on.
    pub fn heard(&self, seat: usize, knobs: &[Knobs; 2], radios: &Radios, nav_audio: bool) -> Heard {
        let Some(at) = self.serving(seat, radios) else { return Heard::default() };
        let (panel, knobs) = (&self.0[at], &knobs[at]);
        let live = |alive: bool, loud: f64| if alive { loud } else { 0.0 };
        if panel.emergency {
            // straight from the receiver, the HEADPHONE control alone sets it
            let com = [live(radios.com[0], knobs.headphone), 0.0];
            return Heard { panel: Some(at), com, ..Default::default() };
        }
        let speaker = if knobs.sidetone > 0.0 || knobs.mask { knobs.speaker } else { 0.0 };
        // the channels' knobs and the one of the headphone or the loudspeaker work in series
        let master = if at == seat { speaker.max(knobs.headphone) } else { speaker } / 100.0;
        let mix = |alive: [bool; 2], knobs: [f64; 2]| [0, 1].map(|i| live(alive[i], knobs[i] * master));
        let (com, mut nav, adf) = (mix(radios.com, knobs.com), mix(radios.nav, knobs.nav), mix(radios.adf, knobs.adf));
        let mut nav_ident = nav.map(|loud| loud > 0.0 && !knobs.voice);
        if nav_audio && radios.nav[0] && master > 0.0 {
            (nav[0], nav_ident[0]) = (nav[0].max(NAV_AUDIO * master), true);
        }
        let aside = [50.0 - knobs.dme, knobs.dme - 50.0].map(|part| if part > MIDDLE { part * 2.0 } else { 0.0 });
        let dme = if knobs.voice { [0.0; 2] } else { mix(radios.dme, aside) };
        Heard {
            panel: Some(at),
            com,
            nav,
            adf,
            nav_ident,
            adf_ident: adf.map(|loud| loud > 0.0 && !knobs.voice),
            dme,
            marker: master > 0.0 && !panel.muted,
            sensitive: knobs.sense > 50.0,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const ALL: Radios = Radios {
        com: [true; 2],
        nav: [true; 2],
        dme: [true; 2],
        adf: [true; 2],
        atc: [true; 2],
        audio: [true; 2],
        hot: false,
        com_by_hot: false,
    };
    const LEFT: Knobs = Knobs {
        com: [80.0, 40.0],
        nav: [50.0, 0.0],
        adf: [0.0, 20.0],
        dme: 50.0,
        sense: 0.0,
        speaker: 50.0,
        headphone: 100.0,
        sidetone: 50.0,
        mask: false,
        voice: false,
    };
    const RIGHT: Knobs = Knobs { com: [0.0, 100.0], dme: 90.0, sense: 90.0, ..LEFT };

    #[test]
    fn each_seat_hears_its_own_panel() {
        let audio = Audio::default();
        let left = audio.heard(0, &[LEFT, RIGHT], &ALL, false);
        assert_eq!((left.panel, left.com, left.nav, left.adf), (Some(0), [80.0, 40.0], [50.0, 0.0], [0.0, 20.0]));
        assert_eq!((left.nav_ident, left.adf_ident, left.dme), ([true, false], [false, true], [0.0; 2]));
        let right = audio.heard(1, &[LEFT, RIGHT], &ALL, false);
        assert_eq!((right.panel, right.com, right.dme, right.sensitive), (Some(1), [0.0, 100.0], [0.0, 80.0], true));
        assert!(left.marker && !left.sensitive);
    }

    #[test]
    fn a_dead_panel_leaves_the_other_one_s_loudspeaker() {
        let audio = Audio::default();
        let radios = Radios { audio: [false, true], ..ALL };
        let heard = audio.heard(0, &[LEFT, RIGHT], &radios, false);
        assert_eq!((heard.panel, heard.com), (Some(1), [0.0, 50.0]), "through its speaker at half");
        let off = Knobs { sidetone: 0.0, ..RIGHT };
        assert_eq!(audio.heard(0, &[LEFT, off], &radios, false).com, [0.0; 2]);
        assert_eq!(audio.heard(0, &[LEFT, Knobs { mask: true, ..off }], &radios, false).com, [0.0, 50.0]);
        assert_eq!(audio.heard(0, &[LEFT, RIGHT], &Radios { audio: [false; 2], ..ALL }, true), Heard::default());
    }

    #[test]
    fn headphone_and_loudspeaker_the_louder_one_counts() {
        let audio = Audio::default();
        let quiet = Knobs { headphone: 25.0, ..LEFT };
        assert_eq!(audio.heard(0, &[quiet, RIGHT], &ALL, false).com, [40.0, 20.0]);
        let alone = Knobs { sidetone: 0.0, ..quiet };
        assert_eq!(audio.heard(0, &[alone, RIGHT], &ALL, false).com, [20.0, 10.0]);
    }

    #[test]
    fn emergency_is_com_1_past_a_dead_panel() {
        let mut audio = Audio::default();
        audio.press(0, Key::Com2);
        audio.press(0, Key::Emergency);
        let dark = Radios { audio: [false; 2], ..ALL };
        let heard = audio.heard(0, &[Knobs { headphone: 70.0, ..LEFT }, RIGHT], &dark, true);
        assert_eq!(heard, Heard { panel: Some(0), com: [70.0, 0.0], ..Default::default() });
        assert_eq!((audio.transmits(0, &dark), audio.transmits(1, &dark)), (Some(0), None));
        assert_eq!(audio.heard(0, &[LEFT, RIGHT], &Radios { com: [false, true], ..dark }, false).com, [0.0; 2]);
        audio.press(0, Key::Emergency);
        assert_eq!((audio.key(0), audio.transmits(0, &ALL)), (Key::Com2, Some(1)), "the key before is in again");
        audio.press(0, Key::Emergency);
        audio.press(0, Key::Address);
        assert_eq!((audio.key(0), audio.transmits(0, &ALL)), (Key::Address, None));
    }

    #[test]
    fn a_dead_radio_is_silent_and_voice_takes_the_morse_away() {
        let audio = Audio::default();
        let radios = Radios { com: [false, true], nav: [false, true], adf: [true, false], dme: [true, false], ..ALL };
        let heard = audio.heard(1, &[LEFT, RIGHT], &radios, true);
        assert_eq!((heard.com, heard.nav, heard.adf, heard.dme), ([0.0, 100.0], [0.0; 2], [0.0; 2], [0.0; 2]));
        let voice = Knobs { voice: true, dme: 0.0, ..LEFT };
        let heard = audio.heard(0, &[voice, RIGHT], &ALL, false);
        assert_eq!((heard.nav_ident, heard.adf_ident, heard.dme), ([false; 2], [false; 2], [0.0; 2]));
        assert!(audio.heard(0, &[voice, RIGHT], &ALL, true).nav_ident[0], "NAV AUDIO of the clearance head");
        let silent = Knobs { nav: [0.0; 2], ..LEFT };
        assert_eq!(audio.heard(0, &[silent, RIGHT], &ALL, true).nav, [NAV_AUDIO, 0.0]);
    }

    #[test]
    fn mute_lasts_for_one_beacon() {
        let mut audio = Audio::default();
        let marker = |audio: &Audio, seat| audio.heard(seat, &[LEFT, RIGHT], &ALL, false).marker;
        audio.mute([true, false], false);
        assert!(marker(&audio, 0), "nothing to mute");
        audio.mute([true, false], true);
        audio.mute([false; 2], true);
        assert!(!marker(&audio, 0) && marker(&audio, 1));
        audio.mute([false; 2], false);
        audio.mute([false; 2], true);
        assert!(marker(&audio, 0));
    }
}
