/** The link to the simulator, with a made-up simulator round it. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { display } from "../src/kit/display.ts";
import { pack } from "../src/kit/flown.ts";
import { GUIDES, guided } from "../src/kit/supply.ts";
import { fake } from "./fake.ts";
import { come, world as made } from "./terrain_world.ts";

const world: Record<string, unknown> = { "L:DO328_SYSTEMS_STEPS": 9, "L:DO328_DC_ESS_VOLTS": 28, SPEED: 100,
  "L:DO328_FUEL": 70, "TANK:1": 20, "TANK:2": 30 };
const sent: unknown[] = [];
let Made: any;
class BaseInstrument {
  urlConfig = { index: 2 };
  Update() {}
  canvas = Object.assign(fake(), { width: 100, height: 50 });
  style = { opacity: "" };
  querySelector() {
    const { pen, calls } = this.canvas;
    return { width: 100, height: 50, style: this.style, getContext: () => Object.assign((pen as any).on, { calls }) };
  }
}
Object.assign(globalThis, {
  BaseInstrument, registerInstrument: (_tag: string, made: unknown) => { Made = made; },
  SimVar: { GetSimVarValue: (name: string) => world[name], SetSimVarValue: (...all: unknown[]) => { sent.push(all); } },
});
const { brightness, clean, hearToga, register } = await import("../src/kit/sim.ts");

test("the player's key for take-off power counts as a press of the go-around button", async () => {
  const heard: ((key: string) => void)[] = [], called: unknown[] = [];
  Object.assign(globalThis, {
    RegisterViewListener: (_name: string, ready: () => void) => { ready(); return {}; },
    Coherent: {
      on: (_name: string, one: (key: string) => void) => { heard.push(one); },
      call: async (...all: unknown[]) => { called.push(all); },
    },
  });
  await hearToga();
  assert.deepEqual(called, [["INTERCEPT_KEY_EVENT", "AUTO_THROTTLE_TO_GA", 0]]);
  world["L:DO328_GA_PRESSED"] = 4;
  heard[0]("AUTO_THROTTLE_TO_GA");
  heard[0]("GEAR_TOGGLE");
  assert.deepEqual(sent.splice(0), [["L:DO328_GA_PRESSED", "number", 5]]);
  for (const name of ["RegisterViewListener", "Coherent"]) delete (globalThis as Record<string, unknown>)[name];
});

test("values that are not there count as nothing", () => {
  assert.deepEqual([clean(undefined, "feet"), clean(null, "string"), clean(true, "bool"), clean(NaN, "feet")],
    [0, "", 1, 0]);
});

test("a picture is bright in the sun and dim at night, and its knob works in both", () => {
  assert.equal(brightness(100, 1), 1);
  assert.ok(brightness(50, 1) > 0.7 && brightness(50, 0) < 0.3);
  assert.ok(brightness(100, 0) > brightness(50, 0) && brightness(0, 0) > 0);
  assert.equal(brightness(50, 7), brightness(50, 1), "the sensor tells 0 to 1 only");
});

test("a screen reads, remembers, sends and goes dark without supply", () => {
  const seen: unknown[] = [], fuels: unknown[] = [], styles: string[] = [];
  register("test", { test: (side: number) => display({
    width: 100, height: 50, rate: 1e6, samples: { one: { speed: 1, fuel: 1 } },
    sources: {
      speed: ["SPEED", "knots"], fuel: ["L:DO328_FUEL", "number", [["TANK:1", "pounds"], ["TANK:2", "pounds"]]],
    },
    power: ["ESS:A11", "supply"],
    start: () => ({ steps: 0 }),
    step: (now, memory) => ({ side, speed: now.speed, fuel: now.fuel, steps: ++memory.steps,
      send: memory.steps === 2 ? [["K:X", "number", 3]] as const : [] }),
    draw: (_pen, picture) => { fuels.push(picture.fuel); seen.push([picture.side, picture.speed, picture.steps]); },
  }) });
  const screen = new Made(), wait = () => { const until = Date.now() + 2; while (Date.now() < until); };
  assert.equal(screen.templateID, "DO328_TEST");
  for (const volts of [28, 14.1, 3, 28]) {
    world["L:DO328_DC_ESS_VOLTS"] = volts;
    wait();
    screen.Update();
    styles.push(screen.style.opacity);
  }
  assert.deepEqual(seen, [[2, 100, 1], [2, 100, 2], [2, 100, 1]]);
  assert.deepEqual(sent, [["K:X", "number", 3]]);
  assert.deepEqual(fuels, [70, 70, 70]);
  // without our systems the simulator's own values stand in, added up
  Object.assign(world, { "L:DO328_SYSTEMS_STEPS": 0, "CIRCUIT GENERAL PANEL ON": 1 });
  wait();
  screen.Update();
  assert.equal(fuels.pop(), 50);
  // the guidance has a switch of its own: our systems run without it until it is linked to the simulator
  const bugs: unknown[] = [];
  Object.assign(world, { "L:DO328_SYSTEMS_STEPS": 9, "L:DO328_HDG_BUG_L": 45, "HEADING LOCK": 270 });
  register("bug", { bug: () => display({
    width: 100, height: 50, rate: 1e6, samples: { one: { bug: 1 } }, start: () => 0, draw: () => {},
    sources: { bug: guided("HDG_BUG_L", "HEADING LOCK", "degrees") }, step: now => { bugs.push(now.bug); },
  }) });
  const other = new Made();
  for (const runs of [undefined, 0, 1]) {
    world[GUIDES] = runs;
    wait();
    other.Update();
  }
  assert.deepEqual(bugs, [270, 270, 45]);
  styles.forEach((style, i) => assert.notEqual(style, styles[i - 1] ?? "", "each picture, a dark one too, has to show"));
});

test("a screen shows another one's picture when its knob says so, on its own supply", () => {
  const seen: string[] = [];
  sent.length = 0;
  const made = (name: string, supply: string, stands?: any) => (side: number) => display({
    width: 100, height: 50, rate: 1e6, samples: { one: {} }, sources: {}, power: [supply, "supply"], stands,
    start: () => ({ steps: 0 }),
    step: (_now, memory) => ({ words: name + side + ++memory.steps, send: [["K:" + name, "number", 1]] as const }),
    draw: (_pen, picture) => { seen.push(picture.words); },
  });
  register("map", { map: made("map", "ESS:A12", { variable: "L:DO328_SOURCE", places: { 0: ["speed", 1] } }),
    speed: made("speed", "BUS_2:A27") });
  const screen = new Made(), wait = () => { const until = Date.now() + 2; while (Date.now() < until); };
  Object.assign(world, { "L:DO328_SYSTEMS_STEPS": 9, "L:DO328_DC_ESS_VOLTS": 28, "L:DO328_DC_BUS_2_VOLTS": 28 });
  for (const [place, volts] of [[1, 28], [0, 28], [0, 0], [1, 28]]) {
    Object.assign(world, { "L:DO328_SOURCE": place, "L:DO328_DC_BUS_2_VOLTS": volts });
    wait();
    screen.Update();
  }
  assert.deepEqual(seen, ["map21", "speed11", "speed12", "map21"]);
  assert.deepEqual(sent.map((one: any) => one[0]), ["K:map", "K:speed", "K:map"]);
  // the panel with the knobs has failed: they do nothing
  Object.assign(world, { "L:DO328_SOURCE": 0, "L:DO328_DC_BUS_2_VOLTS": 28, "L:DO328_FAIL_REV_CTRL": 1 });
  wait();
  screen.Update();
  assert.equal(seen.pop(), "map22");
  delete world["L:DO328_FAIL_REV_CTRL"];
});

test("supplies and failures are read twice in a second, the rest with each picture", async () => {
  const seen: unknown[] = [];
  register("slow", { slow: () => display({
    width: 100, height: 50, rate: 1e6, samples: { one: { fed: 1, fail: 0, speed: 0 } }, start: () => 0, draw: () => {},
    sources: { fed: ["ESS:A15", "supply"], fail: ["L:DO328_FAIL_ADC_1", "number"], speed: ["SPEED", "knots"] },
    step: now => { seen.push([now.fed, now.fail, now.speed]); },
  }) });
  const screen = new Made(), wait = (time: number) => new Promise(done => setTimeout(done, time));
  Object.assign(world, { "L:DO328_SYSTEMS_STEPS": 9, "L:DO328_DC_ESS_VOLTS": 28, "L:DO328_FAIL_ADC_1": 0, SPEED: 100 });
  screen.Update();
  Object.assign(world, { "L:DO328_DC_ESS_VOLTS": 0, "L:DO328_FAIL_ADC_1": 1, SPEED: 101 });
  await wait(20);
  screen.Update();
  await wait(550);
  screen.Update();
  assert.deepEqual(seen, [[1, 0, 100], [1, 0, 101], [0, 1, 101]]);
  world["L:DO328_DC_ESS_VOLTS"] = 28;
});

test("the plan of the flight management unit goes before the simulator's, and its active leg while it leads", () => {
  const seen: any[] = [], sources = { route: ["", "route"], id: ["GPS WP NEXT ID", "string"],
    distance: ["GPS WP DISTANCE", "nautical miles"] } as const;
  const made = (dark: object) => () => display({ width: 100, height: 50, rate: 1e6, start: () => 0, draw: () => {},
    samples: { one: { route: [], id: "", distance: 0 } }, sources, ...dark,
    step: ({ route, id, distance }) => { seen.push([route.map(one => one.ident), id, distance]); } });
  Object.assign(world, { "GPS WP NEXT ID": "SIM", "GPS WP DISTANCE": 9, "L:DO328_FMS_DIST": 4,
    "L:DO328_FMS_NEXT": pack("FRI") });
  const run = (dark: object) => {
    register("led", { led: made(dark) });
    const until = Date.now() + 2;
    while (Date.now() < until);
    new Made().Update();
    return seen.pop();
  };
  assert.deepEqual(run({}), [[], "SIM", 9]);
  Object.assign(world, { "L:DO328_FMS_PLAN": 1, "L:DO328_FMS_COUNT": 2, "L:DO328_FMS_NAME_0": pack("LSZB"),
    "L:DO328_FMS_NAME_1": pack("FRI") });
  assert.deepEqual(run({}), [["LSZB", "FRI"], "SIM", 9], "the simulator's GPS flies the same plan");
  world["L:DO328_FMS_LEADS"] = 1;
  assert.deepEqual(run({}), [["LSZB", "FRI"], "FRI", 4]);
  // the unit itself reads the simulator, or it would follow its own tail
  assert.deepEqual(run({ dark: () => [] }), [[], "SIM", 9]);
  Object.assign(world, { "L:DO328_FMS_PLAN": 0, "L:DO328_FMS_LEADS": 0 });
});

test("a screen says which source gave its flight plan, and missing listeners do not stop it", async () => {
  const seen: number[] = [], wait = (time: number) => new Promise(done => setTimeout(done, time));
  register("plan", { plan: () => display({
    width: 100, height: 50, rate: 1e6, samples: { one: { route: [] } }, sources: { route: ["", "route"] },
    start: () => 0, draw: () => {}, step: now => { seen.push(now.route.length); },
  }) });
  sent.length = 0;
  const lines: string[] = [], { info } = console;
  console.info = (line: string) => { lines.push(line); };
  try {
    const old = new Made();                                 // RegisterViewListener is not there at all
    for (let i = 0; i < 3; i++) { await wait(3); old.Update(); }
    assert.deepEqual(sent,
      [["L:DO328_ROUTE_SOURCE_PLAN_2", "number", 0], ["L:DO328_ROUTE_PLACES_PLAN_2", "number", 0]]);
    const made: string[] = [];
    Object.assign(globalThis, { RegisterViewListener: (name: string, ready?: () => void) => {
      made.push(name);
      ready?.();
      return { on: () => {}, call: async (asked: string) => {
        if (asked === "GET_EFB_ROUTE") throw new Error("not in this simulator");
        return { waypoints: [1, 2, 3].map(lat => ({ ident: "P" + lat, lla: { lat, long: 7 } })) };
      } };
    } });
    const now = new Made();
    for (let i = 0; i < 15; i++) { await wait(3); now.Update(); }
    assert.deepEqual([seen.at(-1), made], [3, ["JS_LISTENER_PLANNEDROUTE", "JS_LISTENER_FLIGHTPLAN"]]);
    assert.deepEqual(sent.slice(-2),
      [["L:DO328_ROUTE_SOURCE_PLAN_2", "number", 2], ["L:DO328_ROUTE_PLACES_PLAN_2", "number", 3]]);
    assert.equal(lines.at(-1), "DO328 PLAN_2 flight plan: GET_FLIGHTPLAN, 3 places");
  } finally {
    console.info = info;
  }
});

test("a radar picture is our own canvas where the terrain is there, beside the screen's canvas", async () => {
  const files = made([[0, 0]], () => [0, 1]), asked: string[] = [], added: any[] = [];
  class Request {
    responseType = "";
    response?: ArrayBuffer;
    onload = () => {};
    onerror = () => {};
    private url = "";
    open(_how: string, url: string) { this.url = url; }
    send() {
      asked.push(this.url);
      void files.load(this.url.split("/").pop()!).then(data => {
        this.response = new Uint8Array(data).buffer;
        this.onload();
      }, () => this.onerror());
    }
  }
  let filled = 0;
  const sheet = { width: 0, height: 0, className: "", style: {} as Record<string, string>,
    getContext: () => ({ clearRect() {}, beginPath() {}, closePath() {}, arc() {}, fill() { filled++; } }) };
  Object.assign(globalThis, { XMLHttpRequest: Request, document: { createElement: () => sheet },
    Coherent: { call: () => assert.fail("the simulator's map is not needed") } });
  const beam = { ground: true, x: 50, y: 40, radius: 20, miles: 10, open: 60, gain: undefined, lat: 1.5, lon: 1.5,
    heading: 0, tilt: -5, altitude: 10000 };
  register("scope", { scope: () => display({
    width: 100, height: 50, rate: 1e6, samples: { one: {} }, sources: {}, start: () => 0, draw: () => {},
    step: () => ({ under: beam }),
  }) });
  const screen = new Made(), find = screen.querySelector.bind(screen), wanted: string[] = [];
  screen.querySelector = (what: string) => {
    wanted.push(what);
    return Object.assign(find(), { parentNode: { insertBefore: (one: unknown) => { added.push(one); return one; } } });
  };
  for (let i = 0; i < 12; i++) {
    const until = Date.now() + 60;                          // long enough for the antenna to pass a line
    while (Date.now() < until);
    screen.Update();
    await come();
  }
  assert.deepEqual([added, sheet.className, sheet.style.left], [[sheet], "radar", "30%"]);
  assert.equal(asked[0], "/Pages/VCockpit/Instruments/Do328/terrain/index.json");
  assert.equal(wanted[0], "canvas:not(.radar)");
  assert.ok(asked.includes("/Pages/VCockpit/Instruments/Do328/terrain/N00E000.bin"), asked.join());
  assert.ok(filled > 0, "lines are painted");
  for (const name of ["XMLHttpRequest", "document", "Coherent"]) delete (globalThis as Record<string, unknown>)[name];
});
