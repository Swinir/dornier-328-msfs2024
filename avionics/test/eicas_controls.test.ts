/** The engine display: the messages of the brakes, the steering and the flight controls. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { eicas } from "../src/eicas/eicas.ts";
import type { Seen } from "../src/eicas/sources.ts";
import { HEALTHY_ONE, HEALTHY_PAIRS } from "../src/kit/air.ts";
import { HEALTHY } from "../src/kit/hydraulics.ts";

const shown = eicas(1), { cruise } = shown.samples;
/** The lines that a flight gets with this change, each with its colour. */
function lines(changed: Partial<Seen>, seconds = 3): string[] {
  const memory = shown.start(), seen = new Set<string>();
  const step = (more: Partial<Seen>) => shown.step({ ...cruise, ...HEALTHY, ...HEALTHY_ONE, ...HEALTHY_PAIRS, ...more }, memory, 0.1);
  for (let i = 0; i < 10; i++) step({});
  for (let i = 0; i < seconds * 10; i++) {
    const { window } = step(changed);
    if (i > seconds * 10 - 20) for (const { text, colour } of window.rows) if (text && text !== "END") seen.add(`${text} ${colour}`);
  }
  return [...seen].sort();
}

test("a brake is hot from 135 degrees, or when its trend goes there: page 714 of the manual", () => {
  const hot = ["BRK TEMP HIGH amber"];
  assert.deepEqual(lines({ brakeHeat2: 134 }), []);
  assert.deepEqual(lines({ brakeHeat2: 136 }), hot);
  assert.deepEqual(lines({ brakeHeat2: 115, brakeTrend2: 10 }), []);
  assert.deepEqual(lines({ brakeHeat2: 115, brakeTrend2: 40 }), hot);
  assert.deepEqual(lines({ brakeHeat4: 150, brakeTrend4: -90 }), hot);
  assert.deepEqual(lines({ brakeHeat4: 401 }), ["BRK MAINT amber", ...hot]);
});

test("a dead probe takes its brake out of the messages and has its own", () => {
  assert.deepEqual(lines({ brakeHeat3: 450, brakeDead3: 1 }), ["BRK TEMP INOP cyan"]);
});

test("without our systems the simulator's own temperatures count", () => {
  assert.deepEqual(lines({ systems: 0, brake1: 20, brake2: 130 }), ["BRK TEMP HIGH amber"]);
});

test("the steering and the proximity switches have a line for each failure", () => {
  assert.deepEqual(lines({ bypassFail: 1 }), ["NWS BYPASS FAIL amber"]);
  assert.deepEqual(lines({ steeringStart: 1 }), ["NWS PWR UP FAIL amber"]);
  assert.deepEqual(lines({ hydProxi: 1, weightSwitch: 1 }), ["PROXI HYD SINGLE cyan"]);
  assert.deepEqual(lines({ hydProxi: 2, weightSwitch: 1, lockSwitch: 1 }), ["PROXI SYSTEM amber"]);
});
