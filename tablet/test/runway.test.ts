/** The page Runway against the manual's own examples, and what its taps do. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { takeOffTorque } from "../../avionics/src/kit/torque.ts";
import { all, words } from "../src/kit/tree.ts";
import { Runway } from "../src/pages/runway.ts";
import { climbs, type Field, flapless, heaviest, landing, planned, reference, speeds, takeOff,
  TROUBLES } from "../src/runway.ts";
import { STANDS } from "./stands.ts";

const near = (is: number, wanted: number, by: number, what = "") =>
  assert.ok(Math.abs(is - wanted) <= by, `${what} ${is}, not ${wanted}`);
const KILO = 2.20462, FIELD: Field = { length: 2000, height: 0, celsius: 15, wind: 0, slope: 0, wet: false };
/** The airport of the manual's examples: AOM volume 1, PDF pages 315 and 320. Its runways, 5,004 ft long. */
const VGT: Field = { ...FIELD, length: 1525.2, height: 2205 };

test("the torque is the manual's, also between the rows that are kept", () => {
  for (const [feet, celsius, percent] of [[0, 15, 100], [0, 35, 90.6], [500, 35, 88.9], [3000, 20, 94.3],
    [5000, 10, 96], [5000, 45, 66.4], [7000, -5, 98.9], [9000, -5, 91.3], [11000, 20, 66.3], [13000, -20, 86.2]]) {
    near(takeOffTorque(feet, celsius), percent, 0.6, `${feet} ft, ${celsius} C:`);
  }
  for (const [celsius, off, on] of [[22, 98.3, 95.2], [30, 90.5, 87.3], [40, 82.1, 78.6], [48, 75.7, 72.8]]) {
    near(takeOffTorque(2205, celsius, false), off, 0.8);
    near(takeOffTorque(2205, celsius), on, 0.8);
  }
});

test("take-off: the known distances and the airport table come out", () => {
  near(takeOff(30843, FIELD, true), 1090, 1);
  // the flight test of 1995: its torque of 95.4 % belongs to some 30 degrees
  near(takeOffTorque(0, 30), 95.4, 0.2);
  near(takeOff(11700 * KILO, { ...FIELD, celsius: 30 }, true), 870, 25);
  for (const [celsius, down, up] of [[38, 30579, 30248], [42, 29912, 29591], [48, 28920, 28609]]) {
    near(heaviest({ ...VGT, celsius, slope: -0.63 }, false), down, 0.025 * down, `${celsius} C:`);
    near(heaviest({ ...VGT, celsius, slope: 0.63 }, false), up, 0.025 * up, `${celsius} C:`);
  }
  const hot = { ...VGT, celsius: 44, slope: -0.63 }, still = heaviest(hot, false);
  near(heaviest({ ...hot, wind: 10 }, false) - still, 680, 200);
  near(still - heaviest({ ...hot, wind: -10 }, false), 3310, 600);
  near(still - heaviest(hot, true), 460, 100);
  assert.equal(heaviest({ ...FIELD, length: 500 }, true), 0);
  assert.equal(climbs({ ...VGT, celsius: 30 }, false), 30843);
  for (const [celsius, most] of [[42, 30721], [48, 29277]]) near(climbs({ ...VGT, celsius }, false), most, 600);
});

test("landing: the chart's own example and the airport table come out", () => {
  // the dashed line of PDF page 369: 12.9 t, 4,000 ft, 10 kt ahead, 1 % down
  near(landing(12900 * KILO, { ...FIELD, height: 4000, wind: 10, slope: -1 }, 32), 720, 8);
  // the most weight for this runway without ground spoilers: distance and rule make its length again
  for (const [pounds, wind, slope] of [[27036, -5, -0.63], [23668, -10, 0.63], [27954, -5, 0.63]]) {
    const field = { ...VGT, wind, slope, wet: true };
    near(planned(landing(pounds, field, 20), true, 60), VGT.length, 30, `${pounds} lb:`);
  }
  for (const flaps of [20, 32] as const) for (let feet = 0; feet < 14000; feet += 500) {
    const low = landing(27000, { ...FIELD, height: feet }, flaps), up = { ...FIELD, height: feet + 500 };
    assert.ok(landing(27000, up, flaps) > low && landing(27000, up, flaps, true) > landing(27000, up, flaps));
  }
});

test("speeds are those that are known, and never under the slowest", () => {
  assert.deepEqual([reference(13200 * KILO, 32), reference(11000 * KILO, 32), reference(21000, 32)], [109, 101, 101]);
  assert.equal(flapless(27000) - reference(27000, 20), 25);
  assert.deepEqual(speeds(30843), { v1: 126, vr: 131, v2: 133, vsec: 137 });
  assert.deepEqual(speeds(11710 * KILO), { v1: 112, vr: 117, v2: 119, vsec: 127 });
  assert.equal(speeds(21000).v2, 116);
});

const told = (page: Runway, now: (name: string) => number) => words(page.view(now)).join(" ");
const at = (changes: Record<string, number> = {}) => (name: string) => ({ ...STANDS.loaded, ...changes })[name] ?? 0;

test("the page begins with the aircraft and the air as they are, and keeps what the crew sets", () => {
  const page = new Runway(), now = at({ AIR_HEIGHT: 1510, AIR_CELSIUS: 21.6, AIR_WIND: 10, AIR_WIND_FROM: 240,
    AIR_HEADING: 180 });
  assert.match(told(page, now), /1500 ft.*22 \u00b0C.*5 kt ahead/);
  for (const tap of ["run-height+", "run-celsius-", "run-wind-", "run-length-"]) page.press(tap, now);
  assert.match(told(page, now), /1,900 m.*2000 ft.*20 \u00b0C.*None/);
  page.press("run-now", now);
  assert.match(told(page, now), /1,900 m.*1500 ft/);
  assert.match(told(new Runway(), at({ GROUND_STANDS: 0, AIR_HEIGHT: 20000, AIR_CELSIUS: -30 })), / 0 ft.*15 \u00b0C/);
});

test("a runway that is too short, and a failure that needs other flaps, are said", () => {
  const page = new Runway(), now = at();
  for (let i = 0; i < 40; i++) page.press("run-length-", now);
  assert.match(told(page, now), /Runway length \u2212 500 m .*too short/);
  assert.ok(![...all(page.view(now))].some(one => one.attributes["data-press"] === "run-length-"));
  const other = new Runway();
  other.press("run-landing", now);
  assert.match(told(other, now), /to spare/);
  const plain = told(other, now);
  other.press("run-trouble+", now);
  assert.match(told(other, now), /Anti-skid off/);
  assert.notEqual(told(other, now), plain);
  while (!/No flaps/.test(told(other, now))) other.press("run-trouble+", now);
  assert.match(told(other, now), /lands with flaps 20/);
  other.press("run-flaps20", now);
  assert.match(told(other, now), /Speed/);
  assert.ok(TROUBLES.every(({ times }) => times[20] >= 1 && (times[32] === 0 || times[32] >= times[20])));
});

/** The page of an aircraft that stands, headed north, with this wind and this much cargo. */
const page = (given: Readonly<Record<string, number>>): string => {
  const sim = { ...STANDS.loaded, ...given };
  return words(new Runway().view(name => sim[name] ?? 0)).join("\n");
};

test("a wind from behind beyond the limit is shown as it is, and refused", () => {
  const behind = page({ AIR_WIND: 20, AIR_WIND_FROM: 180 });
  assert.match(behind, /20 kt behind/);
  assert.match(behind, /10 kt behind is the most/);
  assert.doesNotMatch(page({ AIR_WIND: 8, AIR_WIND_FROM: 180 }), /is the most/);
});

test("an aircraft loaded beyond the take-off weight is not shown as lighter", () => {
  const heavy = page({ ...STANDS.overloaded });
  assert.match(heavy, /over the take-off weight/);
});
