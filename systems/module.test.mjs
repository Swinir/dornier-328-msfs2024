// Runs the built module in a made-up simulator, sim.mjs. Node's test runner.
import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./sim.mjs";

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
  const set = "ELECTRICAL_LINE_CONNECTION_SET";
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

test("a jammed control opens its disconnect unit when the stick's key event says a hard push", () => {
  const { own, given, hearers, press, init, update, kill } = load({ "SIM ON GROUND": 0, "AMBIENT TEMPERATURE": 15,
    "AILERON POSITION": 0, "ELEVATOR POSITION": 0, "RUDDER POSITION": 0, "ELECTRICAL MASTER BATTERY:1": 1 });
  init(1n, 0);
  assert.equal(hearers.size, 1);
  const run = seconds => { for (let i = 0; i < seconds * 20; i++) update(1n, 0.05); };
  run(1), own.DO328_FAIL_JAM_AILERON = 1, run(3);
  assert.equal(own.DO328_AIL_DISCONNECT, 0);
  press(0x10000 + 159, -16383), run(2);
  assert.equal(own.DO328_AIL_DISCONNECT, 1);
  assert.ok(given["AILERON POSITION"] > 0.3, String(given["AILERON POSITION"]));
  kill(1n);
  assert.equal(hearers.size, 0);
});

test("it switches the simulator's fuel pumps and valves, and fills its tanks", () => {
  const given = { "ELECTRICAL MASTER BATTERY:1": 1, "ELECTRICAL MASTER BATTERY:2": 1, "SIM ON GROUND": 1,
    "FUEL WEIGHT PER GALLON": 6.7 };
  for (let n = 1; n <= 6; n++) given["FUELSYSTEM TANK QUANTITY:" + n] = 20;
  const { own, events, init, update } = load(given);
  const pump = "FUELSYSTEM_PUMP_SET", valve = "FUELSYSTEM_VALVE_SET";
  const run = seconds => { for (let i = 0; i < seconds * 20; i++) update(1n, 0.05); };
  init(1n, 0), run(0.05);
  // the crew leaves the parked position: the left pump back to AUTO
  Object.assign(own, { DO328_FUEL_ELPMP_AUTO_LH: 0, DO328_FUEL_XFEED: 1, DO328_REFUEL_QTY: 1, DO328_CONDITION_L: 76.7 });
  run(3);
  const told = event => new Set(events.filter(one => one[0] === event).map(one => one.slice(1).join()));
  assert.deepEqual([...told(pump)].sort(), ["3,1", "4,1"]);
  assert.deepEqual([...told(valve)].sort(), ["3,1", "5,1"], "the crossfeed, and the left engine's own");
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

test("the crew warnings run in it: a fire has word, flash and bell until a MASTER button is pressed", () => {
  const { own, given, init, update } = load({ "ELECTRICAL MASTER BATTERY:1": 1, "ELECTRICAL MASTER BATTERY:2": 1,
    "SIM ON GROUND": 1, "AMBIENT TEMPERATURE": 15, "AMBIENT PRESSURE": 1013, "ENG ON FIRE:1": 0,
    "GEAR CENTER POSITION": 1, "GEAR LEFT POSITION": 1, "GEAR RIGHT POSITION": 1, "GEAR HANDLE POSITION": 1 });
  const run = () => { for (let i = 0; i < 100; i++) update(1n, 0.05); };
  init(1n, 0), run(), own.DO328_MASTER_PRESSED = 1, run();
  const seen = () => [own.DO328_WARN_LH_FIRE_LH_ENG_FIRE, own.DO328_MASTER_WARNING, own.DO328_SOUND_FIRE_BELL];
  assert.deepEqual(seen(), [0, 0, 0]);
  given["ENG ON FIRE:1"] = 1, run();
  assert.deepEqual(seen(), [1, 1, 1]);
  own.DO328_MASTER_PRESSED = 1, run();
  assert.deepEqual([...seen(), own.DO328_MASTER_PRESSED], [1, 0, 0, 0]);
});

test("our autopilot: a nose-down pitch arrives with its sign, the bank goes out in every picture, a breaker ends it", () => {
  const { own, given, events, init, update } = load({ "ELECTRICAL MASTER BATTERY:1": 1, "ELECTRICAL MASTER BATTERY:2": 1,
    "SIM ON GROUND": 0, "AMBIENT TEMPERATURE": 15, "AIRSPEED INDICATED": 200, "AIRSPEED TRUE": 230,
    "INDICATED ALTITUDE:1": 9000, "PLANE PITCH DEGREES": 5, "PLANE BANK DEGREES": 0, "AUTOPILOT HEADING LOCK DIR": 90,
    "PLANE HEADING DEGREES MAGNETIC": 0, "AUTOPILOT MASTER": 0, "AUTOPILOT YAW DAMPER": 0,
    "AUTOPILOT BANK HOLD REF": 0 });
  // the simulator obeys, but writes over the bank in each picture
  const run = (pictures, seconds = 0.05) => {
    for (let i = 0; i < pictures; i++) {
      given["AUTOPILOT BANK HOLD REF"] = 99;
      update(1n, seconds);
      assert.notEqual(own.DO328_FGC_AP === 1 && given["AUTOPILOT BANK HOLD REF"], 99);
      for (const [name, value] of events) {
        if (name === "AUTOPILOT_ON") given["AUTOPILOT MASTER"] = 1;
        if (name === "AUTOPILOT_OFF") given["AUTOPILOT MASTER"] = 0;
        if (name === "YAW_DAMPER_SET") given["AUTOPILOT YAW DAMPER"] = value;
      }
    }
  };
  init(1n, 0), own.DO328_ELEC_TRU = 1, own.DO328_AP_OURS = 1, own.DO328_AP_BY_EVENT = 1, run(60);
  assert.equal(own.DO328_FGC_RUNS, 1);
  own.DO328_AP_ENGAGE_PRESSED = 1, own.DO328_AP_HDG_PRESSED = 1, run(200), run(200, 0.01);
  assert.deepEqual([own.DO328_FGC_AP, own.DO328_FGC_YD, given["AUTOPILOT MASTER"]], [1, 1, 1]);
  assert.equal(Math.round(given["AUTOPILOT BANK HOLD REF"]), -27);
  // 5 of 20 degrees, nose down, which the simulator counts as positive
  assert.deepEqual(events.filter(([name]) => name === "AP_PITCH_REF_SET").map(([, value]) => value), [4096]);
  own.DO328_PITCH_WHEEL = 20, run(200);
  assert.equal(events.filter(([name]) => name === "AP_PITCH_REF_SET").at(-1)[1], -4096);
  own.DO328_BREAKER_C05 = 1, run(40);
  assert.deepEqual([own.DO328_FGC_AP, own.DO328_FGC_AP_WARNING, given["AUTOPILOT MASTER"]], [0, 2, 0]);
  assert.equal(events.filter(([name]) => name === "AUTOPILOT_ON").length, 1);
});
