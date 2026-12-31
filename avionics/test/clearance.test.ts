import assert from "node:assert/strict";
import { test } from "node:test";
import { clearance } from "../src/small/clearance.ts";
import { figures } from "../src/small/clearance_digits.ts";
import { fake } from "./fake.ts";

function start() {
  const shown = clearance(1), memory = shown.start(), day = shown.samples.day;
  shown.step(day, memory, 0);
  return (changed: object = {}) => shown.step({ ...day, ...changed }, memory, 0.1);
}

test("the knobs tune the frequency that the cursor points to", () => {
  const step = start();
  assert.deepEqual(step({ outer: 1 }).send, [["K:COM_RADIO_SET_HZ", "Hz", 122700000]]);
  assert.deepEqual(step({ outer: 1, inner: 99 }).send, [["K:COM_RADIO_SET_HZ", "Hz", 121675000]]);
  assert.equal(step({ outer: 1, inner: 99, swap: 1 }).cursor, 1);
  assert.deepEqual(step({ outer: 1, inner: 0 }).send, [["K:NAV1_RADIO_SET_HZ", "Hz", 113550000]]);
  assert.deepEqual(step({ outer: 1, inner: 0 }).send, []);
});

test("squelch, NAV audio and the emergency mode change with each push or click", () => {
  const step = start();
  assert.deepEqual(step({ sq: 1 }).send, [["L:DO328_COM1_SQUELCH", "number", 1]]);
  assert.deepEqual(step({ sq: 1, squelch: 1 }).send, []);
  assert.deepEqual(step({ squelch: 1 }).send, []);
  assert.deepEqual(step({ sq: 1, squelch: 1 }).send, [["L:DO328_COM1_SQUELCH", "number", 0]]);
  assert.deepEqual(step({ navKey: 1 }).send, [["L:DO328_CLEARANCE_NAV_AUDIO", "number", 1]]);
  assert.deepEqual(step({ modes: 1 }).send, [["L:DO328_CLEARANCE_EMRG", "number", 1]]);
  assert.deepEqual(step({ modes: 0, emergency: 1 }).send, [["L:DO328_CLEARANCE_EMRG", "number", 0]]);
});

test("two decimals, the third one cut off, and dashes for no frequency", () => {
  const step = start();
  assert.equal(step({ com: 121.775 }).com, "121.77");
  assert.equal(step({ com: 128.1 }).com, "128.10");
  assert.equal(step({ nav: 0 }).nav, "---.--");
});

test("a radio that has failed or has no power has dashes and is not tuned", () => {
  const step = start();
  assert.deepEqual([step({ comFail1: 1 }).com, step({ comFail1: 1 }).nav, step({ navFed1: 0 }).nav],
    ["---.--", "113.50", "---.--"]);
  assert.deepEqual(step({ comFail1: 1, outer: 1 }).send, []);
});

test("an eight has seven bars and a point one spot", () => {
  const { pen, calls } = fake(), how = { wide: 30, high: 60, pitch: 60, thick: 6 };
  figures(pen, "8.1 -", 0, 0, how);
  assert.equal(calls.filter(call => call.name === "fill").length, 7 + 1 + 2 + 1);
});
