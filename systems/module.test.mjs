// Loads the built module as the simulator does, with made-up simulator functions, and runs it. Node's test runner.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { test } from "node:test";
import LIST from "../tablet/src/pages/electrics/breakers.json" with { type: "json" };
import { electrics } from "../tablet/src/pages/electrics/index.ts";
import { asked } from "../tablet/test/asked.ts";

const PLACE = "../project/PackageSources/SimObjects/Airplanes/Do328-110/common/wasm/do328.wasm";
const FILE = new WebAssembly.Module(readFileSync(new URL(PLACE, import.meta.url)));

/** The module with a simulator that has the variables in `given`, each called as in NAME:index. */
function load(given = {}) {
  const own = {}, names = [], units = [], calls = {}, events = [];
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
    fsEventsTriggerKeyEvent(event, extra) {
      const first = bytes().getUint32(extra + 4, true);
      events.push([event, ...Array.from({ length: bytes().getUint32(extra, true) },
        (_, n) => bytes().getUint32(first + 28 * n + 4, true))]);
    },
  };
  // the C library's calls: none has anything to do here
  const system = new Proxy({}, { get: (_, name) => () => { calls[name] = true; return 0; } });
  const module = new WebAssembly.Instance(FILE, { env, wasi_snapshot_preview1: new Proxy({}, {
    get: (_, name) => name === "proc_exit" ? () => { throw new Error("the module stopped"); } : system[name] }) });
  module.exports.__wasm_call_ctors();
  const { Do328_system_init: init, Do328_system_update: update, Do328_system_kill: kill } = module.exports;
  return { own, given, calls, events, init, update, kill };
}

test("it starts, counts its steps and ends", () => {
  const { own, init, update, kill } = load();
  assert.equal(init(7n, 0), 1);
  for (let picture = 0; picture < 60; picture++) assert.equal(update(7n, 1 / 60), 1);
  assert.equal(own.DO328_SYSTEMS_STEPS, 20);
  assert.equal(kill(7n), 1);
  assert.equal(update(7n, 1 / 60), 0);
});

test("two aircraft do not share a count", () => {
  const { own, init, update } = load();
  init(1n, 0), init(2n, 0);
  for (let picture = 0; picture < 20; picture++) update(1n, 0.05);
  update(2n, 0.05);
  assert.equal(own.DO328_SYSTEMS_STEPS, 1);
});

test("the electrics run in it: a battery switched on brings the essential bus to life", () => {
  const { own, given, init, update } = load({ "ELECTRICAL MASTER BATTERY:1": 0, "ELECTRICAL MASTER BATTERY:2": 0,
    "SIM ON GROUND": 1, "AMBIENT TEMPERATURE": 15 });
  init(1n, 0), own.DO328_ELEC_TRU = 1;
  const run = () => { for (let i = 0; i < 40; i++) update(1n, 0.05); };
  run();
  assert.ok(own.DO328_DC_ESS_VOLTS < 1 && own.DO328_DC_HOT_1_VOLTS > 24);
  given["ELECTRICAL MASTER BATTERY:1"] = 1, run();
  assert.ok(own.DO328_DC_ESS_VOLTS > 23 && own.DO328_ELEC_BAT_1_OFF === 0 && own.DO328_ELEC_BAT_2_OFF === 1);
});

test("it opens the line of a light whose bus is dead, and closes it again", () => {
  const { given, events, init, update } = load({ "ELECTRICAL MASTER BATTERY:1": 0, "SIM ON GROUND": 1,
    "AMBIENT TEMPERATURE": 15, "LINE CONNECTION ON:9": 1 });
  const set = 0x10000 + 2082;                                                      // ELECTRICAL_LINE_CONNECTION_SET
  const lines = () => events.filter(([event, line]) => event === set && line === 9);
  init(1n, 0);
  const run = () => { for (let i = 0; i < 40; i++) update(1n, 0.05); };
  update(1n, 0.05);
  assert.deepEqual(lines(), [[set, 9, 0]]);
  given["LINE CONNECTION ON:9"] = 0, run();
  assert.equal(lines().length, 1);
  given["ELECTRICAL MASTER BATTERY:1"] = 1, run();
  assert.deepEqual(lines()[1], [set, 9, 1]);
});

test("the engines' control runs in it: it takes the speed over when the electronic one is off, and gives it back", () => {
  const start = { "GENERAL ENG COMBUSTION": 1, "TURB ENG N1": 95, "PROP MAX RPM PERCENT": 81, "TURB ENG ITT": 650,
    "GENERAL ENG THROTTLE LEVER POSITION": 80, "TURB ENG CONDITION LEVER POSITION": 2, "PROP BETA": 35,
    "TURB ENG COMMANDED N1 OVERRIDE ACTIVE": 0, "FUELSYSTEM TANK QUANTITY": 28 };
  const { own, given, init, update } = load({ "AMBIENT TEMPERATURE": 15, "PLANE ALTITUDE": 9000, "SIM ON GROUND": 0,
    ...Object.fromEntries([1, 2].flatMap(n => Object.entries(start).map(([name, value]) => [`${name}:${n}`, value]))),
    ...Object.fromEntries([3, 4, 5, 6].map(n => ["FUELSYSTEM TANK QUANTITY:" + n, 28])) });
  init(1n, 0), own.DO328_CONDITION_L = own.DO328_CONDITION_R = 100;
  const run = () => { for (let i = 0; i < 40; i++) update(1n, 0.05); };
  run();
  assert.equal(given["TURB ENG COMMANDED N1 OVERRIDE ACTIVE:1"], 0);
  own.DO328_ECU_LH = 1, run();
  assert.equal(given["TURB ENG COMMANDED N1 OVERRIDE ACTIVE:1"], 1);
  assert.ok(given["TURB ENG COMMANDED N1:1"] > 85 && given["TURB ENG COMMANDED N1:1"] < 95);
  assert.equal(given["TURB ENG COMMANDED N1 OVERRIDE ACTIVE:2"], 0);
  own.DO328_ECU_LH = 0, run();
  assert.equal(given["TURB ENG COMMANDED N1 OVERRIDE ACTIVE:1"], 0);
});

test("it holds the gear up while there is no pressure, and lets it be while there is", () => {
  const { own, given, init, update } = load({ "SIM ON GROUND": 0, "AMBIENT TEMPERATURE": 15, "GEAR HANDLE POSITION": 0,
    "GEAR LEFT POSITION": 0, "TURB ENG N1:1": 95, "TURB ENG N1:2": 95, "PROP MAX RPM PERCENT:1": 83,
    "PROP MAX RPM PERCENT:2": 83, "ELECTRICAL GENERATOR SWITCH:1": 1, "ELECTRICAL GENERATOR SWITCH:2": 1,
    "ELECTRICAL MASTER BATTERY:1": 1 });
  init(1n, 0), own.DO328_ELEC_TRU = 1, own.DO328_HYD_VALVE = 1, own.DO328_HYD_MAIN = 1;
  const run = seconds => { for (let i = 0; i < seconds * 20; i++) {
    given["GEAR LEFT POSITION"] += Math.max(-1 / 120, Math.min(1 / 120, given["GEAR HANDLE POSITION"] - given["GEAR LEFT POSITION"]));
    update(1n, 0.05);
  } };
  run(5), given["GEAR HANDLE POSITION"] = 1, run(10);
  assert.ok(given["GEAR LEFT POSITION"] < 0.01 && own.DO328_HYD_PSI < 100);
  own.DO328_HYD_MAIN = 0, run(20);
  assert.ok(given["GEAR LEFT POSITION"] > 0.99 && own.DO328_HYD_PSI > 2800);
});

test("it switches the simulator's fuel pumps and valves, and fills its tanks", () => {
  const given = { "ELECTRICAL MASTER BATTERY:1": 1, "ELECTRICAL MASTER BATTERY:2": 1, "SIM ON GROUND": 1,
    "FUEL WEIGHT PER GALLON": 6.7 };
  for (let n = 1; n <= 6; n++) given["FUELSYSTEM TANK QUANTITY:" + n] = 20;
  const { own, events, init, update } = load(given);
  const pump = 0x10000 + 1656, valve = 0x10000 + 1660;                 // FUELSYSTEM_PUMP_SET, FUELSYSTEM_VALVE_SET
  const run = seconds => { for (let i = 0; i < seconds * 20; i++) update(1n, 0.05); };
  init(1n, 0), Object.assign(own, { DO328_FUEL_XFEED: 1, DO328_REFUEL_QTY: 1, DO328_CONDITION_L: 76.7 });
  run(3);
  const told = event => new Set(events.filter(one => one[0] === event).map(one => one.slice(1).join()));
  assert.deepEqual([...told(pump)].sort(), ["3,1", "4,1"]);
  assert.deepEqual([...told(valve)], ["3,1"]);
  assert.equal(given["FUELSYSTEM TANK QUANTITY:5"], 20);
  own.DO328_REFUEL_QTY = 2, run(20), own.DO328_REFUEL_QTY = 1;
  Object.assign(own, { DO328_REFUEL_MASTER: 1, DO328_REFUEL_TRUCK: 1, DO328_REFUEL_VALVE_LH: 1 });
  run(10);
  assert.ok(given["FUELSYSTEM TANK QUANTITY:5"] > 25 && given["FUELSYSTEM TANK QUANTITY:6"] === 20);
});

test("the air runs in it: the cabin has its pressure high up, and a dead pitot heater opens its line", () => {
  const { own, events, init, update } = load({ "TURB ENG N1:1": 95, "TURB ENG N1:2": 95, "SIM ON GROUND": 0,
    "AMBIENT PRESSURE": 376, "TOTAL AIR TEMPERATURE": -20, "AIRSPEED INDICATED": 200, "BLEED AIR ENGINE:1": 1,
    "BLEED AIR ENGINE:2": 1, "PITOT HEAT SWITCH:1": 1, "LINE CONNECTION ON:26": 1 });
  init(1n, 0);
  for (let i = 0; i < 100; i++) update(1n, 0.05);
  assert.ok(own.DO328_CABIN_PSI > 6, String(own.DO328_CABIN_PSI));
  assert.equal(own.DO328_ICE_PITOT_LH_FAIL, 1);
  assert.ok(events.some(one => one[1] === 26 && one[2] === 0));
});

// The tablet's made-up flights are what the module gives. TABLET_SCENES=1 in the environment writes them anew.
test("it has every variable that the tablet asks for", () => {
  const flight = (given, own = {}) => {
    const one = load({ "SIM ON GROUND": 1, "AMBIENT TEMPERATURE": 15, ...given });
    one.init(1n, 0), Object.assign(one.own, { DO328_ELEC_TRU: 1 }, own);
    for (let i = 0; i < 1200; i++) one.update(1n, 0.05);
    return one.own;
  };
  const batteries = { "ELECTRICAL MASTER BATTERY:1": 1, "ELECTRICAL MASTER BATTERY:2": 1 };
  const running = { ...batteries };
  for (const n of [1, 2]) {
    Object.assign(running, { [`ELECTRICAL GENERATOR SWITCH:${n}`]: 1, [`TURB ENG N1:${n}`]: 80,
      [`PROP MAX RPM PERCENT:${n}`]: 83 });
  }
  const ground = { "EXTERNAL POWER AVAILABLE:1": 1, "EXTERNAL POWER ON:1": 1, "EXTERNAL POWER AVAILABLE:2": 1 };
  const off = { DO328_ELEC_INV_1: 1, DO328_ELEC_INV_2: 1, DO328_ELEC_ALT_LH: 1, DO328_ELEC_ALT_RH: 1 };
  const trouble = { DO328_FAIL_GEN_LH: 1, DO328_FAIL_BAT_HOT_1: 1, DO328_FAIL_SHORT_BUS_2: 1, DO328_FAIL_INV_2: 1,
    DO328_BREAKER_A05: 1, DO328_BREAKER_B01: 1, DO328_BREAKER_D02: 1 };
  const scenes = { cold: flight({}, off), batteries: flight(batteries, off),
    ground: flight({ ...batteries, ...ground }, off), generators: flight(running),
    trouble: flight(running, trouble) };
  const names = [...asked(electrics), ...LIST.breakers.map(one => one[4])];
  assert.deepEqual(names.filter(name => !(`DO328_${name}` in scenes.cold)), []);
  const round = value => Math.round(value * 100) / 100;
  const pick = own => Object.fromEntries([...new Set(names)].map(name => [name, round(own["DO328_" + name])])
    .filter(([, value]) => value));
  const file = new URL("../tablet/test/scenes.json", import.meta.url);
  const text = Object.entries(scenes).map(([name, own]) => `${JSON.stringify(name)}: ${JSON.stringify(pick(own))}`);
  if (process.env.TABLET_SCENES) writeFileSync(file, `{\n${text.join(",\n")},\n"none": {}\n}\n`);
});
