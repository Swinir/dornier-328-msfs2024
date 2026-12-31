/** The computer behind the unit: whose plan counts, which leg is flown, and what the other screens read. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { beyond, course } from "../src/kit/geo.ts";
import { Flown, LEADS, LED, leads, pack, PLAN, unpack } from "../src/kit/flown.ts";
import type { Listener } from "../src/kit/facilities.ts";
import { fullScale } from "../src/small/fms_steer.ts";
import { icao } from "../src/small/fms_paper.ts";
import { Planned, type Tablet } from "../src/small/fms_tablet.ts";
import { GROUND, settle, world } from "./fms_world.ts";

const NONE = icao("", "");
const ROUTE = {
  departureAirport: icao("A", "LSZB"), departureRunway: { number: "14", designator: "" }, departure: "BERN1A",
  departureTransition: "FRI", destinationAirport: icao("A", "LSGG"), destinationRunway: { number: "22",
    designator: "" },
  arrival: "SPR1R", arrivalTransition: "", approachTransition: "LAKE1",
  approach: { type: "ILS", runway: { number: "22", designator: "" }, suffix: "" }, enroute: [
    { fixIcao: icao("V", "FRI"), via: "" },
    { fixIcao: icao("V", "SPR"), via: "Z55", altitude: { altitude: 180, isFlightLevel: true } }],
};
const WHOLE = "LSZB SIDRW BEXIT FRI ROMOM MILPA LAUSA SPR LAKE1 GG512 GG505 RW22";
/** A tablet with a route in it; `push` is its button "to the avionics". */
function tablet(route: unknown = null) {
  const one = { route, pushed: undefined as unknown, update() {}, answers: [] as any[], ask: false,
    sent() { const { pushed } = one; one.pushed = undefined; return pushed; },
    answer(made: () => object | undefined) { if (one.ask) one.answers.push(made()); one.ask = false; } };
  return one satisfies Tablet & object;
}

test("the route of the tablet becomes the plan, with its airways and procedures", async () => {
  const unit = world(GROUND, tablet(ROUTE));
  await unit.step();
  await unit.step();
  assert.equal(unit.legs(), WHOLE);
  const { plan } = unit.brain, spr = plan.legs.find(leg => leg.ident === "SPR")!;
  assert.deepEqual([plan.departure?.name, plan.departure?.transition, plan.arrival?.name, plan.approach?.name,
    spr.feet],
    ["BERN1A", "FRI", "SPR1R", "ILS 22", 18000]);
});

test("a changed route replaces an untouched plan only; one that the pilot sends always counts", async () => {
  const source = tablet({ ...ROUTE, enroute: [] }), unit = world(GROUND, source);
  const run = async () => { await unit.step(); await unit.step(); };
  await run();
  source.route = ROUTE;
  await run();
  assert.equal(unit.legs(), WHOLE);
  await unit.type("DEL LINE_L3");
  const mine = unit.legs();
  assert.notEqual(mine, WHOLE);
  source.route = { ...ROUTE, arrival: "" };
  await run();
  assert.equal(unit.legs(), mine);
  source.pushed = ROUTE;
  await run();
  assert.equal(unit.legs(), WHOLE);
  // and the tablet can ask for ours, which gives the same plan again
  source.ask = true;
  await unit.step();
  const back = world(GROUND, tablet(source.answers[0]));
  await back.step();
  await back.step();
  assert.equal(back.legs(), WHOLE);
  assert.equal(back.brain.plan.approach?.name, "ILS 22");
});

test("the pilot's own places and coordinates of a route, and one that is not in the navigation data", async () => {
  const enroute = [{ fixIcao: NONE, name: "Lake 1!", hasLatLon: true, lat: 46.7, lon: 7 },
    { fixIcao: NONE, name: "", hasPointBearingDistance: true, referenceIcao: icao("V", "FRI"), bearing: 90,
      distance: 10 },
    { fixIcao: icao("W", "LOST"), via: "" }];
  const unit = world(GROUND, tablet({ departureAirport: icao("A", "LSZB"), destinationAirport: icao("A", "LSGG"),
    enroute }));
  for (let i = 0; i < 6; i++) await unit.step();
  assert.equal(unit.legs(), "LSZB LAKE1 FRI LSGG");
});

test("in the air a new route is caught at the leg nearest to the aircraft", async () => {
  const unit = world({ ...GROUND, ground: 0, speed: 250, course: 240, magvar: 3, lat: 46.62, lon: 6.85 },
    tablet(ROUTE));
  await unit.step();
  await unit.step();
  assert.equal(unit.active(), "MILPA");
});

test("while the simulator's GPS flies the same plan it says where we are; after an entry the unit leads", async () => {
  const route = [{ ident: "LSZB", lat: 46.91, lon: 7.5 }, { ident: "FRI", lat: 46.78, lon: 7.22 },
    { ident: "SPR", lat: 46.47, lon: 6.45 }, { ident: "LSGG", lat: 46.24, lon: 6.11 }];
  const unit = world({ ...GROUND, ground: 0, speed: 250, route, plan: 1, index: 2, next: "SPR", previous: "FRI",
    distance: 20, track: 236, lat: 46.6, lon: 6.8 });
  await unit.step();
  assert.deepEqual([unit.legs(), unit.active(), unit.sent(LEADS)], ["LSZB FRI SPR LSGG", "SPR", 0]);
  assert.ok(unit.sent(PLAN)! > 0);
  await unit.type("/9000 LINE_R3 NEXT LFLL LINE_L1");
  assert.equal(unit.brain.plan.alternate?.ident, "LFLL");
  assert.equal(unit.sent(LEADS), 0, "a height and an alternate change no leg");
  await unit.type("FPL MILPA LINE_L3");
  assert.deepEqual([unit.legs(), unit.sent(LEADS)], ["LSZB FRI SPR MILPA LSGG", 1]);
  // the simulator goes on with its own plan: ours no longer follows
  unit.now({ next: "LSGG", previous: "SPR", index: 3 });
  await unit.step();
  assert.equal(unit.active(), "SPR");
});

test("the next leg is taken before the place by as much as the turn needs, and only in the air", async () => {
  const unit = world();
  await unit.type("LSGG LINE_R2 FRI LINE_L2 PASSY LINE_L3 NEXT LSGG LINE_L1");
  const fri = { lat: 46.78, lon: 7.22 }, back = course(fri, { lat: 46.91, lon: 7.5 }).bearing;
  const near = (miles: number, more: object = {}) =>
    unit.now({ ...beyond(fri, back, miles), ground: 0, speed: 250, course: 233, ...more });
  near(0.2, { ground: 1, speed: 20 });
  await unit.step();
  assert.equal(unit.active(), "FRI");
  near(1);
  await unit.step();
  assert.equal(unit.active(), "FRI");
  near(0.02);
  await unit.step();
  assert.equal(unit.active(), "PASSY");
  // over the end the plan stays at its last place
  unit.now({ lat: 46.0, lon: 5.0 });
  for (let i = 0; i < 5; i++) await unit.step();
  assert.equal(unit.active(), "LSGG");
});

test("what the other screens read: the list, the active leg and the needle", async () => {
  const unit = world();
  const ask = (name: string) => unit.sent(name) ?? 0, flown = new Flown();
  await unit.step();
  assert.equal(flown.read(ask), undefined, "one airport is no plan");
  await unit.type("LSGG LINE_R2 FRI LINE_L2 SPR LINE_L3 /9000A LINE_R3 NEXT LSGG LINE_L1");
  unit.now({ ground: 0, speed: 240, lat: 46.86, lon: 7.35, magvar: 3 });
  await unit.step();
  const list = flown.read(ask)!;
  assert.deepEqual(list.map(one => one.ident), ["LSZB", "FRI", "SPR", "LSGG"]);
  assert.deepEqual(list[2], { ident: "SPR", lat: 46.47, lon: 6.45, feet: 9000, limit: "above" });
  assert.ok(leads(ask));
  const value = (name: string) => ask(LED[name]);
  assert.equal(unpack(value("GPS WP NEXT ID")), "FRI");
  const { bearing, distance } = course({ lat: 46.86, lon: 7.35 }, { lat: 46.78, lon: 7.22 });
  assert.ok(Math.abs(value("GPS WP DISTANCE") - distance) < 0.01);
  assert.ok(Math.abs(value("GPS WP BEARING") - (bearing - 3)) < 0.1);
  assert.ok(Math.abs(value("GPS WP ETE") - distance / 240 * 3600) < 1);
  // north of a leg to the south-west is to its right: the needle goes to the left
  unit.now({ lat: 46.88 });
  await unit.step();
  assert.ok(value("GPS WP CROSS TRK") > 0.5 && value("GPS CDI NEEDLE") < -50);
  await unit.type("DEL LINE_L1");
  assert.deepEqual([fullScale(100, 100), fullScale(25, 100), fullScale(100, 5), fullScale(5, 100)], [2, 1, 1, 0.3]);
});

test("an emptied plan takes the others back to the simulator's", async () => {
  const unit = world(), ask = (name: string) => unit.sent(name) ?? 0, flown = new Flown();
  await unit.type("LSGG LINE_R2 LSGG LINE_L2");
  assert.equal(flown.read(ask)?.length, 2);
  await unit.type("DEL LINE_L1");
  assert.deepEqual([flown.read(ask), leads(ask)], [undefined, false]);
});

test("names survive the way through a number", () => {
  for (const name of ["LSZB", "*RI01", "RW04L", "A", "", "Z9999"]) assert.equal(unpack(pack(name)), name);
  assert.equal(unpack(NaN), "");
  assert.ok(pack("999999999") < Number.MAX_SAFE_INTEGER);
});

test("the tablet's listener: its route, its two buttons, and nothing when it is not there", async () => {
  const heard: Record<string, (...all: unknown[]) => void> = {}, calls: unknown[][] = [];
  const listener: Listener = { on: (name, on) => { heard[name] = on; },
    call: async (...all) => { calls.push(all); return ROUTE; } };
  const one = new Planned(async () => listener);
  assert.equal(one.route, undefined);
  one.update(0.1);
  await settle();
  assert.equal(one.route, ROUTE);
  heard.AvionicsRouteSync("pushed");
  assert.deepEqual([one.sent(), one.sent()], ["pushed", undefined]);
  heard.AvionicsRouteRequested(7);
  one.answer(() => ({ mine: 1 }));
  await settle();
  assert.deepEqual(calls.pop(), ["REPLY_TO_AVIONICS_ROUTE_REQUEST", { mine: 1 }, 7]);
  const none = new Planned(async () => { throw new Error("no listener"); });
  none.update(0.1);
  await settle();
  assert.equal(none.route, null);
});
