/** The pages, with the made-up flights: what the built module of the systems gives (systems/module.test.mjs). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { Frame } from "../src/frame.ts";
import { box, middle, way } from "../src/kit/geometry.ts";
import { fitting, long } from "../src/kit/letters.ts";
import { subjects } from "../src/kit/scheme.ts";
import { all, type Node, words } from "../src/kit/tree.ts";
import { PAGES } from "../src/pages/index.ts";
import SCENES from "./scenes.json" with { type: "json" };

const scenes: Readonly<Record<string, Readonly<Record<string, number>>>> = SCENES;
const view = (scene: string, taps: string[] = [], pulse: "running" | "never" | "still" = "running") => {
  const frame = new Frame();
  taps.forEach(tap => frame.press(tap));
  return frame.view(1400, 900, name => scenes[scene][name] ?? 0, pulse);
};
const pressable = (node: Node, name: string) => [...all(node)].find(one => one.attributes["data-press"] === name)!;
/** What stands in a part, and its state. */
const part = (scene: string, name: string) => {
  const node = pressable(view(scene), name);
  return [node.attributes.class.split(" ").slice(2).join(" "), ...words(node).slice(1)];
};

test("in every schematic the wires end at parts that exist, names are single, and ways are level or upright", () => {
  for (const { scheme } of PAGES) {
    if (!scheme) continue;
    const names = subjects(scheme).map(one => one.id);
    assert.equal(new Set(names).size, names.length);
    for (const wire of scheme.wires) {
      assert.ok(names.includes(wire.from) && names.includes(wire.to), wire.from + " to " + wire.to);
      wire.way.slice(1).forEach(([x, y], i) => assert.ok(x === wire.way[i][0] || y === wire.way[i][1],
        wire.from + " to " + wire.to));
    }
  }
});

test("no part covers another or a contact, lying and standing", () => {
  for (const { scheme } of PAGES) for (const sheet of [{ wide: 1268, high: 700 }, { wide: 980, high: 1200 }]) {
    if (!scheme) continue;
    const boxes = scheme.parts.map(one => box(scheme, sheet, one));
    const hit = ([x, y]: readonly number[], room: number) =>
      boxes.some(one => x > one.x - room && x < one.x + one.wide + room && y > one.y - room
        && y < one.y + one.high + room);
    boxes.forEach((one, i) => boxes.slice(i + 1).forEach(other => assert.ok(one.x + one.wide <= other.x
      || other.x + other.wide <= one.x || one.y + one.high <= other.y || other.y + other.high <= one.y)));
    for (const wire of scheme.wires) {
      if (wire.contact) assert.ok(!hit(middle(way(scheme, sheet, wire), wire.contact.leg ?? 0).at, 8), wire.contact.id);
    }
  }
});

test("names stay large enough to read and values inside their parts, also on a standing tablet", () => {
  for (const { scheme } of PAGES) for (const sheet of [{ wide: 1268, high: 700 }, { wide: 980, high: 1200 }]) {
    for (const one of scheme?.parts ?? []) {
      const { wide } = box(scheme!, sheet, one);
      assert.ok(fitting(one.name, 23, wide - 44) >= 19, `${one.name} at ${sheet.wide}`);
      for (const [name, values] of Object.entries(scenes)) {
        const seen = one.read(key => values[key] ?? 0), said = seen.fault ? [seen.fault] : seen.values;
        const needs = said.reduce((sum, value) => sum + long(value, 24), 0) + 4 * (said.length - 1);
        assert.ok(needs <= wide - 22, `${one.name} in ${name} at ${sheet.wide}: ${said.join(" ")}`);
      }
    }
  }
});

test("each system's own trouble shows on its page, and only there where it is", () => {
  const amber = (id: string) => PAGES.find(one => one.id === id)!.scheme!.parts.map(one =>
    [one.id, one.read(key => scenes[id][key] ?? 0).fault]).filter(([, fault]) => fault);
  assert.deepEqual(amber("fuel"),
    [["feeder0", "Low, 27 kg"], ["electric1", "No pressure"], ["engine1", "Filter blocked"]]);
  assert.deepEqual(amber("hydraulics"), [["main", "Low, 40 %"], ["flaps", "Failed"], ["steering", "Failed"]]);
  assert.deepEqual(amber("air"), [["duct0", "Leak"], ["pack1", "Too hot"], ["pressure", "Automatic control failed"]]);
  assert.deepEqual(amber("engines"), [["control1", "Failed"]]);
});

test("a valve stops what flows, and lets it through when it is open", () => {
  const valve = (scene: string, id: string) =>
    pressable(view(scene, ["page-fuel"]), id).attributes.class.split(" ").slice(2, 4).join(" ");
  assert.equal(valve("cruise", "crossfeed"), "stops");
  assert.equal(valve("fuel", "crossfeed"), "passes live");
  assert.equal(valve("cold", "shutOff0"), "stops");
});

test("a jet pump that crossfeed has stopped is off, and one whose engine stands says so", () => {
  const jet = PAGES[1].scheme!.parts.find(one => one.id === "jet0")!;
  assert.deepEqual(["fuel", "cold"].map(name => jet.read(key => scenes[name][key] ?? 0).values[0]),
    ["Off", "Engine off"]);
});

test("nothing is broken on a cold aircraft: what has no power is off", () => {
  for (const { id, scheme } of PAGES) for (const one of scheme?.parts ?? []) {
    assert.equal(one.read(key => scenes.cold[key] ?? 0).fault, undefined, id + ": " + one.name);
  }
});

test("cold and dark: the batteries are ready and no bus is live", () => {
  assert.deepEqual(part("cold", "bat1"), ["ready", scenes.cold.DC_HOT_1_VOLTS.toFixed(1) + " V"]);
  for (const bus of ["main1", "bus1", "essential", "ac1", "invBus1"]) assert.equal(part("cold", bus)[0], "dead", bus);
});

test("on the batteries the main buses hang together and the non-essential ones are off", () => {
  const live = ["main1", "main2", "bus1", "bus2", "essential", "emergency", "hydraulic", "backup"];
  for (const bus of live) assert.equal(part("batteries", bus)[0], "live", bus);
  assert.equal(part("batteries", "extra1")[0], "dead");
  assert.match(pressable(view("batteries"), "tie").attributes.class, /passes live/);
});

test("on both generators everything is live but the tie, the rectifier and the ground units", () => {
  const dead = subjects(PAGES[0].scheme!).map(one => one.id).filter(id => part("generators", id)[0] === "dead");
  assert.deepEqual(dead, ["extDc", "tru", "extAc", "acTie"]);
  assert.match(pressable(view("generators"), "tie").attributes.class, /stops/);
});

test("a fault is told in words, and pulled breakers are counted and named", () => {
  assert.deepEqual(part("trouble", "gen1"), ["dead fault", "Tripped"]);
  assert.deepEqual(part("trouble", "bus2"), ["dead fault", "Fuse blown"]);
  assert.equal(part("trouble", "bus1")[1], "3");
  const told = words(view("trouble", ["bus1"]));
  assert.ok(told.includes("EM PWR") && told.includes("3 of 33 pulled:"));
});

test("a tap opens the details on the other side, and the next tap or the cross closes them", () => {
  const side = (taps: string[]) => [...all(view("generators",
    taps))].find(one => one.attributes.class?.startsWith("details"))?.attributes.class;
  assert.equal(side(["gen1"]), "details right");
  assert.equal(side(["gen2"]), "details left");
  assert.equal(side(["gen1", "gen1"]), undefined);
  assert.equal(side(["gen1", "close"]), undefined);
  assert.equal(side(["gen1", "page-fuel", "page-electrics"]), undefined);
});

test("everything that can be tapped has details", () => {
  for (const { id, scheme } of PAGES) for (const one of scheme ? subjects(scheme) : []) {
    assert.ok(words(view("generators", ["page-" + id, one.id])).includes(one.about), one.id);
  }
});

test("it says so when the systems do not run, and when they stand still", () => {
  const dead = view("generators", [], "never");
  assert.ok(words(dead).includes("The aircraft's systems do not run"));
  assert.equal(words(dead).filter(word => / (V|A|Hz)$/.test(word)).length, 0);
  assert.ok(words(view("generators", [], "still")).includes("The values stand still"));
});

test("clean or dirty: the present one is marked, and a tap changes it", () => {
  const chosen = (taps: string[]) => ["dirt0",
    "dirt1"].map(name => pressable(view("cold", ["page-aircraft", ...taps]), name).attributes["aria-pressed"]);
  assert.deepEqual(chosen([]), ["true", "false"]);
  assert.deepEqual(chosen(["dirt1"]), ["false", "true"]);
  assert.equal(new Frame().press("dirt1"), true);
  assert.equal(new Frame().press("gen1"), false);
});
