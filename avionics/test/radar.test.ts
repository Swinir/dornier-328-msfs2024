/** The weather radar: its words and picture on the multifunction display, and the simulator's map beneath it. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { type Beam, colour, rates, Scope } from "../src/kit/weather.ts";
import { ARC } from "../src/mfd/layout.ts";
import { pfd } from "../src/pfd/pfd.ts";
import { screen } from "./mfd_screen.ts";

const [STBY, WX, SUB] = [1, 2, 5];
const READY = 3;
/** The menu of the radar, open. */
function radar(more: Readonly<Record<string, number>> = {}) {
  const one = screen();
  one.press(2);
  return { ...one, chosen: one.memory.controls.chosen, first: (now = {}) => one.step({ ...more, ...now }).nav?.radar[0] };
}

test("the word follows what the radar's box does", () => {
  const { press, first } = radar({ ground: 0 });
  assert.deepEqual(first({ wxrState: READY }), { text: "STBY", colour: "cyan" });
  press(WX);
  for (const [wxrState, text, colour] of [[0, "WX", "amber"], [2, "FSTBY", "amber"], [READY, "WX", "cyan"],
    [4, "FAIL", "amber"]] as const) assert.deepEqual(first({ wxrState }), { text, colour });
  const seen = Array.from({ length: 8 }, () => first({ wxrState: 1 }));
  assert.deepEqual([...new Set(seen.map(one => one?.text))].sort(), ["", "WAIT"]);
  assert.ok(seen.every(one => one?.colour === "amber"));
});

test("on the ground a mode that sends blinks in amber", () => {
  const { press, first } = radar({ wxrState: READY, ground: 1 });
  press(WX);
  assert.deepEqual([...new Set(Array.from({ length: 8 }, () => first()?.text))].sort(), ["", "WX"]);
  assert.equal(first()?.colour, "amber");
});

test("TGT and RCT put the gain back to its preset one", () => {
  const { press, turn, chosen, step } = radar({});
  press(WX);
  press(3);
  turn(7);
  assert.equal(chosen.fixed, false);
  press(SUB);
  press(2);
  assert.ok(chosen.fixed && chosen.target);
  assert.equal(chosen.react, true);
  press(4);
  assert.ok(chosen.fixed && !chosen.react);
  assert.ok(step({ wxrState: READY, ground: 0 }).nav?.radar.some(one => one.text === "TGT"));
});

test("the picture is asked for only while the radar works, on the arc", () => {
  const { press, step } = radar(), now = { wxrState: READY, ground: 0, lat: 48, lon: 11, trueHeading: 90 };
  assert.equal(step(now).under, undefined);
  press(WX);
  const { under } = step(now);
  assert.deepEqual([under?.ground, under?.radius, under?.miles, under?.open, under?.gain, under?.heading],
    [false, ARC.full, 50, 60, undefined, 90]);
  assert.equal(step({ ...now, wxrState: 1 }).under, undefined);
  press(STBY);
  assert.equal(step(now).under, undefined);
  assert.equal(step(now).nav?.tested, undefined);
  press(STBY);
  assert.equal(step(now).nav?.tested?.open, 60);
});

test("the choices go to the box and to the primary display once", () => {
  const { step, press } = radar(), told = () => step().send.filter(([name]) => name.includes("WXR"));
  assert.deepEqual(told(), []);
  press(WX);
  assert.deepEqual(told(), []);                             // the press itself has told it
});

test("more gain shows weaker rain, and colours count from red", () => {
  assert.deepEqual(rates(undefined).slice(0, 4), [1, 4, 12, 50]);
  assert.equal(rates(100)[1], 1);
  assert.equal(rates(0)[1], 16);
  assert.equal(colour("010203"), 1 + 2 * 256 + 3 * 65536);
});

test("a scope binds one map, moves it once a second and rests when hidden", async () => {
  const heard: Record<string, (...said: any[]) => void> = {}, calls: unknown[][] = [], triggered: unknown[][] = [];
  const from = { on: (name: string, what: (...said: any[]) => void) => { heard[name] = what; },
    trigger: (...all: unknown[]) => { triggered.push(all); } };
  const scope = new Scope("ONE", async () => from as never, (...all) => calls.push(all));
  const image = { src: "", style: {} as Record<string, string> };
  const beam: Beam = { ground: false, x: 100, y: 150, radius: 50, miles: 10, open: 60, gain: undefined, lat: 48, lon: 11,
    heading: 90, tilt: 0, altitude: 0 };
  const show = (one: Beam | undefined, now: number) => scope.show(one, () => image as never, 200, 200, now);
  show(undefined, 0);
  assert.equal(triggered.length, 0);
  show(beam, 1);
  await Promise.resolve();
  await Promise.resolve();
  assert.deepEqual(triggered, [["JS_BIND_BINGMAP", "ONE", 0]]);
  heard.MapBinded!({ friendlyName: "OTHER" }, 6);
  heard.MapBinded!({ friendlyName: "ONE" }, 7);
  show(beam, 2);
  show(beam, 2.5);
  const sent = (name: string) => calls.filter(one => one[0] === name);
  assert.deepEqual(sent("SHOW_MAP"), [["SHOW_MAP", 7, true]]);
  assert.equal(sent("SET_MAP_PARAMS").length, 1);
  assert.equal(sent("SET_MAP_PARAMS")[0]![3], 18520);
  assert.deepEqual(sent("SHOW_MAP_WEATHER")[0]!.slice(1, 3), [7, "Horizontal"]);
  assert.ok(Math.abs(Number(sent("SHOW_MAP_WEATHER")[0]![3]) - Math.PI * 2 / 3) < 1e-9);
  assert.deepEqual([image.style.left, image.style.top, image.style.width], ["25%", "50%", "50%"]);
  heard.MapUpdated!(6, "wrong");
  heard.MapUpdated!(7, "right");
  assert.equal(image.src, "right");
  show({ ...beam, ground: true }, 3);
  assert.equal(image.style.transform, "rotate(-90deg)");
  const before = calls.length;
  show(undefined, 4);
  show(undefined, 9);
  assert.deepEqual([calls.length, image.style.display], [before, "none"], "the simulator's map must not be hidden");
  show(beam, 10);
  assert.deepEqual([image.src, image.style.display], ["right", ""]);
});

/** The primary display on its arc or its full compass, with the radar as given. */
function primary(more: object, arc = true) {
  const shown = pfd(1), memory = shown.start(), now = { ...shown.samples.cruise, wxrState: READY, wxrMode: 2, ...more };
  const looks = () => shown.step(now as never, memory, 0.1);
  if (arc) shown.step({ ...now, format: 1 } as never, memory, 0.1);
  looks();
  return looks;
}

test("the arc of the primary display has the radar's picture in 90 degrees, the full compass none", () => {
  const { radar, under } = primary({ wxrRange: 100, wxrGain: 80 })();
  assert.deepEqual(radar.words, [{ text: "TX", colour: "cyan" }]);
  assert.deepEqual([radar.range, under?.open, under?.miles, under?.gain], [50, 45, 100, 80]);
  assert.equal(primary({ wxrSector: 1, wxrGain: -1 })().under?.open, 30);
  assert.equal(primary({ wxrSector: 1, wxrGain: -1 })().under?.gain, undefined);
  const full = primary({}, false)();
  assert.deepEqual([full.radar.words, full.radar.range, full.under], [[], undefined, undefined]);
  assert.equal(primary({ wxrMode: 1 })().radar.tested?.open, 45);
});

test("the primary display's words for the radar", () => {
  const words = (more: object) => primary(more)().radar.words;
  assert.deepEqual(words({ wxrMode: 0 }), [{ text: "SBY", colour: "cyan" }]);
  assert.deepEqual(words({ wxrState: 2 }), [{ text: "SBY", colour: "amber" }]);
  assert.deepEqual(words({ wxrState: 2, wxrMode: 0 }), [{ text: "SBY", colour: "cyan" }]);
  for (const wxrState of [0, 4]) assert.deepEqual(words({ wxrState }), [{ text: "WX", colour: "amber" }]);
  assert.deepEqual(words({ wxrTarget: 1 })[1], { text: "T", colour: "green" });
  const looks = primary({ ground: 1 }), seen = Array.from({ length: 10 }, () => looks().radar.words[0]!);
  assert.deepEqual([...new Set(seen.map(one => one.text))].sort(), ["", "TX"]);
  assert.ok(seen.every(one => one.colour === "amber"));
});

test("the radar's tilt and the height go into the picture, and the tilt to the primary display", () => {
  const { press, turn, step } = radar(), now = { wxrState: READY, ground: 0, trueAltitude: 12000 };
  press(WX);
  press(4);                                                 // TILT: now the knob is the tilt
  turn(-3);
  const { under } = step(now);
  assert.ok(under!.tilt < 0);
  assert.equal(under!.altitude, 12000);
  const main = primary({ wxrTilt: -4.5, trueAltitude: 9000 })().under;
  assert.deepEqual([main?.tilt, main?.altitude], [-4.5, 9000]);
});
