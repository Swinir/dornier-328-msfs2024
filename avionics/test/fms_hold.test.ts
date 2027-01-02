/** Holding patterns: the page, the way round and the way out. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { beyond, course } from "../src/kit/geo.ts";
import { packHold, racetrack, unpackHold } from "../src/kit/holds.ts";
import { ASIDE, COURSE, placeName, START, STEER, TOP, VNAV } from "../src/kit/flown.ts";
import { between } from "../src/kit/numbers.ts";
import { GROUND, world } from "./fms_world.ts";

const ROUTE = "LSZB LINE_L1 LSGG LINE_R2 FRI LINE_L2 SPR LINE_L3 FPL NEXT LSGG LINE_L1 FPL";

/** In the air on the leg to FRI, with a standard pattern there. */
async function holding(altitude = 5000) {
  const unit = world({ ...GROUND, altitude });
  await unit.step();
  await unit.type(`${ROUTE} NAV NEXT`);
  await unit.type("DIR LINE_L4 LINE_L1");
  assert.equal(unit.pad(), "*HOLD*");
  await unit.type("FPL LINE_L2");
  return unit;
}

test("the key puts *HOLD* into the pad, a place opens its pattern", async () => {
  const unit = await holding(), lines = unit.lines();
  assert.match(lines[0], /HOLDING PATTERN/);
  assert.match(lines[2], /^FRI +200$/);
  assert.match(lines[4], /1\.0MIN$/);
  assert.match(lines[6], /^\d{3}\u00b0\/R TURN +4\.2NM$/);
  assert.equal(unit.brain.plan.legs[1].hold, undefined, "not before ACTIVATE");
  await unit.type("LINE_R4");
  const hold = unit.brain.plan.legs[1].hold!, [from, to] = unit.brain.plan.legs;
  assert.ok(Math.abs(between(hold.course, course(from.at!, to.at!).bearing)) < 1, "the course of the plan");
  assert.match(unit.lines().join("\n"), /FRI +H/);
  // the first DEL takes the pattern, the second one the place
  await unit.type("DEL LINE_L2");
  assert.deepEqual([unit.legs(), unit.brain.plan.legs[1].hold], ["LSZB FRI SPR LSGG", undefined]);
  await unit.type("DEL LINE_L2");
  assert.equal(unit.legs(), "LSZB SPR LSGG");
});

test("from 14,000 feet on the legs are longer", async () => {
  const unit = await holding(16000);
  assert.match(unit.lines()[4], /1\.5MIN$/);
  assert.match(unit.lines()[6], /8\.8NM$/);
});

test("the pilot changes the pattern", async () => {
  const unit = await holding();
  await unit.type("NE LINE_L2");
  assert.match(unit.lines()[6], /^225\u00b0\/R/, "Honeywell's table: north-east gives 225 degrees");
  await unit.type("090/L LINE_L3");
  assert.match(unit.lines()[6], /^090\u00b0\/L TURN/);
  assert.match(unit.lines()[4], /^W /);
  await unit.type("2 LINE_R2");
  assert.match(unit.lines()[6], /8\.3NM$/, "two minutes at 250 knots");
  await unit.type("5 LINE_R3");
  assert.match(unit.lines()[4], /1\.2MIN$/);
  for (const [wrong, key] of [["XX", "LINE_L2"], ["400", "LINE_L3"], ["0", "LINE_R3"], ["99", "LINE_R2"]]) {
    await unit.type(`${wrong} ${key}`);
    assert.equal(unit.pad(), "INVALID ENTRY", wrong);
    await unit.type("CLR " + "CLR ".repeat(wrong.length));
  }
  await unit.type("LINE_L4");
  assert.equal(unit.brain.plan.legs[1].hold, undefined, "CLEAR leaves the plan alone");
});

test("we go round until the exit is asked for", async () => {
  const unit = await holding();
  await unit.type("LINE_R4");
  const fix = unit.brain.plan.legs[1].at!, { course: inbound } = unit.brain.plan.legs[1].hold!;
  /** So many miles before the place on its course, or behind it. */
  const at = async (miles: number, track = inbound) => {
    unit.now({ ...beyond(fix, inbound + 180, miles), ground: 0, speed: 180, course: track });
    await unit.step();
    await unit.step();
  };
  await at(8);
  assert.equal(unit.brain.leads, true, "the simulator's GPS knows nothing of the pattern");
  assert.match(unit.lines()[7], /PERF INIT/);
  await at(2);
  assert.match(unit.lines()[7], /EXIT/, "one minute before the place");
  for (let lap = 0; lap < 2; lap++) {
    await at(-0.3);
    assert.deepEqual([unit.active(), unit.brain.holds.on], ["FRI", true]);
    await at(4, inbound + 180);
    assert.ok(Math.abs(between(unit.brain.found!.track, inbound)) < 5, "the course is the inbound one all the time");
  }
  await unit.type("LINE_R4");
  assert.match(unit.lines()[7], /RESUME HOLD/);
  await unit.type("LINE_R4");
  await at(-0.3);
  assert.equal(unit.active(), "FRI", "resumed");
  await unit.type("LINE_R4");
  await at(3);
  assert.equal(unit.active(), "FRI");
  await at(-0.2);
  assert.deepEqual([unit.active(), unit.brain.holds.on], ["SPR", false]);
});

test("our flight guidance is told the line to fly, but not round a holding pattern", async () => {
  const unit = await holding();
  await unit.type("LINE_R4");
  const fix = unit.brain.plan.legs[1].at!, { course: inbound } = unit.brain.plan.legs[1].hold!;
  /** So many miles before the place, and half a mile to the right of the course there. */
  const at = async (miles: number, aside = 0) => {
    const beside = beyond(beyond(fix, inbound + 180, miles), inbound + 90, aside);
    unit.now({ ...beside, ground: 0, speed: 180, course: inbound, magvar: 0 });
    await unit.step();
    await unit.step();
  };
  await at(3, 0.5);
  assert.deepEqual([unit.sent(STEER), unit.sent(ASIDE)! > 0.45 && unit.sent(ASIDE)! < 0.55], [1, true]);
  assert.ok(Math.abs(between(unit.sent(COURSE)!, inbound)) < 1);
  await at(-0.3);
  assert.deepEqual([unit.brain.holds.on, unit.sent(STEER)], [true, 0]);
});

test("the exit before the place takes the pattern out", async () => {
  const unit = await holding();
  await unit.type("LINE_R4");
  const { at, hold } = unit.brain.plan.legs[1];
  unit.now({ ...beyond(at!, hold!.course + 180, 2), ground: 0, speed: 180, course: hold!.course });
  await unit.step();
  await unit.step();
  await unit.type("LINE_R4");
  assert.deepEqual([unit.active(), unit.brain.plan.legs[1].hold], ["FRI", undefined]);
});

test("the map gets the pattern, and draws it on the side of its turns", async () => {
  const unit = await holding();
  await unit.type("LINE_R4");
  await unit.step();
  const sent = unpackHold(unit.sent(placeName("HOLD", 1))!)!, hold = unit.brain.plan.legs[1].hold!;
  assert.deepEqual([sent.turn, sent.miles], ["R", 4.2]);
  assert.ok(Math.abs(between(sent.course, hold.course)) <= 0.5);
  assert.deepEqual(unpackHold(packHold({ course: 0, turn: "L", miles: 5 })), { course: 0, turn: "L", miles: 5 });
  assert.equal(unpackHold(0), undefined);
  // to the north with right turns: all of it lies east of the place, and the straight legs south of it
  const at = { lat: 46, lon: 8 }, way = racetrack(at, { course: 0, turn: "R", miles: 4 }, 5000);
  assert.ok(way.every(one => one.lon >= 8 - 1e-6));
  assert.deepEqual([way[0], way[way.length - 1]], [at, at]);
  const miles = way.slice(1).reduce((sum, one, i) => sum + course(way[i], one).distance, 0);
  assert.ok(Math.abs(miles - (8 + 2 * Math.PI * 250 / (60 * Math.PI))) < 0.1, String(miles));
  assert.ok(racetrack(at, { course: 0, turn: "L", miles: 4 }, 5000).every(one => one.lon <= 8 + 1e-6));
});

test("the maps get the ends of the climb and of the descent", async () => {
  const unit = world({ ...GROUND, altitude: 5000, landing: 1000, climb: 0, wanted: 5000 });
  await unit.step();
  await unit.type(ROUTE);
  assert.deepEqual([unit.sent(TOP), unit.sent(START)], [0, 0], "not on the ground");
  const { at } = unit.brain.plan.legs[0];
  unit.now({ ...at, ground: 0, speed: 180, climb: 1000, wanted: 9000 });
  await unit.step({}, 1);
  await unit.step({}, 1);
  const { rest } = unit.brain.found!;
  assert.equal(unit.sent(TOP), 12, "4,000 feet at 1,000 a minute and three miles a minute");
  assert.ok(Math.abs(unit.sent(START)! - (rest - 8000 / 318.4)) < 0.2, `${unit.sent(START)} of ${rest}`);
  unit.now({ climb: 0, wanted: 9000 });
  await unit.step({}, 1);
  assert.equal(unit.sent(TOP), 0);
});

test("the flight guidance gets the vertical profile once PERF INIT is confirmed", async () => {
  const unit = world({ ...GROUND, altitude: 5000, landing: 1000, climb: 0, wanted: 5000 });
  await unit.step();
  await unit.type(ROUTE);
  const { at } = unit.brain.plan.legs[0];
  unit.now({ ...at, ground: 0, speed: 240 });
  await unit.step({}, 1);
  assert.equal(unit.sent(VNAV.on), 0, "not without PERF INIT");
  Object.assign(unit.brain.perf, { ready: true });
  unit.brain.perf.set.level = 25000;
  await unit.step({}, 1);
  assert.deepEqual([unit.sent(VNAV.on), unit.sent(VNAV.climb), unit.sent(VNAV.fall)], [1, 25000, 1000]);
  assert.equal(unit.sent(VNAV.sink), 1270, "240 kt down three degrees");
  assert.ok(unit.sent(VNAV.path)! > 1000 && unit.sent(VNAV.path)! % 10 === 0, String(unit.sent(VNAV.path)));
  assert.ok(unit.sent(VNAV.speed)! > 100);
});
