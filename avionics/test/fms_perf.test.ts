/** Speeds, times and fuel of the flight management unit, against the tables of the 328's operating manual (volume 1, PDF
 * pages 326 to 330) and key by key on its pages. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { casOf, machOf, trueOf } from "../src/kit/airspeed.ts";
import { EMPTY_WEIGHT, MOST, Perf } from "../src/small/fms_perf.ts";
import { height, speeds } from "../src/small/fms_perf_pages.ts";
import type { Place } from "../src/small/fms_plan.ts";
import { type Now, SAMPLES } from "../src/small/fms_sources.ts";
import { GROUND, world } from "./fms_world.ts";

const POUND = 0.45359237;
const near = (value: number, wanted: number, part: number, what = "") =>
  assert.ok(Math.abs(value - wanted) <= Math.abs(wanted) * part, `${what} ${value}, not ${wanted}`);
const way = (miles: number): Place[] => [{ ident: "A" }, { ident: "B", course: 90, miles, far: miles }];
const AIR: Now = { ...SAMPLES.plan, ground: 0, altitude: 14000, windSpeed: 0, wanted: 25000 };

function ready(level = 25000, more: Partial<Perf["set"]> = {}): Perf {
  const perf = new Perf();
  Object.assign(perf.set, { level }, more);
  perf.ready = true;
  return perf;
}

test("trips take the time and the fuel of the manual's table", () => {
  for (const [miles, level, minutes, light, heavy] of [[200, 250, 44, 1020, 1070], [500, 170, 103, 2380, 2430],
    [500, 250, 105, 2040, 2140], [500, 310, 107, 1900, 2040], [1400, 170, 283, 6250, 6370],
    [1400, 250, 285, 5120, 5340], [1400, 310, 287, 4590, 4910]]) {
    for (const [pounds, fuel] of [[24000, light], [28000, heavy]]) {
      const now = { ...GROUND, weight: pounds * POUND }, trip = ready(level * 100).ahead(now, way(miles))[1]!;
      near(trip.seconds / 60, minutes, 0.03, `${miles} NM, FL${level}: minutes`);
      near(trip.fuel / POUND, fuel, 0.01, `${miles} NM, FL${level}: fuel`);
    }
  }
});

test("wind, a fuel flow of one's own and the way that is left count", () => {
  const now = { ...GROUND, weight: 12000 }, still = ready().ahead(now, way(600))[1]!;
  const head = ready(25000, { wind: { from: 90, knots: 50 } }).ahead(now, way(600))[1]!;
  near(head.seconds - still.seconds, (600 / 250 - 600 / 300) * 3600, 0.001);
  const own = ready(25000, { flow: 600 }).ahead(now, way(600))[1]!;
  assert.ok(own.fuel > still.fuel);
  const cruise = ready();
  cruise.phase = "cruise";
  assert.equal(cruise.ahead({ ...AIR, altitude: 25000 }, way(300))[1]!.seconds, 3600, "nothing is left of the climb");
  const flow = new Perf().ahead({ ...AIR, speed: 200, flow1: 300, flow2: 300 }, way(100))[1]!;
  assert.deepEqual(flow, { seconds: 1800, fuel: 300 }, "without an entry: this moment's speed and flow");
  assert.equal(new Perf().ahead(GROUND, way(100))[1], undefined);
});

test("speeds turn into one another", () => {
  near(machOf(661.479, 0), 1, 1e-6);
  near(casOf(machOf(200, 25000), 25000), 200, 1e-9);
  near(trueOf(0.5, 25000), 301, 0.002);
  assert.ok(trueOf(0.5, 25000, 15) > trueOf(0.5, 25000));
});

test("the unit asks for the speed of each part of the flight", () => {
  const perf = ready(20000), places: Place[] = [{ ident: "A", speed: 210 }, { ident: "B", course: 90, miles: 50, far: 50 }];
  const fly = (more: Partial<Now>, left = 200) => {
    const now = { ...AIR, wanted: 20000, climb: 0, flaps: 0, ...more };
    perf.follow(now, left);
    return [perf.phase, perf.asks(now, places)];
  };
  assert.deepEqual(fly({ ground: 1, altitude: 1400 }), ["departure", 200]);
  assert.deepEqual(fly({ altitude: 2400, climb: 1500 }), ["departure", 200]);
  assert.deepEqual(fly({ altitude: 9000, climb: 1500 }), ["climb", 200]);
  assert.deepEqual(fly({ altitude: 19900, climb: 300 })[0], "cruise");
  near(fly({ altitude: 20000 })[1] as number, casOf(300 / trueOf(1, 20000), 20000), 0.01);
  assert.deepEqual(fly({ altitude: 19000, wanted: 5000, climb: -1500 }), ["descent", 210], "the limit of the place behind");
  places[0] = { ident: "A" };
  assert.deepEqual(fly({ altitude: 15000, wanted: 5000, climb: -1500 }), ["descent", 265]);
  assert.deepEqual(fly({ altitude: 9000, wanted: 5000, climb: -1500 }), ["descent", 250]);
  perf.typed = 180;
  assert.deepEqual(fly({ altitude: 9000, wanted: 5000 }), ["descent", 180]);
  perf.typed = undefined;
  assert.deepEqual(fly({ altitude: 4000, wanted: 4000 }, 14), ["approach", 200]);
  assert.deepEqual(fly({ altitude: 3000, wanted: 3000, flaps: 2 }, 8), ["approach", 115], "VREF of flaps 20");
  assert.deepEqual(fly({ altitude: 3500, wanted: 6000, climb: 1500 }, 60), ["climb", 200], "gone around");
});

test("a greater height at the guidance panel becomes the cruise", () => {
  const perf = ready(20000);
  perf.follow({ ...AIR, wanted: 24000 }, 200);
  assert.equal(perf.set.level, 24000);
  perf.follow({ ...AIR, wanted: 5000 }, 200);
  assert.equal(perf.set.level, 24000);
});

test("the descent begins in time for every limit of the arrival", () => {
  const perf = ready(20000), now = { ...AIR, altitude: 20000, wanted: 20000, landing: 1000 };
  const places: Place[] = [{ ident: "A" }, { ident: "B", course: 0, miles: 60, far: 60, height: 7000, leg: 3 },
    { ident: "C", course: 0, miles: 40, far: 100, leg: 4 }];
  near(perf.slope, 318.4, 0.001);
  near(perf.descent(now, places, () => false)!, 100 - 19000 / 318.4, 0.001);
  near(perf.descent(now, places, leg => leg === 3)!, 60 - 13000 / 318.4, 0.001);
  places[1].limit = "above";
  near(perf.descent(now, places, () => true)!, 100 - 19000 / 318.4, 0.001);
  perf.set.angle = 4;
  assert.ok(perf.descent(now, places, () => true)! > 100 - 19000 / 318.4);
});

test("what may be typed", () => {
  assert.deepEqual([speeds("200/.40"), speeds(".5"), speeds("/.5"), speeds("210")], [{ cas: 200, mach: 0.4 },
    { mach: 0.5 }, { mach: 0.5 }, { cas: 210 }]);
  assert.deepEqual([speeds("265/.57/3.5", true), speeds("3.5", true)], [{ cas: 265, mach: 0.57, angle: 3.5 },
    { angle: 3.5 }]);
  for (const wrong of ["", "300", ".7", "200/210", "3.5", "200/.4/3"]) assert.equal(speeds(wrong), undefined, wrong);
  assert.deepEqual(["FL250", "8000", "FL320", "FL25000", "500", "ABC"].map(height), [25000, 8000, undefined, undefined,
    undefined, undefined]);
});

test("the limits and the weight are those of the data sheet", () => {
  const sheet = readFileSync(new URL("../../data/do328-110.json", import.meta.url), "utf8");
  const value = (name: string) => Number(new RegExp(`"${name}": \\{\\s*"value": ([\\d.]+)`).exec(sheet)![1]);
  assert.deepEqual([value("limits.vmo"), value("limits.mmo")], [MOST.cas, MOST.mach]);
  near(value("performance.service_ceiling") / 0.3048, MOST.feet, 0.0001);
  assert.ok(sheet.replace(/,/g, "").includes(`${EMPTY_WEIGHT} kg`));
});

test("a performance start-up, key by key", async () => {
  const unit = world({ ...GROUND, fuel: 2000, weight: 12500, wanted: 5000 });
  await unit.step();
  await unit.type("LSZB LINE_L1");
  await unit.type("LSGG LINE_R2 LSGG LINE_L2");
  await unit.type("PERF LINE_R1");
  assert.match(unit.lines()[3], /PERF INIT REQUIRED/);
  await unit.type("LINE_L4 LINE_R4");
  assert.deepEqual([0, 1, 2, 3, 5, 6].map(i => unit.lines()[i]), ["     PERF INIT       2/4", " CLIMB", "200/.40",
    " CRUISE           CRZ FF", " DESCENT", "265/.57/3.0"]);
  await unit.type("210/.42 LINE_L1 3.5 LINE_L3 520 LINE_R2");
  assert.deepEqual([unit.lines()[2], unit.lines()[6]], ["210/.42", "265/.57/3.5"]);
  assert.match(unit.lines()[4], /^300 TAS +520$/);
  await unit.type("DEL LINE_L1");
  assert.equal(unit.lines()[2], "200/.40");
  await unit.type("999 LINE_L1");
  assert.equal(unit.pad(), "INVALID ENTRY");
  await unit.type("CLR CLR CLR CLR LINE_R4 4000 LINE_L2");
  assert.equal(unit.pad(), "RESET ALT SEL?");
  await unit.type("CLR CLR CLR CLR CLR FL200 LINE_L2 250/20 LINE_L3 -5 LINE_R2 LINE_R4");
  assert.equal(unit.brain.perf.set.level, 20000);
  assert.deepEqual([unit.brain.perf.set.wind, unit.brain.perf.set.warmer], [{ from: 250, knots: 20 }, -5]);
  assert.match(unit.lines()[6], /12500$/);
  await unit.type("20/84 LINE_R1 200 LINE_R2");
  assert.match(unit.lines()[6], new RegExp(`${EMPTY_WEIGHT + 20 * 84 + 200 + 2000}$`));
  await unit.type("LINE_R4");
  assert.ok(unit.brain.perf.ready);
  assert.match(unit.lines()[2], /^FL200 +\d+(\.\d)?NM$/);
  assert.match(unit.lines()[4], /^00\+\d\d +\d+$/);
  await unit.type("FPL");
  assert.match(unit.lines()[2], /200$/);
  await unit.type("180 LINE_R1");
  assert.deepEqual([unit.lines()[1].slice(-8), unit.lines()[2].slice(-3)], ["SPD INTV", "180"]);
  await unit.type("DEL LINE_R1");
  assert.equal(unit.lines()[1].slice(-7), "SPD CMD");
});

test("the way to the alternate burns what a trip of its length from the ground would", () => {
  const now = { ...GROUND, weight: 12000 }, perf = ready();
  const { gross } = perf.weights(now);
  for (const miles of [40, 500]) near(perf.diversion(now, miles, gross), perf.ahead(now, way(miles))[1]!.fuel, 1e-9);
  assert.equal(perf.diversion(now, 0, gross), 0);
});

test("with an alternate its fuel is required, and what is left there is shown", async () => {
  const unit = world({ ...GROUND, fuel: 2000, weight: 12500, wanted: 5000 });
  await unit.step();
  await unit.type("LSZB LINE_L1");
  await unit.type("LSGG LINE_R2 LSGG LINE_L2");
  await unit.type("PERF LINE_R1 LINE_L4 LINE_R4 LINE_R4 FL200 LINE_L2 LINE_R4 LINE_R4");
  const last = (row: number) => Number(unit.lines()[row].split(/ +/).pop());
  const required = last(4), atDestination = last(6);
  assert.ok(required > 0 && atDestination > 0, unit.lines().join("\n"));
  await unit.type("NEXT");
  assert.equal(unit.lines()[5], "", "no alternate, no line for it");
  await unit.type("FPL LFLL LINE_L3");
  assert.equal(unit.brain.plan.alternate?.ident, "LFLL");
  await unit.type("PERF LINE_R1 NEXT");
  assert.equal(unit.lines()[5], " ALTN DIST  FUEL AT ALTN", unit.lines().join("\n"));
  const [, miles, left] = unit.lines()[6].match(/^([\d.]+)NM +(\d+)$/)!;
  near(Number(miles), 53, 0.05, "LSGG to LFLL");
  await unit.type("PREV");
  const diversion = last(4) - required;
  assert.ok(diversion > 100, `required ${last(4)}, was ${required}`);
  assert.ok(Math.abs(atDestination - diversion - Number(left)) <= 1, `${atDestination} - ${diversion}, not ${left}`);
});

test("on the approach with flaps for landing the unit asks for their VREF", () => {
  const perf = ready(20000), at = (flaps: number, weight: number) => perf.asks({ ...AIR, flaps, weight }, []);
  perf.phase = "approach";
  assert.deepEqual([at(3, 13200), at(3, 11000), at(2, 13200), at(2, 11000)], [109, 101, 117, 109]);
  assert.equal(at(1, 13200), 200, "with flaps 12 still the speed of the approach");
  perf.typed = 130;
  assert.equal(at(3, 13200), 130, "a typed speed comes first");
  perf.typed = undefined;
  perf.phase = "climb";
  assert.equal(at(3, 13200), undefined, "only on the approach");
});

test("the vertical profile: what to climb to, and the path of the descent", () => {
  const perf = ready(20000), ends = (leg: number) => leg >= 2, slope = perf.slope;
  const places: Place[] = [{ ident: "A" }, { ident: "B", far: 20, leg: 1, height: 10000, limit: "at" },
    { ident: "C", far: 80, leg: 2, height: 6000, limit: "at" }, { ident: "D", far: 100, leg: 3 }];
  const now: Now = { ...AIR, altitude: 5000, speed: 240, landing: 1000 };
  const first = perf.profile(now, places, ends)!;
  assert.equal(first.climb, 10000, "the limit of the departure");
  assert.equal(first.fall, 6000, "the first limit of the arrival");
  near(first.path, 6000 + slope * 80, 0.001, "the lower of the two paths");
  near(first.sink, 240 / 60 * slope, 0.01);
  assert.ok(first.speed > 0);
  // behind the departure's limit the climb goes on to the cruise; without limits the path ends at the destination
  const later: Place[] = [{ ident: "B" }, { ident: "D", far: 30, leg: 3 }];
  const last = perf.profile(now, later, ends)!;
  assert.deepEqual([last.climb, last.fall], [20000, 1000]);
  near(last.path, 1000 + slope * 30, 0.001);
  assert.equal(new Perf().profile(now, places, ends), undefined, "nothing before PERF INIT is confirmed");
  assert.equal(perf.profile({ ...now, ground: 1 }, places, ends), undefined, "nothing on the ground");
});
