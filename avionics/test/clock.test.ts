import assert from "node:assert/strict";
import { test } from "node:test";
import { clock } from "../src/small/clock.ts";

test("the watch runs, stops and goes back to zero", () => {
  const shown = clock(1), memory = shown.start(), idle = shown.samples.day;
  assert.deepEqual(shown.step(idle, memory, 0.1), { name: "GMT", big: "14:22", small: "33" });
  shown.step({ ...idle, mode: 1 }, memory, 0.1);
  shown.step({ ...idle, start: 1 }, memory, 0);
  assert.equal(shown.step({ ...idle, start: 1 }, memory, 65).big, "01:05");      // held down is one press
  shown.step({ ...idle }, memory, 0);
  shown.step({ ...idle, start: 1 }, memory, 0);
  assert.equal(shown.step(idle, memory, 10).big, "01:05");
  assert.equal(shown.step({ ...idle, reset: 1 }, memory, 0).big, "00:00");
});
