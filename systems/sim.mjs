// Loads the built module as the simulator does, with made-up simulator functions.
import { readFileSync } from "node:fs";

const PLACE = "../project/PackageSources/SimObjects/Airplanes/Do328-110/common/wasm/do328.wasm";
const FILE = new WebAssembly.Module(readFileSync(new URL(PLACE, import.meta.url)));

/** The module with a simulator that has the variables in `given`, each called as in NAME:index. */
export function load(given = {}) {
  const own = {}, names = [], units = [], calls = {}, events = [], hearers = new Set();
  const number = (list, name) => (list.includes(name) || list.push(name), list.indexOf(name));
  const bytes = () => new DataView(module.exports.memory.buffer);
  const text = at => {
    const from = new Uint8Array(module.exports.memory.buffer, at);
    return new TextDecoder().decode(from.slice(0, from.indexOf(0)));
  };
  const answer = (at, value) => value === undefined ? 1 : (bytes().setFloat64(at, value, true), 0);
  const index = extra =>
    bytes().getUint32(extra, true) ? ":" + bytes().getUint32(bytes().getUint32(extra + 4, true) + 4, true) : "";
  const env = {
    fsVarsGetUnitId: at => number(units, text(at)),
    fsVarsRegisterLVar(at) { const name = text(at); own[name] ??= 0; return number(names, name); },
    fsVarsLVarGet: (name, _unit, at) => answer(at, own[names[name]]),
    fsVarsLVarSet(name, _unit, value) { own[names[name]] = value; return 0; },
    fsVarsGetAVarId: at => number(names, text(at)) + 1,
    fsVarsAVarGet: (name, _unit, extra, at) => answer(at, given[names[name - 1] + index(extra)]),
    fsVarsAVarSet(name, _unit, extra, value) { given[names[name - 1] + index(extra)] = value; return 0; },
    // "1 3 (>K:2:NAME)": the event's first value stands last
    execute_calculator_code(at) {
      const [, stack, event] = text(at).match(/^([-\d ]+) \(>K:(?:\d:)?(\w+)\)$/);
      events.push([event, ...stack.split(" ").map(Number).reverse()]);
      return 1;
    },
    fsEventsRegisterKeyEventHandler: hearer => { hearers.add(hearer); },
    fsEventsUnregisterKeyEventHandler: hearer => { hearers.delete(hearer); },
  };
  // the C library's calls: none has anything to do here
  const system = new Proxy({}, { get: (_, name) => () => { calls[name] = true; return 0; } });
  const module = new WebAssembly.Instance(FILE, { env, wasi_snapshot_preview1: new Proxy({}, {
    get: (_, name) => name === "proc_exit" ? () => { throw new Error("the module stopped"); } : system[name] }) });
  module.exports.__wasm_call_ctors();
  // a key event with one value, laid out as in the SDK's MSFS_Vars.h, in memory that is the module's but unused by it
  const room = module.exports.memory.grow(1) * 65536;
  const press = (event, value) => {
    bytes().setUint32(room, 1, true), bytes().setUint32(room + 4, room + 8, true);
    bytes().setUint8(room + 8, 0), bytes().setInt32(room + 12, value, true);
    for (const hearer of hearers) module.exports.__indirect_function_table.get(hearer)(event, room, 0);
  };
  const { Do328_system_init: init, Do328_system_update: update, Do328_system_kill: kill } = module.exports;
  return { own, given, calls, events, hearers, press, init, update, kill };
}
