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
    /// Sends one of the simulator's key events, by its number in the SDK's list less 0x10000, with its values.
    fn event(&mut self, event: u16, values: &[u32]);
    /// Switches a pump of the simulator's fuel system, by its number in `flight_model.cfg`.
    fn fuel_pump(&mut self, pump: u32, on: bool);
    /// Opens or closes a valve of it.
    fn fuel_valve(&mut self, valve: u32, open: bool);
}

/// The simulator itself.
#[derive(Debug, Default)]
pub struct Sim;

#[cfg(target_arch = "wasm32")]
mod real {
    use super::{Given, Own, Sim, Vars};
    use std::ffi::{CString, c_char};

    /// One extra value of a call. The SDK packs its types to 4 bytes: the kind, then 24 bytes that hold the value.
    #[repr(C, align(4))]
    struct Param {
        kind: u8,
        value: [u32; 6],
    }

    #[repr(C)]
    struct Params {
        size: u32,
        array: *const Param,
    }

    const WHOLE_NUMBER: u8 = 0;
    const USER_AIRCRAFT: u32 = 0;
    const NONE: i32 = -1;
    /// `KEY_ELECTRICAL_LINE_CONNECTION_SET` of the SDK: the line, then whether it is closed.
    const LINE_CONNECTION_SET: i32 = 0x10000 + 2082;
    /// `KEY_PARKING_BRAKE_SET`: 1 sets it.
    const PARKING_BRAKE_SET: i32 = 0x10000 + 1735;
    /// `KEY_FUELSYSTEM_PUMP_SET`: the pump, then 1 for on.
    const PUMP_SET: i32 = 0x10000 + 1656;
    /// `KEY_FUELSYSTEM_VALVE_SET`: the valve, then 1 for open.
    const VALVE_SET: i32 = 0x10000 + 1660;

    #[link(wasm_import_module = "env")]
    unsafe extern "C" {
        fn fsVarsGetUnitId(name: *const c_char) -> i32;
        fn fsVarsRegisterLVar(name: *const c_char) -> i32;
        fn fsVarsLVarGet(var: i32, unit: i32, result: *mut f64) -> u32;
        fn fsVarsLVarSet(var: i32, unit: i32, value: f64) -> u32;
        fn fsVarsGetAVarId(name: *const c_char) -> i32;
        fn fsVarsAVarGet(var: i32, unit: i32, params: Params, result: *mut f64, target: u32) -> u32;
        fn fsVarsAVarSet(var: i32, unit: i32, params: Params, value: f64, target: u32) -> u32;
        fn fsEventsTriggerKeyEvent(event: i32, params: Params);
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
            trigger(LINE_CONNECTION_SET, &[line, u32::from(closed)]);
        }

        fn park(&mut self, set: bool) {
            trigger(PARKING_BRAKE_SET, &[u32::from(set)]);
        }

        fn event(&mut self, event: u16, values: &[u32]) {
            trigger(0x10000 + i32::from(event), values);
        }

        fn fuel_pump(&mut self, pump: u32, on: bool) {
            trigger(PUMP_SET, &[pump, u32::from(on)]);
        }

        fn fuel_valve(&mut self, valve: u32, open: bool) {
            trigger(VALVE_SET, &[valve, u32::from(open)]);
        }
    }

    fn trigger(event: i32, values: &[u32]) {
        let values: Vec<Param> =
            values.iter().map(|&value| Param { kind: WHOLE_NUMBER, value: [value, 0, 0, 0, 0, 0] }).collect();
        let params = Params { size: values.len() as u32, array: values.as_ptr() };
        // SAFETY: `values` lives until the call is over.
        unsafe { fsEventsTriggerKeyEvent(event, params) };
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

    fn event(&mut self, _: u16, _: &[u32]) {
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
    pub events: Vec<(u16, Vec<u32>)>,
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
        self.given.insert(self.name(given.name).clone(), value);
    }

    fn park(&mut self, set: bool) {
        self.given.insert("BRAKE PARKING POSITION".into(), f64::from(u8::from(set)));
    }

    fn event(&mut self, event: u16, values: &[u32]) {
        self.events.push((event, values.into()));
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
