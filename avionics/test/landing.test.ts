import assert from "node:assert/strict";
import { test } from "node:test";
import { landing } from "../src/small/landing.ts";

const HOLD = { set: 1, manual: 0, given: 0, elevation: 0 }, MORE = { ...HOLD, set: 2 }, LESS = { ...HOLD, set: 0 };
function start() {
  const shown = landing(1), memory = shown.start();
  shown.step(HOLD, memory, 0.1);
  return (now: typeof HOLD, seconds = 0, times = 1) => {
    let last = shown.step(now, memory, seconds);
    for (let i = 1; i < times; i++) last = shown.step(now, memory, seconds);
    return last;
  };
}

test("five dashes until an elevation is set, nothing in the manual mode", () => {
  const step = start();
  assert.equal(step(HOLD).words, "-----");
  assert.equal(step({ ...HOLD, manual: 1 }).words, "");
  assert.equal(step({ ...MORE, manual: 1 }, 1).words, "");
  assert.equal(step(HOLD).words, "-----");
});

test("a push is one step and is sent once", () => {
  const step = start();
  assert.deepEqual(step(MORE), { words: "  100", send: [["L:DO328_LAND_ELEV", "number", 100],
    ["L:DO328_LAND_ELEV_SET", "number", 1]] });
  assert.deepEqual(step(HOLD, 1), { words: "  100", send: [] });
  assert.equal(step(LESS).words, "    0");
  step(HOLD);
  assert.equal(step(LESS).words, " -100");
});

test("held it runs 200 ft a second, after five seconds 1000", () => {
  const step = start();
  assert.equal(step(MORE).words, "  100");
  assert.equal(step(MORE, 0.1, 50).words, " 1100");
  assert.equal(step(MORE, 0.1, 10).words, " 2100");
  assert.equal(step(MORE, 0.1, 500).words, "14000");
  step(HOLD);
  assert.equal(step(LESS, 0.1, 500).words, "-1500");
});

test("the switch's variable is 0 before the model has set it: that is no push", () => {
  const shown = landing(1), memory = shown.start();
  assert.equal(shown.step(LESS, memory, 0.1).words, "-----");
  shown.step(HOLD, memory, 0.1);
  assert.equal(shown.step(LESS, memory, 0.1).words, " -100");
});

test("after a loss of power the window shows again what the systems still use", () => {
  const step = start();
  assert.equal(step({ ...HOLD, given: 1, elevation: 1400 }).words, " 1400");
  assert.equal(step({ ...MORE, given: 1, elevation: 1400 }).words, " 1500");
});
