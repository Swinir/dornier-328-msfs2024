//! Finds what is new in the counts of the buttons and of the pitch wheel, and at the knobs.
use super::inputs::{Button, Inputs};

/// What was done since the last step.
#[derive(Debug, Default)]
pub struct News {
    pressed: [u32; Button::ALL.len()],
    /// Clicks of the pitch wheel.
    pub clicks: i32,
    /// Knots by which the IAS knob was turned.
    pub speed: f64,
    /// The ALT knob was turned.
    pub altitude: bool,
}

impl News {
    /// How often this button was pressed.
    pub fn pressed(&self, button: Button) -> u32 {
        self.pressed[button as usize]
    }
}

/// The counts and knobs as they were.
#[derive(Debug, Default, Clone)]
pub struct Panel {
    seen: Option<Inputs>,
}

impl Panel {
    /// The news. What was pressed before the first step does not count, nor does a count that starts again from 0.
    /// Without power for the panel only the buttons on the wheels and on the power levers are heard. The knobs stand on
    /// other panels.
    pub fn news(&mut self, inputs: &Inputs, powered: bool) -> News {
        let seen = self.seen.replace(inputs.clone()).unwrap_or(inputs.clone());
        let mut news = News {
            speed: inputs.speed_knob - seen.speed_knob,
            altitude: (inputs.selected - seen.selected).abs() > 0.5,
            ..Default::default()
        };
        let elsewhere = [Button::Disconnect, Button::GoAround];
        for button in Button::ALL.into_iter().filter(|button| powered || elsewhere.contains(button)) {
            let i = button as usize;
            news.pressed[i] = inputs.pressed[i].saturating_sub(seen.pressed[i]);
        }
        if powered {
            news.clicks = inputs.wheel.saturating_sub(seen.wheel);
        }
        news
    }
}
