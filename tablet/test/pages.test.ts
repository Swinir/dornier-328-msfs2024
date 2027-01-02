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
import { STANDS } from "./stands.ts";

const scenes: Readonly<Record<string, Readonly<Record<string, number>>>> = { ...SCENES, ...STANDS };
const view = (scene: string, taps: string[] = [], pulse: "running" | "never" | "still" = "running") => {
  const frame = new Frame(), now = (name: string) => scenes[scene][name] ?? 0;
  taps.forEach(tap => frame.press(tap, now));
  return frame.view(1400, 900, now, pulse);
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
  assert.deepEqual(dead, ["extDc", "apu", "tru", "extAc", "acTie"]);
  assert.match(pressable(view("generators"), "tie").attributes.class, /stops/);
});

test("the auxiliary power unit feeds main bus 2, the tie the other one, and its air both packs", () => {
  assert.deepEqual(part("apu", "apu").slice(0, 1), ["live"]);
  const state = (page: string, id: string) =>
    pressable(view("apu", ["page-" + page]), id).attributes.class.split(" ").slice(2, 4).join(" ");
  assert.deepEqual(["apuRelay1", "apuRelay2", "tie"].map(id => state("electrics", id)),
    ["stops", "passes live", "passes live"]);
  assert.deepEqual(["apuValve", "cross"].map(id => state("air", id)), ["passes live", "passes live"]);
  const find = (id: string) => PAGES.find(one => one.id === "air")!.scheme!.parts.find(one => one.id === id)!;
  const read = (id: string, more: Record<string, number> = {}) =>
    find(id).read(name => more[name] ?? (scenes.apu as Record<string, number>)[name] ?? 0);
  assert.deepEqual([read("apu").power, read("pack0").power, read("pack1").power], ["live", "live", "live"]);
  assert.equal(read("apu", { APU_MASTER_FAIL: 1 }).fault, "Shut itself down");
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
  assert.deepEqual(new Frame().press("dirt1", () => 0), [{ variable: "L:DO328_DIRT", unit: "number", value: 1 }]);
  assert.deepEqual(new Frame().press("gen1", () => 0), []);
});

test("rudder pedals: on the tiller unless the player wants them as on the real aircraft", () => {
  const real = (name: string) => name === "PEDALS_REAL" ? 1 : 0;
  const shown = (now: (name: string) => number) => {
    const frame = new Frame();
    frame.press("page-aircraft", now);
    return pressable(frame.view(1400, 900, now, "live"), "pedals").attributes["aria-pressed"];
  };
  assert.deepEqual([shown(() => 0), shown(real)], ["true", "false"]);
  assert.deepEqual([new Frame().press("pedals", () => 0)[0], new Frame().press("pedals", real)[0]], [
    { variable: "L:DO328_PEDALS_REAL", unit: "number", value: 1 },
    { variable: "L:DO328_PEDALS_REAL", unit: "number", value: 0 }]);
});

test("control columns: each is marked by what the cockpit shows, and a tap turns that over", () => {
  const hidden = (name: string) => name === "YOKE_HIDDEN_L" ? 1 : 0;
  const frame = new Frame();
  frame.press("page-aircraft", hidden);
  const glass = frame.view(1400, 900, hidden, "live");
  assert.deepEqual(["column-L", "column-R"].map(name => pressable(glass, name).attributes["aria-pressed"]),
    ["true", "false"]);
  assert.deepEqual(["column-L", "column-R"].map(name => frame.press(name, hidden)[0]), [
    { variable: "L:DO328_YOKE_HIDDEN_L", unit: "number", value: 0 },
    { variable: "L:DO328_YOKE_HIDDEN_R", unit: "number", value: 1 }]);
  assert.deepEqual(frame.press("column-X", hidden), []);
});

test("autopilot: the one that flies is marked, and ours shows what it asks for and what comes of it", () => {
  const sim = view("cold", ["page-autopilot"]), ours = view("steered", ["page-autopilot"]);
  const chosen = (glass: Node) => [0, 1].map(one => pressable(glass, "auto-ours-" + one).attributes["aria-pressed"]);
  assert.deepEqual([chosen(sim), chosen(ours)], [["true", "false"], ["false", "true"]]);
  assert.ok(!words(sim).includes("Flown"));
  const said = words(ours);
  assert.deepEqual(said.slice(said.indexOf("Pitch"), said.indexOf("Bank") + 3),
    ["Pitch", "4.5\u00B0 up", "4.2\u00B0 up", "Bank", "27.0\u00B0 left", "25.6\u00B0 left"]);
  const press = (name: string) => new Frame().press(name, () => 0);
  assert.deepEqual([...press("auto-ours-1"), ...press("auto-way-1"), ...press("auto-ours-7")], [
    { variable: "L:DO328_AP_OURS", unit: "number", value: 1 },
    { variable: "L:DO328_AP_BY_EVENT", unit: "number", value: 1 }]);
});

/** A row of the page about the ground: the state's word and the button, with a mark when it is off. */
const thing = (scene: string, name: string, taps: string[] = []) => {
  const row = [...all(view(scene, ["page-ground", ...taps]))].find(one => one.attributes.class === "thing"
    && words(one)[0] === name)!;
  const button = row.children[3] as Node;
  return [words(row)[2], words(row)[3] + (button.attributes["data-press"] ? "" : " (off)")];
};
const told = (scene: string, name: string) => new Frame().press("do-" + name, key => scenes[scene][key] ?? 0)[0];

test("ground: doors say how they stand, and their buttons what they do next", () => {
  assert.deepEqual(thing("shut", "Passenger door"), ["Shut", "Open"]);
  assert.deepEqual(["Passenger door", "Baggage door", "Service door"].map(name => thing("served", name)),
    [["Open", "Close"], ["Opening", "Close"], ["Closing", "Open"]]);
  assert.deepEqual([told("shut", "door2"), told("served", "door0")], [
    { variable: "A:INTERACTIVE POINT GOAL:2", unit: "percent", value: 100 },
    { variable: "A:INTERACTIVE POINT GOAL:0", unit: "percent", value: 0 }]);
});

test("ground: a vehicle is called by the simulator's event, and the call fades", () => {
  const events = ["power", "fuel", "baggage", "catering", "tug"].map(name => told("shut", name)!.variable);
  assert.deepEqual(events, ["K:REQUEST_POWER_SUPPLY", "K:REQUEST_FUEL_KEY", "K:REQUEST_LUGGAGE", "K:REQUEST_CATERING",
    "K:TOGGLE_PUSHBACK"]);
  assert.deepEqual(thing("shut", "Fuel truck"), ["Not called", "Call"]);
  assert.deepEqual(thing("shut", "Fuel truck", ["do-fuel"]), ["Called", "Call"]);
  const frame = new Frame(), at = (time: number) => (name: string) => name === "GROUND_TIME" ? time
    : STANDS.shut[name] ?? 0;
  ["page-ground", "do-fuel"].forEach(tap => frame.press(tap, at(1000)));
  assert.ok(words(frame.view(1400, 900, at(1119), "running")).includes("Called"));
  assert.ok(!words(frame.view(1400, 900, at(1121), "running")).includes("Called"));
  assert.deepEqual(thing("served", "Ground power"), ["Feeds the aircraft", "Call (off)"]);
  assert.deepEqual(thing("served", "Tug"), ["Attached", "Stop"]);
});

test("ground: while the aircraft moves nothing comes or opens, but a door can be shut", () => {
  assert.deepEqual(thing("taxi", "Passenger door"), ["Shut", "Open (off)"]);
  assert.deepEqual(thing("taxi", "Baggage door"), ["Open", "Close"]);
  assert.deepEqual([told("taxi", "door0"), told("taxi", "fuel"), told("cold", "door0")], [undefined, undefined, undefined]);
  const said = words(view("taxi", ["page-ground"]));
  for (const word of ["Aircraft moves", "Both engines run", "Parking brake off"]) assert.ok(said.includes(word), word);
});

test("ground: the page works without the module of the systems", () => {
  assert.ok(!words(view("shut", ["page-ground"], "never")).includes("The aircraft's systems do not run"));
});

test("state saving: on until switched off, and a livery is reset by a second tap only", () => {
  const off = (name: string) => name === "STATE_OFF" ? 1 : 0;
  const forgotten = (name: string) => name === "STATE_FORGET" ? 1 : 0;
  const shown = (frame: Frame, now: (name: string) => number, name: string) =>
    words(pressable(frame.view(1400, 900, now, "live"), name)).join(" ");
  const frame = new Frame(), none = () => 0;
  frame.press("page-aircraft", none);
  assert.match(shown(frame, none, "state"), /On$/);
  assert.match(shown(frame, off, "state"), /Off$/);
  assert.deepEqual([frame.press("state", none), frame.press("state", off)], [
    [{ variable: "L:DO328_STATE_OFF", unit: "number", value: 1 }],
    [{ variable: "L:DO328_STATE_OFF", unit: "number", value: 0 }]]);
  assert.deepEqual(frame.press("forget", none), [], "the first tap only asks");
  assert.match(shown(frame, none, "forget"), /Tap again/);
  frame.press("dirt0", none);
  assert.doesNotMatch(shown(frame, none, "forget"), /Tap again/);
  frame.press("forget", none);
  assert.deepEqual(frame.press("forget", none), [{ variable: "L:DO328_STATE_FORGET", unit: "number", value: 1 }]);
  assert.match(shown(frame, forgotten, "forget"), /next flight starts as new/);
});

test("failures are kept for the next flight only when the player switches it on", () => {
  const on = (name: string) => name === "STATE_FAILURES" ? 1 : 0, none = () => 0;
  const frame = new Frame();
  frame.press("page-aircraft", none);
  const shown = (now: (name: string) => number) =>
    words(pressable(frame.view(1400, 900, now, "live"), "state-failures")).join(" ");
  assert.match(shown(none), /Off$/);
  assert.match(shown(on), /On$/);
  assert.deepEqual([frame.press("state-failures", none), frame.press("state-failures", on)], [
    [{ variable: "L:DO328_STATE_FAILURES", unit: "number", value: 1 }],
    [{ variable: "L:DO328_STATE_FAILURES", unit: "number", value: 0 }]]);
});
