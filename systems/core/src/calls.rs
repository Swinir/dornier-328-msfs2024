//! The calls between the cockpit, the cabin and the ground crew: the buttons EMG, CABIN and GND. AOM volume 2, PDF
//! pages 177 to 179 and 201 to 204. The passenger address system runs them, so nothing works without it.
//!
//! Nobody sits in the cabin of the simulator. So a call from the cockpit is answered after a time, and the cabin calls
//! by itself when there is smoke in the lavatory. All times are estimates.

/// The buttons, in the order of their numbers.
pub const LINES: usize = 3;
/// The place of the emergency line, and of the ground crew's.
pub const EMERGENCY: usize = 0;
/// See [`EMERGENCY`].
pub const GROUND: usize = 2;

/// Seconds until each station answers.
const ANSWERS: [f64; LINES] = [2.0, 4.0, 6.0];
/// Seconds that an answer takes to be said.
const SAID: f64 = 4.0;
/// Seconds until a caller in the cabin or on the ground gives up.
const PATIENT: f64 = 60.0;
/// Seconds after which the attendant tells of smoke in the lavatory.
const SEEN: f64 = 10.0;
/// Half of the flash of a button's light, in seconds.
const FLASH: f64 = 0.5;
/// Seconds that a chime is asked for.
const CHIME: f64 = 1.0;

/// What a line does, with the seconds since it began.
#[derive(Debug, Default, Clone, Copy, PartialEq)]
enum Line {
    #[default]
    Quiet,
    /// The cockpit has called and waits.
    Calls(f64),
    /// Both sides are connected.
    Talks(f64),
    /// Somebody calls the cockpit.
    Rings(f64),
}

/// What the crew and the aircraft do in one step.
#[derive(Debug, Default, Clone, Copy)]
#[allow(missing_docs)]
pub struct Inputs {
    /// The passenger address system has power.
    pub power: bool,
    pub on_ground: bool,
    /// The buttons, for the one step in which each is pushed.
    pub pushed: [bool; LINES],
    /// Somebody asks to call the cockpit on this line.
    pub asked: [bool; LINES],
    /// Smoke has been found in the lavatory.
    pub smoke: bool,
    /// FASTEN SEAT BELTS and NO SMOKING are lit.
    pub signs: [bool; 2],
    /// A microphone key PA is in.
    pub announces: bool,
}

/// The lines, their lights and the chimes.
#[derive(Debug, Default, Clone)]
pub struct Calls {
    lines: [Line; LINES],
    smoke: f64,
    told: bool,
    /// What was lit in the step before; none before the first.
    before: Option<([bool; 2], bool)>,
    /// Seconds that the chimes last yet: in the cockpit, in the cabin, and the sounder of the ground crew.
    chimes: [f64; 3],
}

impl Calls {
    /// One step.
    pub fn step(&mut self, inputs: &Inputs, seconds: f64) {
        self.chimes = self.chimes.map(|left| (left - seconds).max(0.0));
        let ([belts, smoking], announces) =
            self.before.replace((inputs.signs, inputs.announces)).unwrap_or((inputs.signs, inputs.announces));
        self.smoke = if inputs.smoke { self.smoke + seconds } else { 0.0 };
        self.told &= inputs.smoke;
        if !inputs.power {
            (self.lines, self.chimes) = (Default::default(), Default::default());
            return;
        }
        if inputs.signs[0] && !belts || inputs.signs[1] && !smoking || inputs.announces && !announces {
            self.chimes[1] = CHIME;
        }
        let mut asked = inputs.asked;
        if self.smoke >= SEEN && !self.told {
            (self.told, asked[EMERGENCY]) = (true, true);
        }
        for (i, line) in self.lines.iter_mut().enumerate() {
            let there = i != GROUND || inputs.on_ground;
            *line = match *line {
                Line::Quiet if inputs.pushed[i] => {
                    self.chimes[if i == GROUND { 2 } else { 1 }] = CHIME;
                    Line::Calls(0.0)
                }
                Line::Quiet if asked[i] && there => {
                    self.chimes[0] = CHIME;
                    Line::Rings(0.0)
                }
                // a push on the flashing button connects, any other one ends the call
                Line::Rings(_) if inputs.pushed[i] => Line::Talks(0.0),
                _ if inputs.pushed[i] => Line::Quiet,
                Line::Calls(gone) if there && gone >= ANSWERS[i] => Line::Talks(0.0),
                Line::Calls(gone) => Line::Calls(gone + seconds),
                Line::Rings(gone) if gone >= PATIENT => Line::Quiet,
                Line::Rings(gone) => Line::Rings(gone + seconds),
                // the ground crew's plug is out once the aircraft flies
                Line::Talks(_) if !there => Line::Quiet,
                Line::Talks(gone) => Line::Talks(gone + seconds),
                Line::Quiet => Line::Quiet,
            };
        }
    }

    /// The word CALL in each button: steady when the crew has chosen the line, flashing while somebody calls.
    pub fn lights(&self) -> [bool; LINES] {
        self.lines.map(|line| match line {
            Line::Quiet => false,
            Line::Rings(gone) => gone % (2.0 * FLASH) < FLASH,
            Line::Calls(_) | Line::Talks(_) => true,
        })
    }

    /// The number of the line on which somebody speaks to the crew now, from 1, or 0.
    pub fn answer(&self) -> usize {
        self.lines.iter().position(|line| matches!(line, Line::Talks(gone) if *gone < SAID)).map_or(0, |i| i + 1)
    }

    /// Whether there is a chime in the cockpit, one in the cabin, and the sounder of the ground crew.
    pub fn chimes(&self) -> [bool; 3] {
        self.chimes.map(|left| left > 0.0)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::clock::STEP;

    const QUIET: Inputs = Inputs {
        power: true,
        on_ground: true,
        pushed: [false; LINES],
        asked: [false; LINES],
        smoke: false,
        signs: [false; 2],
        announces: false,
    };
    const CABIN: usize = 1;

    fn run(calls: &mut Calls, inputs: &Inputs, seconds: f64) {
        (0..(seconds / STEP).round() as u32).for_each(|_| calls.step(inputs, STEP));
    }
    fn push(calls: &mut Calls, i: usize, inputs: &Inputs) {
        let mut pushed = [false; LINES];
        pushed[i] = true;
        calls.step(&Inputs { pushed, ..*inputs }, STEP);
    }
    fn ask(calls: &mut Calls, i: usize, inputs: &Inputs) {
        let mut asked = [false; LINES];
        asked[i] = true;
        calls.step(&Inputs { asked, ..*inputs }, STEP);
    }

    #[test]
    fn the_cabin_hears_a_chime_and_answers() {
        let mut calls = Calls::default();
        push(&mut calls, CABIN, &QUIET);
        assert_eq!((calls.lights(), calls.chimes(), calls.answer()), ([false, true, false], [false, true, false], 0));
        run(&mut calls, &QUIET, 5.0);
        assert_eq!((calls.lights(), calls.chimes(), calls.answer()), ([false, true, false], [false; 3], 2));
        run(&mut calls, &QUIET, 5.0);
        assert_eq!((calls.lights()[CABIN], calls.answer()), (true, 0), "the line stays open");
        push(&mut calls, CABIN, &QUIET);
        assert_eq!(calls.lights(), [false; 3]);
    }

    #[test]
    fn a_second_push_cancels_a_call() {
        let mut calls = Calls::default();
        push(&mut calls, EMERGENCY, &QUIET);
        push(&mut calls, EMERGENCY, &QUIET);
        run(&mut calls, &QUIET, 5.0);
        assert_eq!((calls.lights(), calls.answer()), ([false; 3], 0));
    }

    #[test]
    fn the_ground_crew_is_there_only_on_the_ground() {
        let (mut calls, flies) = (Calls::default(), Inputs { on_ground: false, ..QUIET });
        push(&mut calls, GROUND, &flies);
        assert_eq!(calls.chimes(), [false, false, true]);
        run(&mut calls, &flies, 20.0);
        assert_eq!((calls.lights()[GROUND], calls.answer()), (true, 0), "nobody answers");
        run(&mut calls, &QUIET, 1.0);
        assert_eq!(calls.answer(), 3);
        run(&mut calls, &flies, 1.0);
        ask(&mut calls, GROUND, &flies);
        assert_eq!(calls.lights(), [false; 3]);
    }

    #[test]
    fn a_call_to_the_cockpit_flashes_until_its_button_is_pushed() {
        let mut calls = Calls::default();
        ask(&mut calls, CABIN, &QUIET);
        assert_eq!((calls.lights()[CABIN], calls.chimes()), (true, [true, false, false]));
        run(&mut calls, &QUIET, 0.6);
        assert!(!calls.lights()[CABIN]);
        run(&mut calls, &QUIET, 0.5);
        assert!(calls.lights()[CABIN]);
        push(&mut calls, CABIN, &QUIET);
        run(&mut calls, &QUIET, 0.6);
        assert_eq!((calls.lights()[CABIN], calls.answer()), (true, 2));
        push(&mut calls, CABIN, &QUIET);
        ask(&mut calls, CABIN, &QUIET);
        run(&mut calls, &QUIET, 61.0);
        assert_eq!(calls.lights(), [false; 3], "the caller has given up");
    }

    #[test]
    fn the_attendant_tells_of_smoke_once() {
        let (mut calls, smoke) = (Calls::default(), Inputs { smoke: true, ..QUIET });
        run(&mut calls, &smoke, 9.0);
        assert_eq!(calls.lights(), [false; 3]);
        run(&mut calls, &smoke, 1.2);
        assert!(calls.lights()[EMERGENCY]);
        push(&mut calls, EMERGENCY, &smoke);
        push(&mut calls, EMERGENCY, &smoke);
        run(&mut calls, &smoke, 30.0);
        assert_eq!(calls.lights(), [false; 3]);
    }

    #[test]
    fn the_signs_and_an_announcement_chime_in_the_cabin() {
        let mut calls = Calls::default();
        let signs = Inputs { signs: [true, false], ..QUIET };
        calls.step(&signs, STEP);
        assert_eq!(calls.chimes(), [false; 3], "they were lit when all began");
        let all = Inputs { signs: [true; 2], ..QUIET };
        calls.step(&all, STEP);
        assert_eq!(calls.chimes(), [false, true, false]);
        run(&mut calls, &all, 2.0);
        calls.step(&signs, STEP);
        assert_eq!(calls.chimes(), [false; 3], "none when one goes out");
        calls.step(&Inputs { announces: true, ..signs }, STEP);
        assert_eq!(calls.chimes(), [false, true, false]);
    }

    #[test]
    fn without_power_all_is_dead() {
        let (mut calls, dead) = (Calls::default(), Inputs { power: false, ..QUIET });
        push(&mut calls, CABIN, &QUIET);
        run(&mut calls, &dead, 0.1);
        push(&mut calls, CABIN, &dead);
        ask(&mut calls, EMERGENCY, &dead);
        assert_eq!((calls.lights(), calls.chimes()), ([false; 3], [false; 3]));
    }
}
