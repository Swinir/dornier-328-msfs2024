import assert from "node:assert/strict";
import { test } from "node:test";
import { Frame } from "../src/frame.ts";
import { KEPT_LEVERS, press } from "../src/pages/levers.ts";

const values = (all: Record<string, number>) => (name: string) => all[name] ?? 0;
const words = (all: Record<string, number>) => {
  const frame = new Frame(), now = values(all);
  frame.press("page-aircraft", now);
  frame.press("lever-open", now);
  return JSON.stringify(frame.view(1400, 900, now, "live"));
};

test("the page Aircraft opens the calibration and closes it again", () => {
  assert.match(words({}), /Full reverse/);
  const frame = new Frame(), now = values({});
  for (const tap of ["page-aircraft", "lever-open", "lever-close"]) frame.press(tap, now);
  const shown = JSON.stringify(frame.view(1400, 900, now, "live"));
  assert.match(shown, /lever-open/);
  assert.doesNotMatch(shown, /Full reverse/);
});

test("a tap keeps what the lever's axis says now, and marks the place as set", () => {
  const heard = values({ LEVER_2_HEARD: 1, LEVER_2_RAW: -5321, LEVER_2_HAS: 2 });
  assert.deepEqual(press("lever-2-MAX", heard), [
    { variable: "L:DO328_LEVER_2_MAX", unit: "number", value: -5321 },
    { variable: "L:DO328_LEVER_2_HAS", unit: "number", value: 10 }]);
  assert.deepEqual(press("lever-1-MAX", heard), [], "nothing was heard from this one");
});

test("on and off, and reset", () => {
  assert.deepEqual(press("lever-on", values({})), [{ variable: "L:DO328_LEVER_CAL", unit: "number", value: 1 }]);
  assert.deepEqual(press("lever-on", values({ LEVER_CAL: 1 })).map(order => order.value), [0]);
  assert.deepEqual(press("lever-reset", values({ LEVER_CAL: 1 })).map(order => [order.variable, order.value]), [
    ["L:DO328_LEVER_CAL", 0], ["L:DO328_LEVER_1_HAS", 0], ["L:DO328_LEVER_2_HAS", 0]]);
});

test("the view says what is set, and when places are missing or out of order", () => {
  assert.match(words({}), /Move the lever/);
  const set = { LEVER_1_HEARD: 1, LEVER_1_RAW: 100, LEVER_1_HAS: 14, LEVER_1_GI: 0, LEVER_1_FI: 50, LEVER_1_MAX: 100,
    LEVER_1_IS: 100 };
  assert.match(words(set), /Aircraft lever: 100/);
  assert.match(words({ ...set, LEVER_1_MAX: 20 }), /out of order/);
  assert.match(words({ ...set, LEVER_1_HAS: 2 }), /Set ground idle, flight idle and full power/);
});

test("everything set is kept for the next flights", () => {
  assert.equal(Object.keys(KEPT_LEVERS).length, 11);
  assert.equal(KEPT_LEVERS["L:DO328_LEVER_1_GI"], "do328.lever.1.GI");
});
