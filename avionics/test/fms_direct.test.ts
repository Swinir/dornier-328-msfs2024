/** Direct to a place of the plan, from the page of the key DIR. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { beyond, course } from "../src/kit/geo.ts";
import { steer } from "../src/small/fms_steer.ts";
import { GROUND, world } from "./fms_world.ts";

/** In the air between two places, with a plan of three places. */
async function flying() {
  const unit = world({ ...GROUND });
  await unit.type("FPL LSGG LINE_R2 FRI LINE_L2 SPR LINE_L3");
  assert.equal(unit.legs(), "LSZB FRI SPR");
  unit.now({ ground: 0, speed: 200, lat: 46.89, lon: 7.47 });
  await unit.step();
  return unit;
}

test("a line key beside a place flies straight to it from here", async () => {
  const unit = await flying();
  await unit.type("DIR LINE_L3");
  assert.equal(unit.legs(), "LSZB PPOS SPR");
  const { plan, found } = unit.brain, here = plan.legs[1].at!;
  assert.deepEqual([plan.active, here.lat, here.lon], [2, 46.89, 7.47]);
  assert.equal(found?.places[found.index].ident, "SPR");
  assert.ok(Math.abs(found!.aside) < 0.01, "on the new leg");
  assert.match(unit.lines()[0], /ACTIVE FLT PLAN/);
});

test("again from a new place, the old starting point goes", async () => {
  const unit = await flying();
  await unit.type("DIR LINE_L3");
  unit.now({ lat: 46.87, lon: 7.4 });
  await unit.step();
  // the line above is where the last one began
  await unit.type("DIR LINE_L2");
  assert.deepEqual([unit.legs(), unit.brain.plan.legs[1].at!.lat], ["LSZB PPOS SPR", 46.87]);
});

test("the place behind cannot be flown to, and one passed stays in the plan", async () => {
  const unit = await flying();
  unit.now({ lat: 46.8, lon: 7.2 });                        // past FRI: SPR is flown
  await unit.step();
  await unit.type("DIR LINE_L1");
  assert.equal(unit.legs(), "LSZB FRI SPR");
  assert.equal(unit.pad(), "FRI", "the line of the place behind still only copies");
  await unit.type("CLR CLR CLR DIR LINE_L2");
  assert.equal(unit.legs(), "LSZB FRI PPOS SPR");
});

test("with words in the scratch pad the line takes them, as before", async () => {
  const unit = await flying();
  await unit.type("DIR LSGG LINE_L3");
  assert.ok(!unit.legs().includes("PPOS"), unit.legs());
});

/** A leg to the east is not a straight line on the map: where it ends, its course is another than where it began. */
test("on a long leg the aircraft on the great circle is not beside it", () => {
  const from = { ident: "WEST", lat: 47, lon: 5 }, to = { ident: "EAST", lat: 47, lon: 10 };
  const plan = { active: 1, legs: [from, to].map(({ ident, ...at }) => ({ part: "enroute" as const, ident, at })) };
  const { bearing, distance } = course(from, to);
  for (const along of [0, distance / 2, distance - 5]) {
    const here = beyond(from, bearing, along);
    const found = steer(plan, { ...GROUND, ...here, ground: 0, speed: 200 })!;
    assert.ok(Math.abs(found.aside) < 0.05, `${along} NM along: ${found.aside} NM beside`);
  }
  // two miles to the south of a leg to the east is to its right
  const south = beyond(beyond(from, bearing, distance / 2), 180, 2);
  assert.ok(Math.abs(steer(plan, { ...GROUND, ...south })!.aside - 2) < 0.05);
});
