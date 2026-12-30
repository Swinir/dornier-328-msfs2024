import assert from "node:assert/strict";
import { test } from "node:test";
import { rmu } from "../src/small/rmu.ts";
import { enginesOf } from "../src/small/rmu_engine.ts";
import { SAMPLES } from "../src/small/rmu_sources.ts";
import { shows } from "./fake.ts";

/** A unit that is on, with hands for its keys: `press` pushes and lets go, `turn` clicks a knob. */
function start(side = 1, changed: object = {}) {
  const shown = rmu(side), memory = shown.start();
  let now: any = { ...shown.samples.flight, ...changed };
  shown.step(now, memory, 0);
  const step = (more: object = {}, seconds = 0.1): any => shown.step({ ...now, ...more }, memory, seconds);
  return {
    step, memory,
    set: (more: object) => { now = { ...now, ...more }; },
    press(key: string, more: object = {}) {
      const send = step({ ...more, [key]: 1 }).send;
      step(more);
      return send;
    },
    turn(knob: "TUNE_OUTER" | "TUNE", clicks: number) {
      now = { ...now, [knob]: (now[knob] + clicks + 100) % 100 };
      return step().send;
    },
  };
}

test("the knobs tune the preset frequency in the box, the transfer key swaps", () => {
  const unit = start();
  assert.deepEqual(unit.turn("TUNE", 1), [["K:COM_STBY_RADIO_SET_HZ", "Hz", 126375000]]);
  assert.deepEqual(unit.step().send, []);
  assert.deepEqual(unit.press("L1"), [["K:COM1_RADIO_SWAP", "number", 1]]);
  assert.deepEqual(unit.press("R2"), []);
  assert.equal(unit.step().cursor, "nav");
  assert.deepEqual(unit.turn("TUNE_OUTER", -1), [["K:NAV1_STBY_SET_HZ", "Hz", 108600000]]);
  assert.deepEqual(unit.press("R1"), [["K:NAV1_RADIO_SWAP", "number", 1]]);
});

test("unit 2 has the second radios, and the 1/2 key gives the ones of the other side", () => {
  const unit = start(2);
  assert.deepEqual(unit.turn("TUNE", 1), [["K:COM2_STBY_RADIO_SET_HZ", "Hz", 135750000]]);
  unit.press("1_2");
  assert.equal(unit.step().com.title, "COM 1");
  assert.equal(unit.step().com.cross, true);
  assert.equal(unit.step().nav.title, "NAV 2");
  assert.deepEqual(unit.turn("TUNE", 1), [["K:COM_STBY_RADIO_SET_HZ", "Hz", 126375000]]);
});

test("a radio that does not answer shows dashes and takes no orders", () => {
  const unit = start(2, { comThere2: 0 });
  assert.equal(unit.step().com.active, "---.--");
  assert.deepEqual(unit.turn("TUNE", 1), []);
  assert.deepEqual(unit.press("L1"), []);
});

test("the clearance head in emergency locks COM 1 and NAV 1, not the ADF", () => {
  const unit = start(1, { emergency: 1 });
  assert.deepEqual(unit.turn("TUNE", 1), []);
  assert.deepEqual(unit.press("R1"), []);
  unit.press("R3");
  assert.deepEqual(unit.turn("TUNE", 1), [["K:ADF_COMPLETE_SET", "Frequency ADF BCD32", 0x02785000]]);
});

test("8.33 kHz: three decimals and its own channels", () => {
  const unit = start(1, { spacing1: 1, comNext1: 121.785 });
  assert.equal(unit.step().com.preset, "121.785");
  assert.deepEqual(unit.turn("TUNE", 1), [["K:COM_STBY_RADIO_SET_HZ", "Hz", 121790000]]);
});

test("the transponder: code, standby and back to the last mode, traffic modes", () => {
  const unit = start();
  unit.press("L3");
  assert.deepEqual(unit.turn("TUNE_OUTER", 1), [["K:XPNDR_SET", "Frequency BCD16", 0x1300]]);
  unit.press("L4");
  assert.equal(unit.step().atc.mode, "1 TA/RA");
  assert.deepEqual(unit.turn("TUNE", -1), [["TRANSPONDER STATE:1", "enum", 4], ["L:DO328_TCAS_MODE", "number", 1]]);
  assert.deepEqual(unit.turn("TUNE", 1), [["TRANSPONDER STATE:1", "enum", 4], ["L:DO328_TCAS_MODE", "number", 2]]);
  assert.deepEqual(unit.press("L4"), [["TRANSPONDER STATE:1", "enum", 1], ["L:DO328_TCAS_MODE", "number", 0]]);
  unit.set({ state: 1, tcas: 0 });
  assert.equal(unit.step().atc.mode, "STANDBY");
  assert.deepEqual(unit.turn("TUNE", 1), []);
  assert.deepEqual(unit.press("L4"), [["TRANSPONDER STATE:1", "enum", 4], ["L:DO328_TCAS_MODE", "number", 2]]);
});

test("STO keeps a preset, and the line under it brings it back", () => {
  const unit = start();
  assert.equal(unit.step().com.name, "TEMP 1");
  unit.press("STO");
  assert.equal(unit.step().com.name, "MEMORY 1");
  unit.set({ comNext1: 119.1 });
  assert.equal(unit.step().com.name, "TEMP 2");
  unit.press("L2");
  assert.equal(unit.step().cursor, "comName");
  assert.deepEqual(unit.turn("TUNE", 1), [["K:COM_STBY_RADIO_SET_HZ", "Hz", 126350000]]);
});

test("STO held keeps the code, its line key held brings it back", () => {
  const unit = start();
  unit.press("L3");
  unit.step({ STO: 1 }, 1);
  unit.step({ STO: 1 }, 1.1);
  unit.step();
  unit.set({ code: 7000 });
  unit.step({ L3: 1 }, 1);
  assert.deepEqual(unit.step({ L3: 1 }, 1.1).send, [["K:XPNDR_SET", "Frequency BCD16", 0x1200]]);
  assert.deepEqual(unit.step({ L3: 1 }, 1.1).send, []);
});

test("the memory page: insert, box, use, delete", () => {
  const unit = start();
  unit.press("PGE");
  unit.press("L2");
  unit.press("R5");
  const value = (key: string) => unit.step().items.find((one: any) => one.key === key).value;
  assert.equal(value("L2"), "126.35");
  unit.set({ comNext1: 118.5 });
  unit.press("R5");
  assert.deepEqual([value("L2"), value("L3")], ["118.50", "126.35"]);
  unit.press("L3");
  assert.deepEqual(unit.press("L1"), [["K:COM_RADIO_SET_HZ", "Hz", 126350000]]);
  unit.press("R6");
  assert.equal(value("L3"), "");
  assert.deepEqual(unit.press("R1"), [["K:COM_1_SPACING_MODE_SWITCH", "number", 1]]);
  unit.press("L6");
  assert.equal(unit.step().page, "radios");
});

test("altitudes of other aeroplanes go back to relative after 25 seconds", () => {
  const unit = start();
  unit.press("L5");
  assert.deepEqual(unit.press("L5"), [["L:DO328_TCAS_ABSOLUTE", "number", 1]]);
  unit.set({ absolute: 1 });
  assert.deepEqual(unit.step({}, 1).send, []);
  let sent: unknown[] = [];
  for (let i = 0; i < 25; i++) sent = [...sent, ...unit.step({}, 1).send];
  assert.deepEqual(sent, [["L:DO328_TCAS_ABSOLUTE", "number", 0]]);
});

test("the course of the navigation page: tens outside, and the box comes back to it", () => {
  const unit = start();
  unit.press("PGE");
  unit.press("R2");
  assert.deepEqual(unit.turn("TUNE_OUTER", -1), [["K:VOR1_SET", "number", 355]]);
  unit.press("L1");
  assert.deepEqual(unit.turn("TUNE", 1), [["K:NAV1_RADIO_SET_HZ", "Hz", 110450000]]);
  assert.equal(unit.step({}, 19).cursor, "nav");
  assert.equal(unit.step({}, 2).cursor, "course");
});

test("the second engine page goes back after 20 seconds, and the page key leaves", () => {
  const unit = start();
  unit.press("PGE");
  unit.press("R4");
  assert.equal(unit.step().sheet, 2);
  assert.equal(unit.step({}, 21).sheet, 1);
  unit.press("PGE");
  assert.equal(unit.step().page, "radios");
});

test("the test key: the box says TEST, then PASS, and all is normal when it is let go", () => {
  const unit = start();
  assert.deepEqual(unit.step({ TST: 1 }).test, { box: "com", done: false });
  assert.deepEqual(unit.step({ TST: 1 }, 2).test, { box: "com", done: true });
  assert.equal(unit.step().test, undefined);
  assert.ok(shows(rmu(1), "flight", { TST: 1 }).includes("PASS"));
});

test("DIM gives the knobs to the brightness until another key is pushed", () => {
  const unit = start();
  unit.press("DIM");
  assert.deepEqual(unit.turn("TUNE_OUTER", -4), []);
  assert.ok(Math.abs(unit.step().light - 0.83) < 1e-9);
  unit.press("L2");
  assert.equal(unit.turn("TUNE", 1).length, 0);              // the box is round the memory line, and none is stored
});

test("limits and cautions of the engine pages", () => {
  const one = shows(rmu(1), "engine", { itt1: 810, batteryFail2: 1 });
  assert.ok(one.includes("99.8") && one.includes("MSG") && one.includes("810"));
  assert.ok(shows(rmu(1), "engine2").includes("BATT 1 FAIL"));
});

test("a failed fuel gauge shows on the engine page", () => {
  const fuel = (changed: object) => enginesOf({ ...SAMPLES.engine, ...changed }, 1).rows.find(one => one.name === "FQ");
  assert.deepEqual([fuel({})?.left, fuel({})?.leftColour], ["1450", "white"]);
  assert.deepEqual([fuel({ fuelShown1: 1 })?.left, fuel({ fuelShown1: 1 })?.leftColour], ["1450C", "amber"]);
  assert.equal(fuel({ fuelShown2: 2 })?.right, "----");
});
