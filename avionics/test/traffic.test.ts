/** The simulator's traffic on its way to our systems, and on the glass. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { Feeler, MOST } from "../src/kit/traffic.ts";
import { choices } from "../src/mfd/choices.ts";
import { ARC } from "../src/mfd/layout.ts";
import { map } from "../src/mfd/map.ts";
import { mfd } from "../src/mfd/mfd.ts";
import { ALERT, NEAR, OTHER, THREAT } from "../src/mfd/others.ts";
import { SAMPLES } from "../src/mfd/samples.ts";
import { pfd } from "../src/pfd/pfd.ts";
import { shows } from "./fake.ts";
import { near } from "./mfd_screen.ts";

const METRES = 0.3048;
/** Our systems' variables, and a simulator that knows these others, so many miles north and feet above us. */
function world(...others: [uId: number, north: number, above: number][]) {
  const sent: Record<string, number> = {}, here: Record<string, number> = { "PLANE LATITUDE": 47,
    "PLANE LONGITUDE": 9, "PLANE ALTITUDE": 10000, "E:SIMULATION TIME": 77 };
  const list = { others, asked: 0 };
  const feeler = new Feeler(async () => ({ on: () => {}, call: async (name: string) => {
    assert.equal(name, "GET_AIR_TRAFFIC");
    list.asked++;
    return list.others.map(([uId, north, above]) =>
      ({ uId, lat: 47 + north / 60, lon: 9, alt: (10000 + above) * METRES, heading: 0, name: "" }));
  } }));
  const update = (now: number) => feeler.update(now, name => here[name] ?? 0,
    (name, _unit, value) => { sent[name.replace("L:DO328_TCAS_", "")] = value; });
  return { sent, update, list, here };
}

test("the traffic is asked for once a second and passed on, the time last", async () => {
  const { sent, update, list } = world([900, 5, 300]);
  for (const now of [10, 10.4, 10.9]) await update(now);
  assert.equal(list.asked, 1);
  assert.deepEqual(Object.keys(sent), ["1_LAT", "1_LON", "1_ALT", "1_ID", "TIME"]);
  assert.deepEqual([sent["1_ID"], sent.TIME, Math.round(sent["1_ALT"])], [1, 77, 10300]);
});

test("each keeps its place, and a new one gets a new number", async () => {
  const { sent, update, list } = world([900, 5, 0], [901, 9, 0]);
  await update(1);
  list.others = [[901, 8, 0]];
  await update(3);
  assert.deepEqual([sent["1_ID"], sent["2_ID"]], [0, 2]);
  list.others = [[901, 7, 0], [902, 3, 0]];
  await update(5);
  assert.deepEqual([sent["1_ID"], sent["2_ID"]], [3, 2]);
});

test("ourselves, those far away and more than twelve are left out", async () => {
  const { sent, update } = world([1, 0, 0], [2, 60, 0], [3, 5, 12000],
    ...Array.from({ length: 14 }, (_, i) => [10 + i, 20 - i, 0] as [number, number, number]));
  await update(1);
  assert.equal(Object.keys(sent).filter(name => name.endsWith("_ID")).length, MOST);
  near((Math.max(...Object.entries(sent).filter(([name]) => name.endsWith("_LAT")).map(one => one[1])) - 47) * 60, 18, 0.01);
});

test("a simulator that does not answer is asked again", async () => {
  let asked = 0;
  const sent: unknown[] = [];
  const feeler = new Feeler(async () => ({ on: () => {}, call: () => { asked++; return new Promise(() => {}); } }));
  for (const now of [1, 3, 5, 7]) {
    void feeler.update(now, () => 0, (...one) => sent.push(one));
    await new Promise(done => setTimeout(done, 0));
  }
  assert.deepEqual([asked, sent.length], [2, 0]);
  const broken = new Feeler(async () => { throw new Error("too early"); });
  await broken.update(1, () => 0, () => assert.fail());
});

const seen = (changed: object = {}, range = 0) =>
  map({ ...SAMPLES.traffic, ...changed }, { ...choices(), range }, true).others;

test("discs, squares and diamonds with the height above or below us", () => {
  const all = seen();
  assert.deepEqual(all.map(one => one.seen), [OTHER, NEAR, ALERT, THREAT]);
  const [other, close, alert, threat] = all;
  assert.deepEqual([threat.tag, threat.over, threat.way], ["+06", true, -1]);
  assert.deepEqual([alert.tag, alert.over, alert.way], ["-04", false, 1]);
  assert.deepEqual([close.tag, close.way, other.tag], ["-08", 0, "+17"]);
  // beyond the edge: on it, so that half is cut off
  near(alert.x, ARC.x + 275, 1);
  assert.equal(seen({ otherSeen2: 11 }).length, 3, "others beyond the edge are not shown");
});

test("the window of heights and the flight levels that the radio management unit asks for", () => {
  const calm = { otherSeen1: 0, otherSeen2: 0 }, tags = (changed: object) => seen({ ...calm, ...changed }).map(one => one.tag);
  assert.deepEqual(tags({ otherAlt4: 26000 }), ["-08"]);
  assert.deepEqual(tags({ otherAlt4: 26000, trafficView: 1 }), ["+47", "-08"]);
  assert.deepEqual(tags({ otherAlt4: 16000 }), ["-08"]);
  assert.deepEqual(tags({ otherAlt4: 16000, trafficView: 2 }), ["-53", "-08"]);
  assert.deepEqual(tags({ trafficLevels: 1 }), ["227", "202"]);
  assert.deepEqual(seen({ trafficLevels: 1 })[0].tag, "+17", "not while one alerts");
  assert.deepEqual([seen({}, 2).length > 0, seen({}, 3).length], [true, 0]);
});

test("what it says about itself, and its self test", () => {
  const words = (state: number) => shows(mfd(1), "map", { trafficState: state }).filter(one => /TCAS\n/.test(one));
  assert.deepEqual([0, 1, 2, 3, 4].map(words), [["TCAS\nOFF"], ["TCAS\nTA ONLY"], [], ["TCAS\nTEST"], ["TCAS\nFAIL"]]);
  assert.deepEqual(seen({ trafficState: 3 }).map(one => one.tag), ["-02", "+02", "-10", "+10"]);
  const flight = (state: number) => shows(pfd(1), "cruise", { trafficState: state }).filter(one => /TCAS|TA ONLY/.test(one));
  assert.deepEqual([0, 1, 2, 3, 4].map(flight), [["TCAS OFF"], ["TA ONLY"], [], ["TCAS TEST"], ["TCAS FAIL"]]);
});
