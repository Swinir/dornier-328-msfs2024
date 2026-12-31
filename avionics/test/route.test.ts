/** The flight plan from the simulator: which source is asked, and what its answer becomes. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { Facilities, type Icao, keyOf } from "../src/kit/facilities.ts";
import { planned, resolve } from "../src/kit/planned.ts";
import { type Asked, read, Route } from "../src/kit/route.ts";
import { AIRPORTS, icao, PLAN, WAYPOINTS } from "./plan_2024.ts";

const wait = (milliseconds = 1) => new Promise(done => setTimeout(done, milliseconds));
const TWO = [{ ident: "A", lat: 1, lon: 2 }, { ident: "B", lat: 2, lon: 2 }];
const source = (number: number, ask: Asked["ask"]): Asked => ({ number, name: "S" + number, ask });

test("a flight plan of the old call becomes a list of places", () => {
  assert.deepEqual(read({ waypoints: [{ ident: "LSZB", lla: { lat: 46.9, long: 7.5 } }, { ident: "BAD" },
    { icao: "V LS   FRI   ", lla: { lat: 46.8, long: 7.2 } }] }),
  [{ ident: "LSZB", lat: 46.9, lon: 7.5 }, { ident: "FRI", lat: 46.8, lon: 7.2 }]);
  for (const odd of [undefined, null, 3, {}, { waypoints: 1 }]) assert.deepEqual(read(odd), []);
});

test("the route is asked for again after five seconds, and a failure empties it", async () => {
  let calls = 0;
  const route = new Route([source(1, async () => {
    if (++calls > 1) throw new Error("gone");
    return TWO;
  })]);
  route.update(0.1);
  await wait();
  assert.equal(route.update(1).length, 2);
  assert.deepEqual([calls, route.source, route.name], [1, 1, "S1"]);
  route.update(5);
  await wait();
  assert.deepEqual([calls, route.update(0), route.source, route.name], [2, [], 0, "none"]);
});

test("the second source is asked when the first one throws, refuses, is silent or has too few places", async () => {
  const bad: Asked["ask"][] = [() => { throw new Error("no such listener"); }, () => Promise.reject(new Error("no")),
    () => new Promise(() => {}), async () => [], async () => TWO.slice(1), async () => undefined as any];
  for (const ask of bad) {
    const route = new Route([source(1, ask), source(2, async () => TWO)], 0.005);
    route.update(1);
    await wait(30);
    assert.deepEqual([route.fixes.length, route.source], [2, 2], String(ask));
  }
  const both = new Route([source(1, async () => TWO), source(2, async () => { throw new Error("not asked"); })]);
  both.update(1);
  await wait();
  assert.equal(both.source, 1);
});

/** The simulator's listener: it answers with an event, and first with a place that nobody asked for. */
function world(heard: string[] = []) {
  const events: Record<string, (place: any) => void> = {};
  return {
    on: (name: string, then: (place: any) => void) => { events[name] = then; },
    call: async (name: string, asked: Icao) => {
      heard.push(`${name} ${asked.ident}`);
      const airport = name === "LOAD_AIRPORT_FROM_STRUCT", place = (airport ? AIRPORTS : WAYPOINTS)[asked.ident];
      events.SendIntersection({ icaoStruct: icao("W", "OTHER"), lat: 1, lon: 1 });
      if (place) setTimeout(() => events[airport ? "SendAirport" : "SendIntersection"](place), 0);
      return !!place;
    },
  };
}
const facilities = (heard?: string[]) => new Facilities(async () => world(heard) as any, 5);

test("places are loaded once, and one that is not there is undefined", async () => {
  const heard: string[] = [], from = facilities(heard);
  const [one, again] = await Promise.all([from.load(icao("W", "GIPNO")), from.load(icao("W", "GIPNO"))]);
  assert.deepEqual([one.lat, again === one, heard], [47.2, true, ["LOAD_INTERSECTION_FROM_STRUCT GIPNO"]]);
  assert.equal(await from.load(icao("W", "NOWHERE")), undefined);
  assert.equal(await from.load(undefined), undefined);
  assert.equal(keyOf({ type: "A", region: "LS", airport: "", ident: "LSZB" }), keyOf(icao("A", "LSZB")));
  // the 2020 simulator has no such call
  const old = new Facilities(async () => { throw new Error("no listener"); }, 1);
  assert.equal(await old.load(icao("W", "GIPNO")), undefined);
  const silent = new Facilities(async () => ({ on: () => {}, call: async () => true }) as any, 1);
  assert.equal(await silent.load(icao("W", "GIPNO")), undefined);
});

test("a route of the 2024 simulator becomes places: procedures, an airway, own places, an approach", async () => {
  const { fixes, whole } = await resolve(PLAN, facilities());
  assert.deepEqual(fixes.map(fix => fix.ident),
    ["LSZB", "SIDRW", "SIDEND", "AWY1", "AWY2", "AWY3", "MINE", "GIPNO", "STARIN", "IAF", "FAF", "LSGG"]);
  assert.equal(whole, true);
  const by = Object.fromEntries(fixes.map(fix => [fix.ident, fix]));
  assert.deepEqual([by.SIDEND.feet, by.SIDEND.limit, by.FAF.feet, by.FAF.limit], [7000, "above", 4000, "at"]);
  assert.deepEqual([by.AWY3.feet, by.MINE.lat, by.GIPNO.feet], [18000, 47.1, undefined]);
});

test("a place given by bearing and distance, and an airway against its direction", async () => {
  const { fixes } = await resolve({ enroute: [{ fixIcao: icao("W", "AWY3"), via: "" },
    { fixIcao: icao("W", "AWY1"), via: "Z1" },
    { fixIcao: icao("U", "PBD"), hasPointBearingDistance: true, referenceIcao: icao("W", "AWY1"), bearing: 0,
      distance: 60 }] }, facilities());
  assert.deepEqual(fixes.map(fix => fix.ident), ["AWY3", "AWY2", "AWY1", "PBD"]);
  assert.ok(Math.abs(fixes[3].lat - fixes[2].lat - 1) < 1e-6);
});

test("nothing that the simulator may answer throws", async () => {
  const from = facilities();
  const odd: any[] = [undefined, null, 3, "", {}, { enroute: 3 }, { enroute: [null, {}, { fixIcao: {} }] },
    { departureAirport: icao("A", "NONE"), departure: "X" }, { ...PLAN, approach: null, departureRunway: null },
    { ...PLAN, enroute: [{ hasLatLon: true }, { hasPointBearingDistance: true },
      { via: "Z1", fixIcao: icao("W", "NO") }] }];
  for (const one of odd) assert.ok(Array.isArray((await resolve(one, from)).fixes), JSON.stringify(one));
  assert.equal((await resolve(odd[7], from)).whole, false);
});

test("the places are looked up again only when the route changes or one was missing", async () => {
  const heard: string[] = [];
  let route: any = PLAN;
  const count = { load: (one: Icao) => { heard.push(one.ident); return from.load(one); } }, from = facilities();
  const ask = planned(async () => route, count as any);
  const first = await ask(), looked = heard.length;
  assert.equal(await ask(), first);
  assert.equal(heard.length, looked);
  route = { enroute: [{ fixIcao: icao("W", "GIPNO") }, { fixIcao: icao("W", "NOWHERE") }] };
  assert.equal((await ask()).length, 1);
  await ask();
  assert.equal(heard.length, looked + 4);
});
