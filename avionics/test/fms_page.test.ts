/** The built page of the flight management unit, with Microsoft's framework in it, in a made-up simulator that answers
 * as the SDK of 2024 describes. It holds what no other test does: that the parts cut out of the framework
 * (tools/framework.mjs) are enough, and that a plan goes through its flight planner unharmed. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createContext, runInContext } from "node:vm";
import { unpack } from "../src/kit/flown.ts";
import type { Icao } from "../src/kit/facilities.ts";
import { AIRPORTS, AIRWAYS, icao, PLACES } from "../src/small/fms_paper.ts";
import { keysOf } from "../src/small/fms_sources.ts";
import { fake } from "./fake.ts";

const PAGE = new URL("../../project/PackageSources/Copys/Do328-Instruments/fms.js", import.meta.url);
const NONE = icao("", ""), METRES = 1852;

/** A place as the simulator sends it: JS_FacilityAirport, JS_FacilityVOR, JS_FacilityIntersection. */
function facility(one: any, as: string): any {
  const { icaoStruct, lat, lon } = one, base = { icaoStruct, lat, lon, icao: "", name: icaoStruct.ident };
  if (as === "SendAirport") {
    const [first, second] = one.runways.map((name: string) => Number(name.slice(2)));
    const none = { freqMHz: 0 };
    return { ...base, __Type: "JS_FacilityAirport", loadedDataFlags: 0xffff, departures: one.departures,
      arrivals: one.arrivals, approaches: one.approaches, runways: [{ designation: `${first}-${second}`,
        designatorCharPrimary: 0, designatorCharSecondary: 0, direction: one.course, length: one.length * METRES,
        latitude: lat, longitude: lon, primaryThresholdLength: 0, secondaryThresholdLength: 0, primaryElevation: 0,
        secondaryElevation: 0, primaryILSFrequency: none, secondaryILSFrequency: none }] };
  }
  if (as === "SendVor") return { ...base, __Type: "JS_FacilityVOR", magneticVariation: -3 };
  const at = (ident?: string) => PLACES.find(place => place.icaoStruct.ident === ident)?.icaoStruct ?? NONE;
  const routes = Object.entries(AIRWAYS).filter(([, all]) => all.includes(icaoStruct.ident)).map(([name, all]) => {
    const i = all.indexOf(icaoStruct.ident);
    return { name, type: 0, prevIcaoStruct: at(all[i - 1]), nextIcaoStruct: at(all[i + 1]) };
  });
  return { ...base, __Type: "JS_FacilityIntersection", routes };
}

function simulator(values: Record<string, unknown>) {
  const heard: Record<string, (...all: unknown[]) => void> = {}, wrong: unknown[] = [], lost: string[] = [];
  let time = 1e9, Made: any, sessions = 0, made = 0;
  /** Time goes on only from one picture to the next. */
  const timers = new Map<number, { at: number; done: () => void }>();
  const later = (done: () => void, wait = 0) => { timers.set(++made, { at: time + wait, done }); return made; };
  const all = [...AIRPORTS, ...PLACES], canvas = fake(), glass = { width: 800, height: 528, style: { opacity: "" },
    getContext: () => (canvas.pen as any).on };
  const find = (one: Icao) => all.find(({ icaoStruct: { type, ident } }) => type === one.type && ident === one.ident);
  const answer = async (name: string, ...given: any[]): Promise<unknown> => {
    const load = /^LOAD_(\w+)_FROM_STRUCT$/.exec(name), as: Record<string, string> = { AIRPORT: "SendAirport",
      VOR: "SendVor", NDB: "SendNdb", INTERSECTION: "SendIntersection" };
    if (load) {
      const place = find(given[0]), event = as[load[1]];
      if (place) later(() => heard[event](facility(place, event)));
      return !!place;
    }
    switch (name) {
      case "SEARCH_BY_IDENT_WITH_STRUCT":
        return all.map(one => ({ ...one.icaoStruct })).filter(one => one.ident.startsWith(given[0]));
      case "START_NEAREST_SEARCH_SESSION_WITH_STRUCT": return ++sessions;
      case "SEARCH_NEAREST":
        later(() => heard.NearestSearchCompletedWithStruct({ __Type: "JS_NearestSearchCompleted", sessionId: given[0],
          searchId: 5, added: [icao("A", "LSZB")], removed: [] }));
        return 5;
      case "GET_EFB_ROUTE": return values.route ?? null;
      case "GET_FLIGHTPLAN": return null;
    }
    lost.push(name);
    return undefined;
  };
  class BaseInstrument {
    urlConfig = { index: 1 };
    connectedCallback() {}
    Update() {}
    querySelector() { return glass; }
  }
  const world: Record<string, unknown> = {
    BaseInstrument, HTMLElement: class {}, registerInstrument: (_tag: string, made: unknown) => { Made = made; },
    Date: class extends Date { static now() { return time; } },
    setTimeout: later, clearTimeout: (one: number) => { timers.delete(one); },
    RegisterViewListener: (_name: string, ready?: () => void) => {
      if (ready) later(ready);
      return { on: (name: string, on: any) => { heard[name] = on; }, call: answer, off: () => {}, trigger: () => {} };
    },
    // from the simulator's own scripts, which its cockpit page loads before ours: avionics.js, simplane.js
    Avionics: { Utils: { DEG2RAD: Math.PI / 180, RAD2DEG: 180 / Math.PI } },
    RunwayDesignator: { RUNWAY_DESIGNATOR_NONE: 0, RUNWAY_DESIGNATOR_LEFT: 1, RUNWAY_DESIGNATOR_RIGHT: 2 },
    Coherent: { call: answer, on: () => {} }, Facilities: { getMagVar: () => 3 },
    Utils: { Clamp: (value: number, least: number, most: number) => Math.min(most, Math.max(least, value)) },
    SimVar: { GetSimVarValue: (name: string) => values[name],
      SetSimVarValue: async (name: string, _unit: string, value: number) => { values[name] = value; } },
    console: { ...console, info: () => {}, log: () => {}, warn: (...all: unknown[]) => { wrong.push(all); },
      error: (...all: unknown[]) => { wrong.push(all); } },
    requestAnimationFrame: later,
  };
  world.window = world;
  createContext(world);
  runInContext(readFileSync(PAGE, "utf8"), world, { filename: "fms.js" });
  const screen = new Made(), update = async () => {
    time += 200;
    for (const [one, { at, done }] of [...timers]) if (at <= time && timers.delete(one)) done();
    screen.Update();
    for (let i = 0; i < 3; i++) await new Promise(setImmediate);
  };
  return {
    update, wrong, lost,
    async type(words: string) {
      for (const key of keysOf(words)) {
        values["L:DO328_FMS1_" + key] = 1;
        await update();
        values["L:DO328_FMS1_" + key] = 0;
        await update();
        // a line key may ask the navigation data for one place after the other
        for (let i = 0; key.startsWith("LINE") && i < 30; i++) await update();
      }
    },
    places: () => Array.from({ length: Number(values["L:DO328_FMS_COUNT"]) }, (_, n) =>
      unpack(Number(values["L:DO328_FMS_NAME_" + n]))).join(" "),
  };
}
const VALUES = { "L:DO328_SYSTEMS_STEPS": 9, "L:DO328_DC_BUS_1_VOLTS": 28, "SIM ON GROUND": 1, MAGVAR: 3,
  "GPS POSITION LAT": 46.9, "GPS POSITION LON": 7.5 };

test("a route is entered on the page that the simulator gets", async () => {
  const values: Record<string, unknown> = { ...VALUES }, sim = simulator(values);
  for (let i = 0; i < 10; i++) await sim.update();
  await sim.type("LSGG LINE_R2 FRI LINE_L2 Z55.SPR LINE_L3 NEXT NEXT LSGG LINE_L1 FPL");
  assert.equal(sim.places(), "LSZB FRI ROMOM MILPA LAUSA SPR LSGG");
  await sim.type("LINE_L4 LINE_L1 LINE_L2 LINE_L2 LINE_R4");
  await sim.type("NEXT NEXT NEXT LINE_L4 LINE_R1 LINE_L2 LINE_L2 LINE_L2 LINE_L2 LINE_L1 LINE_R4 FPL");
  assert.equal(sim.places(), "LSZB SIDRW BEXIT FRI ROMOM MILPA LAUSA SPR LAKE1 GG512 GG505 RW22");
  assert.deepEqual([values["L:DO328_FMS_FEET_2"], values["L:DO328_FMS_LIMIT_2"], values["L:DO328_FMS_LEADS"]], [7000,
    2, 1]);
  await sim.type("FRI/090/10 LINE_L2");
  assert.equal(sim.places().split(" ")[1], "*RI01");
  await sim.type("DEL LINE_L2 DEL LINE_L1");
  assert.equal(values["L:DO328_FMS_PLAN"], 0);
  await sim.type("XXXX LINE_L1");
  assert.equal(values["L:DO328_LAMP_FMS1_MSG"], 1);
  assert.deepEqual([sim.wrong, sim.lost], [[], []]);
});

test("the route of the tablet arrives, and is followed while the unit's screen has no power", async () => {
  const values: Record<string, unknown> = { ...VALUES, route: {
    departureAirport: icao("A", "LSZB"), departureRunway: { number: "14", designator: "" }, departure: "BERN1A",
    departureTransition: "FRI", destinationAirport: icao("A", "LSGG"), approach: { type: "", runway: {}, suffix: "" },
    enroute: [{ fixIcao: icao("V", "SPR"), via: "Z55" }] } }, sim = simulator(values);
  for (let i = 0; i < 60; i++) await sim.update();
  assert.equal(sim.places(), "LSZB SIDRW BEXIT FRI ROMOM MILPA LAUSA SPR LSGG");
  Object.assign(values, { "L:DO328_DC_BUS_1_VOLTS": 0, "SIM ON GROUND": 0, "GPS GROUND SPEED": 200,
    "GPS POSITION LAT": 46.849, "GPS POSITION LON": 7.601 });
  for (let i = 0; i < 3; i++) await sim.update();
  assert.equal(unpack(Number(values["L:DO328_FMS_NEXT"])), "BEXIT");
  assert.deepEqual([sim.wrong, sim.lost], [[], []]);
});
