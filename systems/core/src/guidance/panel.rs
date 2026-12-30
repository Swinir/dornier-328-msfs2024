//! Finds what is new in the counts of the buttons and of the pitch wheel.
use super::inputs::{Button, Inputs};

/// What was done since the last step.
#[derive(Debug, Default)]
pub struct News {
    pressed: [u32; Button::ALL.len()],
    /// Clicks of the pitch wheel.
    pub clicks: i32,
}

impl News {
    /// How often this button was pressed.
    pub fn pressed(&self, button: Button) -> u32 {
        self.pressed[button as usize]
    }
}

/// The counts as they were.
#[derive(Debug, Default, Clone)]
pub struct Panel {
    seen: Option<([u32; Button::ALL.len()], i32)>,
}

impl Panel {
    /// The news. What was pressed before the first step does not count, nor does a count that starts again from 0.
    /// Without power for the panel only the button on the wheels is heard.
    pub fn news(&mut self, inputs: &Inputs, powered: bool) -> News {
        let (pressed, wheel) =
            self.seen.replace((inputs.pressed, inputs.wheel)).unwrap_or((inputs.pressed, inputs.wheel));
        let mut news = News::default();
        for button in Button::ALL.into_iter().filter(|&button| powered || button == Button::Disconnect) {
            news.pressed[button as usize] = inputs.pressed[button as usize].saturating_sub(pressed[button as usize]);
        }
        if powered {
            news.clicks = inputs.wheel.saturating_sub(wheel);
        }
        news
    }
}
