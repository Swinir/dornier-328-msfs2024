/** What the pilot types into the plan, key by key, and the legs that it becomes. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { course } from "../src/kit/geo.ts";
import { limits, parse, written } from "../src/small/fms_entry.ts";
import { MOST } from "../src/small/fms_route.ts";
import { world } from "./fms_world.ts";

const AIR = { ground: 0, speed: 250, lat: 46.85, lon: 7.36, course: 230 };

test("a whole route entered key by key gives the expected legs", async () => {
  const unit = world();
  await unit.step();
  assert.equal(unit.legs(), "LSZB", "the airport where the aircraft stands is there by itself");
  await unit.type("LSZB.RW14 LINE_L1 LSGG LINE_R2 FRI LINE_L2 Z55.SPR LINE_L3");
  assert.equal(unit.legs(), "LSZB FRI ROMOM MILPA LAUSA SPR");
  await unit.type("NEXT NEXT LINE_R1 LINE_L1");
  assert.equal(unit.legs(), "LSZB FRI ROMOM MILPA LAUSA SPR LSGG", "the copied destination closes the plan");
  assert.equal(unit.pad(), "");
  await unit.type("FPL");
  assert.deepEqual(unit.lines().slice(0, 7), ["  ACTIVE FLT PLAN    1/3", " ORIGIN          SPD CMD",
    "RW14 LSZB            ---",
    " 233\u00b0   13.6 NM", "FRI      ----Z ---/-----", " 239\u00b0   10.2 NM", "ROMOM    ----Z ---/-----"]);
  // then the departure, the arrival and the approach
  await unit.type("LINE_L4 LINE_L2 LINE_L2 LINE_L2 LINE_R4");
  assert.equal(unit.legs(), "LSZB SIDRW BEXIT FRI ROMOM MILPA LAUSA SPR LSGG");
  await unit.type("NEXT NEXT NEXT LINE_L4 LINE_R1 LINE_L2 LINE_L2 LINE_L2 LINE_L2 LINE_L1 LINE_R4");
  assert.equal(unit.legs(), "LSZB SIDRW BEXIT FRI ROMOM MILPA LAUSA SPR LAKE1 GG512 GG505 RW22");
  const { plan } = unit.brain;
  assert.deepEqual([plan.takeoff?.name, plan.departure?.name, plan.departure?.transition, plan.arrival?.name,
    plan.approach?.name, plan.approach?.transition, plan.landing?.name],
  ["RW14", "BERN1A", "FRI", "SPR1R", "ILS 22", "LAKE1", "RW22"]);
  const at = (ident: string) => plan.legs.find(leg => leg.ident === ident)!;
  assert.deepEqual([at("BEXIT").feet, at("BEXIT").limit, at("LAKE1").feet, at("LAKE1").limit, at("LAKE1").speed,
    at("GG505").feet, at("LAUSA").via], [7000, "above", 10000, "below", 220, 4000, "Z55"]);
  assert.equal(plan.legs.filter(leg => leg.part === "missed").length, 2, "the way after a missed approach is kept");
});

test("the place of a display's cursor comes into the pad and can be entered", async () => {
  assert.equal(written({ lat: -5.51, lon: -8.99999 }), "S0530.6W00900.0");
  const unit = world();
  await unit.step();
  await unit.type("LSZB LINE_L1");
  unit.now({ cursor: 1, cursorLat: 47.5, cursorLon: 8.205 });
  await unit.step();
  assert.equal(unit.pad(), "N4730.0E00812.3");
  assert.deepEqual(parse(unit.pad()), { kind: "spot", spot: { lat: 47.5, lon: 8 + 12.3 / 60 } });
  await unit.type("LINE_L2");
  assert.equal(unit.brain.plan.legs.length, 2);
});

test("a wrong entry says why and stays in the pad", async () => {
  const unit = world();
  await unit.type("LSGG LINE_R2");
  for (const [words, message] of [["XXXXX", "NOT IN DATA BASE"], ["FRI/", "INVALID ENTRY"], ["FRI.", "INVALID ENTRY"],
    ["FRI/400/10", "INVALID ENTRY"], ["Z55.SPR", "WAYPOINT NOT FOUND"]]) {
    await unit.type(`${words} LINE_L2`);
    assert.equal(unit.pad(), message, words);
    assert.equal(unit.sent("L:DO328_LAMP_FMS1_MSG"), 1);
    await unit.type("CLR");
    assert.equal(unit.pad(), words);
    assert.equal(unit.sent("L:DO328_LAMP_FMS1_MSG"), 0);
    await unit.type(Array(words.length).fill("CLR").join(" "));
  }
  await unit.type("FRI LINE_L2 Z55.GVA LINE_L3");
  assert.equal(unit.pad(), "ENDING WPT NOT FOUND");
  await unit.type("CLR CLR CLR CLR CLR CLR CLR CLR LSZB.RW15 LINE_L1");
  assert.equal(unit.pad(), "RUNWAY NOT FOUND");
  assert.equal(unit.legs(), "LSZB FRI");
});

test("messages stack: the last one is read first, and typing goes on without them", async () => {
  const unit = world();
  await unit.type("LSGG LINE_R2 XXXXX LINE_L2 DEL");
  assert.equal(unit.pad(), "NOT IN DATA BASE");
  await unit.type("LINE_L2");
  assert.equal(unit.pad(), "NOT IN DATA BASE", "a key waits until the message is read");
  await unit.type("CLR");
  assert.equal(unit.pad(), "XXXXX");
});

test("place, bearing and distance; two bearings; latitude and longitude", async () => {
  const unit = world();
  await unit.type("LSGG LINE_R2 FRI/090/10 LINE_L2 FRI/360/WIL/270 LINE_L3 NEXT N4630.0E00700.0 LINE_L1");
  assert.equal(unit.legs(), "LSZB *RI01 *RI02 *WW01");
  const [, one, two, three] = unit.brain.plan.legs, fri = { lat: 46.78, lon: 7.22 }, wil = { lat: 47.18, lon: 7.91 };
  // bearings are magnetic: three degrees to the east there
  assert.ok(Math.abs(course(fri, one.at!).bearing - 93) < 0.1 && Math.abs(course(fri, one.at!).distance - 10) < 0.01);
  assert.ok(Math.abs(course(fri, two.at!).bearing - 3) < 0.1 && Math.abs(course(wil, two.at!).bearing - 273) < 0.1);
  assert.deepEqual(three.at, { lat: 46.5, lon: 7 });
});

test("DEL takes a place out, and a place farther on takes the way between with it", async () => {
  const unit = world();
  await unit.type("LSGG LINE_R2 FRI LINE_L2 Z55.SPR LINE_L3 NEXT NEXT LSGG LINE_L1 FPL DEL LINE_L3");
  assert.equal(unit.legs(), "LSZB FRI MILPA LAUSA SPR LSGG");
  assert.equal(unit.brain.plan.legs[2].via, undefined, "the airway starts elsewhere now");
  await unit.type("LAUSA LINE_L3");
  assert.equal(unit.legs(), "LSZB FRI LAUSA SPR LSGG");
  await unit.type("WIL LINE_L2");
  assert.equal(unit.legs(), "LSZB WIL FRI LAUSA SPR LSGG");
  await unit.type("DEL LINE_L1");
  assert.equal(unit.legs(), "", "without its origin the plan is empty");
});

test("a gap between procedure and route stays until it is closed", async () => {
  const unit = world(), make = "LSGG LINE_R2 ROMOM LINE_L2 LSGG LINE_L3 LINE_L4 LINE_L1 LINE_L2 LINE_L1 LINE_R4";
  await unit.type(make);
  assert.equal(unit.legs(), "LSZB SIDRW BEXIT | ROMOM LSGG");
  assert.equal(unit.lines()[6], "BEXIT    ----Z ---/7000A");
  await unit.type("NEXT");
  assert.deepEqual(unit.lines().slice(1, 3), [" DISCONTINUITY", "-----"]);
  await unit.type("DEL LINE_L1");
  assert.equal(unit.legs(), "LSZB SIDRW BEXIT ROMOM LSGG");
  const other = world();
  await other.type(make + " NEXT FRI LINE_L1");
  assert.equal(other.legs(), "LSZB SIDRW BEXIT FRI ROMOM LSGG");
});

test("limits are typed at the right and shown", async () => {
  const unit = world();
  await unit.type("LSGG LINE_R2 FRI LINE_L2 120/7000A LINE_R2");
  assert.equal(unit.lines()[4], "FRI      ----Z 120/7000A");
  await unit.type("/FL180 LINE_R2");
  assert.equal(unit.lines()[4], "FRI      ----Z 120/FL180");
  await unit.type("DEL LINE_R2");
  assert.equal(unit.lines()[4], "FRI      ----Z ---/-----");
  await unit.type("99999 LINE_R2");
  assert.equal(unit.pad(), "INVALID ENTRY");
  assert.deepEqual(["120/", "5000", "/5000B", "FL180", "120/5000A", "", "/", "FL18", "12", "400/"].map(limits), [
    { speed: 120 }, { feet: 5000, limit: "at" }, { feet: 5000, limit: "below" }, { feet: 18000, limit: "at" },
    { feet: 5000, limit: "above", speed: 120 }, undefined, undefined, undefined, undefined, undefined]);
});

test("the alternate has its line, and near the destination the way there", async () => {
  const unit = world();
  await unit.type("LSGG LINE_R2 LSGG LINE_L2 LFLL LINE_L3");
  assert.deepEqual(unit.lines().slice(5, 7), [" ALTERNATE   SAVE FPL AS", "LFLL          ----------"]);
  unit.now({ ...AIR, lat: 46.4, lon: 6.4 });
  await unit.step();
  assert.match(unit.lines()[6], /ALTERNATE\u25b6$/);
  await unit.type("LINE_R3");
  assert.equal(unit.legs(), "LSZB LSGG LFLL");
  assert.deepEqual([unit.active(), unit.brain.plan.destination?.ident], ["LSGG", "LFLL"]);
});

test("in the air what is behind stays, and another active leg waits for a yes", async () => {
  const unit = world();
  await unit.type("LSGG LINE_R2 FRI LINE_L2 SPR LINE_L3 NEXT LSGG LINE_L1 FPL");
  unit.now(AIR);
  await unit.type("WIL LINE_L1");
  assert.equal(unit.pad(), "INVALID ENTRY");
  await unit.type("CLR CLR CLR CLR DEL LINE_L1");
  assert.equal(unit.pad(), "INVALID DELETE");
  await unit.type("CLR CLR DEL LINE_L2");
  assert.equal(unit.legs(), "LSZB FRI SPR LSGG", "nothing before the yes");
  assert.equal(unit.lines()[3], "   CHANGE ACTIVE LEG?");
  await unit.type("LINE_L4 DEL LINE_L2 LINE_R4");
  assert.deepEqual([unit.legs(), unit.active()], ["LSZB SPR LSGG", "SPR"]);
  // a place behind the active one needs no yes, and leaving the question means no
  await unit.type("DEL LINE_L3");
  assert.equal(unit.legs(), "LSZB SPR");
  await unit.type("DEL LINE_L2 PROG FPL");
  assert.equal(unit.legs(), "LSZB SPR");
});

test("a plan holds a hundred places", async () => {
  const unit = world();
  await unit.step();
  const legs = unit.brain.plan.legs, one = (i: number) => ({ part: "enroute" as const, ident: "P" + i,
    at: { lat: 46, lon: i / 100 }, icao: { type: "W", region: "LS", airport: "", ident: "P" + i } });
  await unit.brain.attempt(async () => ({ ...unit.brain.plan,
    legs: [...legs, ...Array.from({ length: MOST - 1 }, (_, i) => one(i))] }));
  assert.equal(await unit.brain.enter(3, "FRI"), "FLIGHT PLAN FULL");
});

test("the forms of an entry", () => {
  assert.deepEqual(parse("J102.ALS"), { kind: "airway", name: "J102", end: "ALS" });
  assert.deepEqual(parse("ALS/123/45.5"), { kind: "bearing", ident: "ALS", bearing: 123, miles: 45.5 });
  assert.deepEqual(parse("ALS/123/FRI/045"), { kind: "cross", idents: ["ALS", "FRI"], bearings: [123, 45] });
  assert.deepEqual(parse("S1030.5W00015.0"), { kind: "spot", spot: { lat: -10.508333333333333, lon: -0.25 } });
  for (const bad of ["", "ALS/", "ALS/12", "ALS/1/0", "TOOLONG", "ALS/1/2/3/4", "N9130.0E00000.0", ".ALS"]) {
    assert.equal(parse(bad), undefined, bad);
  }
});
