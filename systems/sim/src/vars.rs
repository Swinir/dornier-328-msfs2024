//! The simulator's variables. The functions and types are declared here from the SDK's documentation of its Vars API,
//! so that no binding made by others is needed.
#[cfg(any(test, not(target_arch = "wasm32")))]
use std::collections::BTreeMap;

/// A variable of our own (`L:`), by the number the simulator gave it.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Own(i32);

/// A variable of the simulator's (`A:`) with its unit and, for those that have one, its index.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Given {
    name: i32,
    unit: i32,
    index: Option<u32>,
}

/// What the module asks of the simulator. The tests put a [`Fake`] in its place.
pub trait Vars {
    /// Finds or makes a variable of our own. The name goes without `L:`.
    fn own(&mut self, name: &str) -> Own;
    /// Its value, 0 when the simulator cannot say.
    fn own_value(&self, own: Own) -> f64;
    /// Sets it.
    fn set_own(&mut self, own: Own, value: f64);
    /// Finds a variable of the simulator's. None if it knows no such name or unit.
    fn given(&mut self, name: &str, unit: &str, index: Option<u32>) -> Option<Given>;
    /// Its value, 0 when the simulator cannot say.
    fn given_value(&self, given: Given) -> f64;
    /// Sets a variable of the simulator's, one that its documentation calls settable.
    fn set_given(&mut self, given: Given, value: f64);
    /// Closes or opens a line of the simulator's own electrics, by its number in `systems.cfg`.
    fn connect(&mut self, line: u32, closed: bool);
    /// Sets or releases the simulator's own parking brake.
    fn park(&mut self, set: bool);
    /// Sends one of the simulator's key events by its name, with its values in the order of the SDK's page.
    fn event(&mut self, event: &str, values: &[i32]);
    /// Where the pilot's own ailerons, elevators and rudder were moved last, -1 to 1, if they were: `stick.rs`.
    fn stick(&self) -> [Option<f64>; 3];
    /// Switches a pump of the simulator's fuel system, by its number in `flight_model.cfg`.
    fn fuel_pump(&mut self, pump: u32, on: bool);
    /// Opens or closes a valve of it.
    fn fuel_valve(&mut self, valve: u32, open: bool);
}

/// The simulator itself.
#[derive(Debug, Default)]
pub struct Sim;

/// A key event in the simulator's calculator code. It takes the values from the top of a stack, so the first is written
/// last; an event without one is given a 1, as in the cockpit's own code.
#[cfg_attr(not(target_arch = "wasm32"), allow(dead_code))]
fn calculator_code(event: &str, values: &[i32]) -> String {
    match values {
        [] => format!("1 (>K:{event})"),
        [value] => format!("{value} (>K:{event})"),
        _ => {
            let stack: Vec<String> = values.iter().rev().map(i32::to_string).collect();
            format!("{} (>K:{}:{event})", stack.join(" "), values.len())
        }
    }
}

#[cfg(target_arch = "wasm32")]
pub use real::Params;

#[cfg(target_arch = "wasm32")]
mod real {
    use super::{Given, Own, Sim, Vars, calculator_code};
    use std::ffi::{CString, c_char};

    /// One extra value of a call. The SDK packs its types to 4 bytes: the kind, then 24 bytes that hold the value.
    #[repr(C, align(4))]
    pub struct Param {
        kind: u8,
        value: [u32; 6],
    }

    /// The values of a call or of an event.
    #[repr(C)]
    pub struct Params {
        size: u32,
        array: *const Param,
    }

    impl Params {
        /// The first value, if there is one.
        pub fn first(&self) -> Option<u32> {
            if self.size == 0 {
                return None;
            }
            // SAFETY: the simulator says how many there are.
            unsafe { self.array.as_ref() }.map(|param| param.value[0])
        }
    }

    const WHOLE_NUMBER: u8 = 0;
    const USER_AIRCRAFT: u32 = 0;
    const NONE: i32 = -1;

    #[link(wasm_import_module = "env")]
    unsafe extern "C" {
        fn fsVarsGetUnitId(name: *const c_char) -> i32;
        fn fsVarsRegisterLVar(name: *const c_char) -> i32;
        fn fsVarsLVarGet(var: i32, unit: i32, result: *mut f64) -> u32;
        fn fsVarsLVarSet(var: i32, unit: i32, value: f64) -> u32;
        fn fsVarsGetAVarId(name: *const c_char) -> i32;
        fn fsVarsAVarGet(var: i32, unit: i32, params: Params, result: *mut f64, target: u32) -> u32;
        fn fsVarsAVarSet(var: i32, unit: i32, params: Params, value: f64, target: u32) -> u32;
        // The SDK calls it deprecated, but the simulator (1.9.37.0) was seen to ignore every event that this module sent
        // with the functions that take an event's number: fsEventsTriggerKeyEvent and both trigger_key_event.
        fn execute_calculator_code(
            code: *const c_char,
            number: *mut f64,
            whole: *mut i32,
            words: *mut *const c_char,
        ) -> i32;
    }

    fn text(name: &str) -> CString {
        CString::new(name).unwrap_or_default()
    }

    impl Vars for Sim {
        fn own(&mut self, name: &str) -> Own {
            // SAFETY: the text lives until the call is over.
            Own(unsafe { fsVarsRegisterLVar(text(name).as_ptr()) })
        }

        fn own_value(&self, own: Own) -> f64 {
            let mut value = 0.0;
            // SAFETY: the simulator writes one number to the given place.
            let error = unsafe { fsVarsLVarGet(own.0, NONE, &mut value) };
            if error == 0 { value } else { 0.0 }
        }

        fn set_own(&mut self, own: Own, value: f64) {
            // SAFETY: only numbers are handed over.
            unsafe { fsVarsLVarSet(own.0, NONE, value) };
        }

        fn given(&mut self, name: &str, unit: &str, index: Option<u32>) -> Option<Given> {
            // SAFETY: the texts live until the calls are over.
            let (name, unit) = unsafe { (fsVarsGetAVarId(text(name).as_ptr()), fsVarsGetUnitId(text(unit).as_ptr())) };
            (name != 0 && unit != NONE).then_some(Given { name, unit, index })
        }

        fn given_value(&self, given: Given) -> f64 {
            let index = given.index.map(|index| Param { kind: WHOLE_NUMBER, value: [index, 0, 0, 0, 0, 0] });
            let params = Params {
                size: u32::from(index.is_some()),
                array: index.as_ref().map_or(std::ptr::null(), std::ptr::from_ref),
            };
            let mut value = 0.0;
            // SAFETY: `index` lives until the call is over, and the simulator writes one number to the given place.
            let error = unsafe { fsVarsAVarGet(given.name, given.unit, params, &mut value, USER_AIRCRAFT) };
            if error == 0 { value } else { 0.0 }
        }

        fn set_given(&mut self, given: Given, value: f64) {
            let index = given.index.map(|index| Param { kind: WHOLE_NUMBER, value: [index, 0, 0, 0, 0, 0] });
            let params = Params {
                size: u32::from(index.is_some()),
                array: index.as_ref().map_or(std::ptr::null(), std::ptr::from_ref),
            };
            // SAFETY: `index` lives until the call is over.
            unsafe { fsVarsAVarSet(given.name, given.unit, params, value, USER_AIRCRAFT) };
        }

        fn connect(&mut self, line: u32, closed: bool) {
            self.event("ELECTRICAL_LINE_CONNECTION_SET", &[line.cast_signed(), i32::from(closed)]);
        }

        fn park(&mut self, set: bool) {
            self.event("PARKING_BRAKE_SET", &[i32::from(set)]);
        }

        fn event(&mut self, event: &str, values: &[i32]) {
            use std::ptr::null_mut;
            let code = text(&calculator_code(event, values));
            // SAFETY: `code` lives until the call is over, and no result is asked for.
            unsafe { execute_calculator_code(code.as_ptr(), null_mut(), null_mut(), null_mut()) };
        }

        fn stick(&self) -> [Option<f64>; 3] {
            crate::stick::places()
        }

        fn fuel_pump(&mut self, pump: u32, on: bool) {
            self.event("FUELSYSTEM_PUMP_SET", &[pump.cast_signed(), i32::from(on)]);
        }

        fn fuel_valve(&mut self, valve: u32, open: bool) {
            self.event("FUELSYSTEM_VALVE_SET", &[valve.cast_signed(), i32::from(open)]);
        }
    }
}

#[cfg(not(target_arch = "wasm32"))]
impl Vars for Sim {
    fn own(&mut self, _: &str) -> Own {
        unreachable!("only the simulator has it")
    }
    fn own_value(&self, _: Own) -> f64 {
        unreachable!("only the simulator has it")
    }
    fn set_own(&mut self, _: Own, _: f64) {
        unreachable!("only the simulator has it")
    }
    fn given(&mut self, _: &str, _: &str, _: Option<u32>) -> Option<Given> {
        unreachable!("only the simulator has it")
    }
    fn given_value(&self, _: Given) -> f64 {
        unreachable!("only the simulator has it")
    }
    fn set_given(&mut self, _: Given, _: f64) {
        unreachable!("only the simulator has it")
    }
    fn connect(&mut self, _: u32, _: bool) {
        unreachable!("only the simulator has it")
    }
    fn park(&mut self, _: bool) {
        unreachable!("only the simulator has it")
    }

    fn event(&mut self, _: &str, _: &[i32]) {
        unreachable!("only the simulator has it")
    }
    fn stick(&self) -> [Option<f64>; 3] {
        unreachable!("only the simulator has it")
    }

    fn fuel_pump(&mut self, _: u32, _: bool) {
        unreachable!("only the simulator has it")
    }
    fn fuel_valve(&mut self, _: u32, _: bool) {
        unreachable!("only the simulator has it")
    }
}

/// A simulator of made-up values, for the tests. A variable of the simulator's is known once it is in `given`, with
/// its index after a colon.
#[cfg(any(test, not(target_arch = "wasm32")))]
#[derive(Debug, Default)]
pub struct Fake {
    /// Our own variables by name.
    pub own: BTreeMap<String, f64>,
    /// The simulator's variables by name.
    pub given: BTreeMap<String, f64>,
    /// How often it was told to close or open a line.
    pub told: u32,
    /// How often one of its variables was set.
    pub set: u32,
    /// The key events that it was sent, with their values.
    pub events: Vec<(String, Vec<i32>)>,
    /// Where the stick and the pedals are.
    pub stick: [Option<f64>; 3],
    names: Vec<String>,
}

#[cfg(any(test, not(target_arch = "wasm32")))]
impl Fake {
    fn number(&mut self, name: String) -> i32 {
        let place = self.names.iter().position(|known| *known == name).unwrap_or_else(|| {
            self.names.push(name);
            self.names.len() - 1
        });
        i32::try_from(place).expect("few names")
    }

    fn name(&self, number: i32) -> &String {
        &self.names[usize::try_from(number).expect("made by number()")]
    }
}

#[cfg(any(test, not(target_arch = "wasm32")))]
impl Vars for Fake {
    fn own(&mut self, name: &str) -> Own {
        self.own.entry(name.into()).or_default();
        Own(self.number(name.into()))
    }

    fn own_value(&self, own: Own) -> f64 {
        self.own[self.name(own.0)]
    }

    fn set_own(&mut self, own: Own, value: f64) {
        self.own.insert(self.name(own.0).clone(), value);
    }

    fn given(&mut self, name: &str, _unit: &str, index: Option<u32>) -> Option<Given> {
        let full = index.map_or(name.into(), |index| format!("{name}:{index}"));
        self.given.contains_key(&full).then(|| Given { name: self.number(full), unit: 0, index })
    }

    fn given_value(&self, given: Given) -> f64 {
        self.given[self.name(given.name)]
    }

    fn set_given(&mut self, given: Given, value: f64) {
        self.set += 1;
        let name = self.name(given.name).clone();
        // a brake pedal's place takes no writing: the simulator (2024) was seen to brake in full on any figure above 0
        // and to keep braking on 0
        let value = match name.as_str() {
            "BRAKE LEFT POSITION" | "BRAKE RIGHT POSITION" => {
                if value > 0.0 {
                    1.0
                } else {
                    self.given[&name]
                }
            }
            _ => value,
        };
        self.given.insert(name, value);
    }

    fn park(&mut self, set: bool) {
        self.given.insert("BRAKE PARKING POSITION".into(), f64::from(u8::from(set)));
    }

    fn event(&mut self, event: &str, values: &[i32]) {
        self.events.push((event.into(), values.into()));
        // the brake axes, -16383 released to 16383 full, move the pedals' places
        let side = ["LEFT", "RIGHT"].iter().find(|side| event == format!("AXIS_{side}_BRAKE_SET"));
        if let Some((side, &value)) = side.zip(values.first()) {
            let at = (f64::from(value + 16383) / 32766.0 * 1000.0).round() / 1000.0;
            self.given.insert(format!("BRAKE {side} POSITION"), at);
        }
    }

    fn stick(&self) -> [Option<f64>; 3] {
        self.stick
    }

    fn fuel_pump(&mut self, pump: u32, on: bool) {
        self.told += 1;
        self.given.insert(format!("FUELSYSTEM PUMP SWITCH:{pump}"), f64::from(u8::from(on)));
    }

    fn fuel_valve(&mut self, valve: u32, open: bool) {
        self.told += 1;
        self.given.insert(format!("FUELSYSTEM VALVE SWITCH:{valve}"), f64::from(u8::from(open)));
    }

    fn connect(&mut self, line: u32, closed: bool) {
        self.told += 1;
        self.given.insert(format!("LINE CONNECTION ON:{line}"), f64::from(u8::from(closed)));
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn an_event_is_written_with_its_first_value_last() {
        assert_eq!(calculator_code("TOGGLE_PROP_SYNC", &[]), "1 (>K:TOGGLE_PROP_SYNC)");
        assert_eq!(calculator_code("STARTER1_SET", &[0]), "0 (>K:STARTER1_SET)");
        assert_eq!(calculator_code("AP_PITCH_REF_SET", &[-1234]), "-1234 (>K:AP_PITCH_REF_SET)");
        assert_eq!(calculator_code("FUELSYSTEM_PUMP_SET", &[3, 1]), "1 3 (>K:2:FUELSYSTEM_PUMP_SET)");
    }

    #[test]
    fn a_name_has_one_number() {
        let mut sim = Fake::default();
        let (first, second) = (sim.own("DO328_A"), sim.own("DO328_B"));
        assert_ne!(first, second);
        assert_eq!(sim.own("DO328_A"), first);
        sim.set_own(second, 3.0);
        assert_eq!((sim.own_value(first), sim.own_value(second)), (0.0, 3.0));
    }

    #[test]
    fn an_unknown_variable_is_told() {
        let mut sim = Fake::default();
        sim.given.insert("ENG N1 RPM:2".into(), 71.0);
        let known = sim.given("ENG N1 RPM", "percent", Some(2)).expect("it is known");
        assert_eq!(sim.given_value(known), 71.0);
        assert_eq!(sim.given("ENG N1 RPM", "percent", Some(1)), None);
    }
}
