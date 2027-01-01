//! Where the pilot's own stick and pedals stand. While the module holds a control, the simulator's control variable no
//! longer tells it: the simulator only begins to move the control towards the stick in each picture, and the module puts
//! it back, seen in the simulator on 2026-12-31. The key events of the stick say it: the parameters of the SDK's
//! `AILERON_SET` and its like go from -16383 to 16383, right and down being negative.
//!
//! The throttle axes are heard the same way, for the levers that the player has calibrated: their raw values.
#[cfg(any(test, target_arch = "wasm32"))]
const WHOLE: f64 = 16383.0;

/// The events of an axis with their numbers in the SDK's `MSFS_EventsEnum.h`: ailerons, elevators, rudder.
#[cfg(any(test, target_arch = "wasm32"))]
const EVENTS: [[i32; 2]; 3] = [[159, 227], [158, 226], [160, 228]];
/// `KEY_ID_MIN` of that file.
#[cfg(any(test, target_arch = "wasm32"))]
const FIRST: i32 = 0x0001_0000;

/// The events that a throttle axis may send, by the lever that they move: 1, 2, or both. Which of them the player's
/// hardware sends is the simulator's choice.
#[cfg(any(test, target_arch = "wasm32"))]
const LEVERS: [&[i32]; 3] = [&[284, 884, 1567], &[285, 887, 1574], &[161, 229, 1560]];

/// The levers that an event moves, and its raw value.
#[cfg(any(test, target_arch = "wasm32"))]
fn pushed(event: i32, value: u32) -> Option<([bool; 2], f64)> {
    let which = LEVERS.iter().position(|all| all.contains(&(event - FIRST)))?;
    Some(([which != 1, which != 0], f64::from(value.cast_signed())))
}

/// The axis that an event moves, and where to, as the control variables have it.
#[cfg(any(test, target_arch = "wasm32"))]
fn moved(event: i32, value: u32) -> Option<(usize, f64)> {
    let axis = EVENTS.iter().position(|both| both.contains(&(event - FIRST)))?;
    Some((axis, (-f64::from(value.cast_signed()) / WHOLE).clamp(-1.0, 1.0)))
}

#[cfg(target_arch = "wasm32")]
mod real {
    use std::cell::Cell;
    use std::ffi::c_void;

    use crate::vars::Params;

    type Handler = extern "C" fn(i32, *const Params, *mut c_void);

    #[link(wasm_import_module = "env")]
    unsafe extern "C" {
        fn fsEventsRegisterKeyEventHandler(handler: Handler, user: *mut c_void);
        fn fsEventsUnregisterKeyEventHandler(handler: Handler, user: *mut c_void);
    }

    thread_local! {
        static PLACES: Cell<[Option<f64>; 3]> = const { Cell::new([None; 3]) };
        static AXES: Cell<[Option<f64>; 2]> = const { Cell::new([None; 2]) };
    }

    /// The simulator hands the values over by their place in memory, as C does with a structure.
    extern "C" fn heard(event: i32, values: *const Params, _: *mut c_void) {
        // SAFETY: the simulator's values live until this returns, and `first` looks at their number.
        let Some(value) = (unsafe { values.as_ref() }).and_then(Params::first) else { return };
        if let Some((axis, to)) = super::moved(event, value) {
            let mut places = PLACES.get();
            places[axis] = Some(to);
            PLACES.set(places);
        }
        if let Some((which, raw)) = super::pushed(event, value) {
            let mut axes = AXES.get();
            for (axis, moved) in axes.iter_mut().zip(which) {
                if moved {
                    *axis = Some(raw);
                }
            }
            AXES.set(axes);
        }
    }

    pub fn listen(on: bool) {
        let act = if on { fsEventsRegisterKeyEventHandler } else { fsEventsUnregisterKeyEventHandler };
        // SAFETY: `heard` lives as long as the module, and wants nothing of its user's pointer.
        unsafe { act(heard, std::ptr::null_mut()) };
        PLACES.set([None; 3]);
        AXES.set([None; 2]);
    }

    pub fn places() -> [Option<f64>; 3] {
        PLACES.get()
    }

    pub fn axes() -> [Option<f64>; 2] {
        AXES.get()
    }
}

/// Begins or ends to listen.
pub fn listen(on: bool) {
    #[cfg(target_arch = "wasm32")]
    real::listen(on);
    #[cfg(not(target_arch = "wasm32"))]
    let _ = on;
}

/// Where the stick and the pedals were moved last, if they were.
#[cfg(target_arch = "wasm32")]
pub use real::places;

/// What the axes of the two power levers said last, if they did.
pub fn levers() -> [Option<f64>; 2] {
    #[cfg(target_arch = "wasm32")]
    return real::axes();
    #[cfg(not(target_arch = "wasm32"))]
    [None; 2]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_events_of_the_stick_tell_where_it_stands() {
        let left = moved(FIRST + 159, 13000);
        assert!(left.is_some_and(|(axis, to)| axis == 0 && (to + 0.7935).abs() < 1e-3), "{left:?}");
        assert_eq!(moved(FIRST + 227, (-16383_i32).cast_unsigned()), Some((0, 1.0)));
        assert_eq!(moved(FIRST + 226, 0), Some((1, 0.0)));
        assert_eq!(moved(FIRST + 228, 16384), Some((2, -1.0)));
        assert_eq!(moved(FIRST + 75, 1), None);
    }

    #[test]
    fn a_throttle_axis_moves_one_lever_or_both() {
        assert_eq!(pushed(FIRST + 1567, 1), Some(([true, false], 1.0)));
        assert_eq!(pushed(FIRST + 887, (-5_i32).cast_unsigned()), Some(([false, true], -5.0)));
        assert_eq!(pushed(FIRST + 1560, 7), Some(([true, true], 7.0)));
        assert_eq!(pushed(FIRST + 159, 7), None);
    }
}
