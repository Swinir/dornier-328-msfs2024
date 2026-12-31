/** Stored plans, the choice between places of one name, and flying beside the plan. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { fms } from "../src/small/fms.ts";
import { Library, paperShelf } from "../src/small/fms_stored.ts";
import { steer } from "../src/small/fms_steer.ts";
import { GROUND, world } from "./fms_world.ts";

const ROUTE = "LSZB LINE_L1 LSGG LINE_R2 FRI LINE_L2 Z55.SPR LINE_L3 FPL NEXT NEXT LSGG LINE_L1";
const AIR = { ground: 0, speed: 250, course: 230 };

test("a plan is kept by its name, recalled and turned round", async () => {
  const unit = world();
  await unit.step();
  await unit.type(ROUTE);
  assert.equal(unit.legs(), "LSZB FRI ROMOM MILPA LAUSA SPR LSGG");
  await unit.type("FPL NEXT NEXT");
  assert.match(unit.lines()[4], /-{10}$/, "it offers to keep the plan");
  await unit.type("LSZB-LSGG LINE_R2");
  assert.deepEqual([unit.pad(), unit.brain.stored.names], ["", ["LSZB-LSGG"]]);
  await unit.type("LSZB-LSGG LINE_R2");
  assert.equal(unit.pad(), "DUPLICATE FLT PLN NAME");
  await unit.type("CLR " + "CLR ".repeat(9).trim());
  // the list, the page to pick one, and the question
  await unit.type("NAV LINE_L1 LINE_L1");
  assert.equal(unit.pad(), "LSZB-LSGG");
  await unit.type("LINE_R4 LINE_L1");
  assert.match(unit.lines()[2], /^LSZB-LSGG .*ACTIVATE/);
  await unit.type("LINE_R2");
  assert.match(unit.lines()[3], /REPLACE ACTIVE PLAN\?/);
  assert.equal(unit.legs(), "LSZB FRI ROMOM MILPA LAUSA SPR LSGG");
  await unit.type("LINE_R4");
  assert.equal(unit.legs(), "LSGG SPR LAUSA MILPA ROMOM FRI LSZB");
  assert.deepEqual(unit.brain.plan.legs.map(leg => [leg.part, leg.via]), [["origin", undefined], ["enroute", undefined],
    ["enroute", "Z55"], ["enroute", "Z55"], ["enroute", "Z55"], ["enroute", "Z55"], ["destination", undefined]]);
  await unit.type("NAV LINE_L1 DEL LINE_L1");
  assert.deepEqual(unit.brain.stored.names, []);
});

test("a stored plan has no procedures, and fills the empty plan by its name", async () => {
  const unit = world({ ...GROUND, lat: 0, lon: 0 });
  await unit.step();
  await unit.type(ROUTE.replace("LSZB", "LSZB.RW14"));
  await unit.type("FPL LINE_L4 LINE_L2 LINE_L2 LINE_L2 LINE_R4");
  assert.match(unit.legs(), /SIDRW/);
  assert.equal(await unit.brain.store("GENEVA1"), undefined);
  await unit.type("FPL DEL LINE_L1");
  assert.equal(unit.legs(), "");
  await unit.type("NOTHERE LINE_L2");
  assert.equal(unit.pad(), "NOT IN DATA BASE");
  await unit.type("CLR " + "CLR ".repeat(7) + "GENEVA1 LINE_L2");
  assert.equal(unit.legs(), "LSZB ROMOM MILPA LAUSA SPR LSGG", "FRI was the end of the departure");
});

test("the list outlives the page, and a broken one does no harm", async () => {
  const shelf = paperShelf(), unit = world();
  await unit.step();
  await unit.type(ROUTE);
  new Library(shelf).store("GENEVA1", unit.brain.plan);
  assert.deepEqual(new Library(shelf).names, ["GENEVA1"]);
  assert.ok(new Library(shelf).miles("GENEVA1") > 60);
  for (const words of ["{", "{}", "[1,null,{}]", '[{"name":"GENEVA1","legs":[{},{}]}]']) {
    assert.deepEqual(new Library(paperShelf(words)).names, [], words);
  }
  assert.throws(() => new Library(shelf).store("SHORT", unit.brain.plan));
});

test("the pilot chooses between places of one name", async () => {
  const unit = world();
  await unit.step();
  await unit.type("LSZB LINE_L1 TRA LINE_L2");
  assert.match(unit.lines()[0], /WAYPOINT SELECT/);
  assert.match(unit.lines()[1], /^ VOR LS +\d+NM \d+T$/);
  await unit.type("LINE_L2");
  assert.equal(unit.brain.plan.legs[1].at?.lat, 40, "the far one");
  assert.equal(unit.pad(), "");
  // RETURN and every page key leave it as it was, with the entry in the pad
  for (const key of ["LINE_R4", "PROG"]) {
    await unit.type("TRA");
    await unit.type("LINE_L3");
    await unit.type(key);
    assert.equal(unit.brain.choice, undefined);
    assert.deepEqual([unit.legs(), unit.pad()], ["LSZB TRA", "TRA"], key);
    await unit.type("CLR CLR CLR FPL");
  }
});

test("an offset is flown on the way only", async () => {
  const unit = world();
  await unit.step();
  await unit.type("LSZB LINE_L1 LFLL LINE_R2 FRI LINE_L2 SPR LINE_L3 FPL NEXT LFLL LINE_L1 PROG NEXT NEXT R5 LINE_R1");
  assert.equal(unit.pad(), "UNABLE OFFSET", "not on the ground");
  await unit.type("CLR CLR CLR");
  unit.now({ ...AIR, lat: 46.6, lon: 6.8 });
  await unit.step();
  await unit.step();
  assert.equal(unit.active(), "SPR");
  await unit.type("R55 LINE_R1");
  assert.equal(unit.pad(), "INVALID ENTRY");
  await unit.type("CLR CLR CLR CLR R5 LINE_R1");
  assert.equal(unit.pad(), "");
  assert.match(unit.lines()[2], /R5\.0$/);
  assert.equal(unit.sent("L:DO328_LAMP_FMS1_OFFSET"), 1);
  const { plan, offset } = unit.brain, now = { ...GROUND, ...AIR, lat: 46.6, lon: 6.8 };
  assert.ok(steer(plan, now, 5)!.needle > steer(plan, now)!.needle, "five miles to the right: fly right");
  assert.equal(unit.brain.leads, true, "the simulator's GPS knows nothing of it");
  // near the end it goes by itself, with a message
  unit.now({ ...AIR, lat: 45.9, lon: 5.4 });
  await unit.step();
  await unit.step();
  assert.deepEqual([offset.miles, unit.sent("L:DO328_LAMP_FMS1_OFFSET"), unit.pad()], [0, 0, "OFFSET CANCEL"]);
});
