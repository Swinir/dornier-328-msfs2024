import assert from "node:assert/strict";
import { test } from "node:test";
import { volts } from "../src/small/volts.ts";

test("each window shows the volts of its bus with one decimal", () => {
  const shown = volts(1), windows = (first: number, second: number) =>
    shown.step({ first, second }, shown.start(), 0.1).windows;
  assert.deepEqual(windows(28.02, 24.36), ["28.0", "24.4"]);
  assert.deepEqual(windows(0, 9.5), [" 0.0", " 9.5"]);
  assert.deepEqual(windows(-3, 400), [" 0.0", "99.9"]);
});
