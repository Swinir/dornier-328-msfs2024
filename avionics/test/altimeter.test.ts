import assert from "node:assert/strict";
import { test } from "node:test";
import { altimeter, drum } from "../src/small/altimeter.ts";
import { shows } from "./fake.ts";

const shown = altimeter(1), at = (change: object) => shown.step({ ...shown.samples.ground, ...change }, {}, 0.1);

test("the pointer goes round once for 1,000 ft, also under zero", () => {
  assert.equal(at({ altitude: 250 }).pointer, 90);
  assert.equal(at({ altitude: 17500 }).pointer, 180);
  assert.equal(at({ altitude: -250 }).pointer, 270);
});

test("a drum waits for the last tenth of its step, the lowest one always turns", () => {
  assert.deepEqual(drum(7500, 1000), { digit: 7, roll: 0 });
  assert.ok(drum(7900, 1000).roll < 1e-9);
  assert.deepEqual(drum(7550, 100, true), { digit: 5, roll: 0.5 });
  assert.ok(Math.abs(drum(7950, 1000).roll - 0.5) < 1e-9);
  assert.equal(drum(17500, 1000).digit, 7);
  assert.equal(drum(-50, 1000).digit, 9);
});

test("it shows its own pressure in both units and the speed on its tape", () => {
  const { millibars, inches, speed } = at({ baro: 998.4, speed: 163 });
  assert.deepEqual([millibars, inches, speed], ["0998", "29.48", 163]);
  assert.equal(at({ speed: 12 }).speed, 40);
  const words = shows(shown, "climb");
  assert.ok(words.includes("160") && words.includes("180") && !words.includes("300"));
  assert.ok(shows(shown, "below").includes("NEG") && !words.includes("NEG"));
});

test("it reads the third altimeter, not a pilot's, and needs no power", () => {
  assert.equal(shown.sources.altitude[0], "INDICATED ALTITUDE:3");
  assert.equal(shown.sources.baro[0], "KOHLSMAN SETTING MB:3");
  assert.equal(shown.power, undefined);
});
