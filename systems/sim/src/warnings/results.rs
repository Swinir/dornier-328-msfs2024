//! What the crew warnings tell the lamps, the sounds and the screens: `L:DO328_...` without that beginning, and its
//! value.
use do328_core::warnings::{Warnings, master::Word, sounds::Sound};

/// The words that no other system writes. A lamp's name is its cell in the red panel and its word.
const WORDS: [(Word, &str); 10] = [
    (Word::FireLeft, "WARN_LH_FIRE_LH_ENG_FIRE"),
    (Word::FireRight, "WARN_RH_FIRE_RH_ENG_FIRE"),
    (Word::FireApu, "WARN_OXYGEN_LOWER_APU_FIRE"),
    (Word::OilLeft, "WARN_L_OIL_PRS_L_OIL_PRS"),
    (Word::OilRight, "WARN_R_OIL_PRS_R_OIL_PRS"),
    (Word::Doors, "WARN_DOORS_DOORS"),
    (Word::Displays, "WARN_LAV_FIRE_PFD"),
    (Word::Configuration, "WARN_TO_CONF_T_O_CONF"),
    (Word::Lavatory, "WARN_LAV_FIRE_LOWER_LAV_FIRE"),
    (Word::Baggage, "WARN_DOORS_LOWER_CARG_FIRE"),
];

/// 1 for as long as it should be heard, and never two at a time.
const SOUNDS: [(Sound, &str); 7] = [
    (Sound::Shaker, "SOUND_STICK_SHAKER"),
    (Sound::Bell, "SOUND_FIRE_BELL"),
    (Sound::Configuration, "SOUND_TAKEOFF_HORN"),
    (Sound::Overspeed, "SOUND_OVERSPEED"),
    (Sound::Gear, "SOUND_GEAR_HORN"),
    (Sound::Triple, "SOUND_TRIPLE_CHIME"),
    (Sound::Single, "SOUND_SINGLE_CHIME"),
];

/// All of them, always in the same order.
pub fn results(now: &Warnings) -> Vec<(&'static str, f64)> {
    let is = |state: bool| f64::from(u8::from(state));
    let mut all: Vec<_> = WORDS.iter().map(|&(word, name)| (name, is(now.words[word as usize]))).collect();
    all.extend(SOUNDS.iter().map(|&(sound, name)| (name, is(now.player.heard == Some(sound)))));
    all.extend([
        // the red halves of the MASTER buttons flash; the model does the blinking, here and in the gear lever
        ("MASTER_WARNING", is(now.master.flashes)),
        ("LAMP_GEAR_LEVER", is(now.gear)),
        // for the messages of the screens
        ("PHASE_TAKEOFF", is(now.phase.takeoff)),
        ("TO_CONF_FLAPS", is(now.wrong.flaps)),
        ("TO_CONF_TRIM", is(now.wrong.trim)),
        ("TO_CONF_PROPS", is(now.wrong.propellers)),
        ("TO_CONF_BRAKE", is(now.wrong.brake)),
        ("TO_CONF_FEATHER", is(now.wrong.feather)),
        // for the columns
        ("SHAKER_LH", is(now.stall.shakes[0])),
        ("SHAKER_RH", is(now.stall.shakes[1])),
        ("PUSHER", now.stall.pushed),
        ("PUSHER_DISARMED", is(now.stall.disarmed)),
        ("PUSH_RESET_FAIL", is(now.stall.stuck)),
    ]);
    all
}
