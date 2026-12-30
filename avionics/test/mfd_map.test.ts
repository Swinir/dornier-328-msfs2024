/** The multifunction display: the flight plan on the map and what stands round it. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { choices } from "../src/mfd/choices.ts";
import { beyond, course, project } from "../src/mfd/geo.ts";
import { ARC, PLAN } from "../src/mfd/layout.ts";
import { ahead, levelOff, map, profile } from "../src/mfd/map.ts";
import { lasting } from "../src/mfd/nav.ts";
import { SAMPLES } from "../src/mfd/samples.ts";
import { near, screen } from "./mfd_screen.ts";

test("a great circle keeps its bearing and length, also across 180 degrees", () => {
  const east = course({ lat: 0, lon: 179.5 }, { lat: 0, lon: -179.5 });
  near(east.distance, 60, 0.01);
  near(east.bearing, 90, 0.01);
  near(course({ lat: 10, lon: -179.9 }, { lat: 10, lon: 179.9 }).bearing, 270, 0.1);
  near(course({ lat: 47, lon: 9 }, { lat: 48, lon: 9 }).distance, 60, 0.01);
  const there = beyond({ lat: 10, lon: 179.8 }, 90, 30);
  near(there.lon, -179.69, 0.02);
  near(course({ lat: 10, lon: 179.8 }, there).distance, 30, 0.01);
});

test("the map turns with the heading and grows with the range", () => {
  const chart = { middle: { lat: 0, lon: 180 }, x: 100, y: 200, up: 90, scale: 2 };
  const [x, y] = project(chart, { lat: 0, lon: -179 });     // 60 miles east, and east is up
  near(x, 100);
  near(y, 200 - 120);
});

test("the active waypoint is found by its name and starts the plan one leg back", () => {
  const { fixes, active } = ahead(SAMPLES.map);
  assert.equal(fixes[active].ident, "ALBEN");
  assert.equal(fixes[0].ident, "KELMO");
  assert.deepEqual(ahead({ ...SAMPLES.map, route: [] }),
    { fixes: [{ ident: "ALBEN", lat: 48.12, lon: 9.02 }], active: 0 });
  assert.equal(ahead(SAMPLES.ground).fixes.length, 0);
  // the same name twice: the one at the simulator's own figure
  const route = [...SAMPLES.map.route, { ident: "ALBEN", lat: 50, lon: 7 }];
  assert.equal(ahead({ ...SAMPLES.map, route, wpIndex: 6 }).fixes[1].lat, 50);
  const long = Array.from({ length: 40 }, (_, i) => ({ ident: `P${i}`, lat: 40 + i / 4, lon: 9 }));
  assert.equal(ahead({ ...SAMPLES.map, route: long, wpId: "P5", wpIndex: 5 }).fixes.length, 16);
});

test("the arc holds the aircraft still, the plan holds the active waypoint", () => {
  const arc = map(SAMPLES.map, choices(), true), plan = map(SAMPLES.map, { ...choices(), format: "plan" }, true);
  assert.deepEqual([arc.aircraft.x, arc.aircraft.y, arc.labels], [ARC.x, ARC.y, "25"]);
  const goal = arc.points.find(one => one.colour === "magenta");
  assert.equal(goal?.ident, "ALBEN");
  near(Math.hypot(goal!.x - ARC.x, goal!.y - ARC.y), 20.2 / 50 * ARC.full, 2);
  const middle = plan.points.find(one => one.ident === "ALBEN")!;
  near(middle.x, PLAN.x);
  near(middle.y, PLAN.y);
  assert.equal(plan.labels, "50");
  assert.equal(map({ ...SAMPLES.map, failHeading: 1 }, choices(), true).points.length, 0);
});

test("the active waypoint's name flashes in the last minute", () => {
  const name = (wpTime: number, lit: boolean) => map({ ...SAMPLES.map, wpTime }, choices(), lit).points[1].ident;
  assert.deepEqual([name(30, true), name(30, false), name(90, false)], ["ALBEN", "", "ALBEN"]);
});

test("the ring of the traffic shows up to 25 miles", () => {
  const ring = (range: number) => map(SAMPLES.map, { ...choices(), range }, true).traffic;
  near(ring(0), 2 / 5 * ARC.full);
  assert.ok(ring(2) > 0);
  assert.equal(ring(3), 0);
});

test("the level off arc needs a climb towards the chosen altitude", () => {
  near(levelOff({ ...SAMPLES.map, altitude: 21000, vertical: 1000 }), 4 * 286 / 60, 0.01);
  assert.equal(levelOff({ ...SAMPLES.map, altitude: 21000, vertical: -1000 }), 0);
  assert.equal(levelOff({ ...SAMPLES.map, altitude: 24950, vertical: 1000 }), 0);
});

test("the height profile leaves out what is too far", () => {
  assert.equal(profile(SAMPLES.map, choices()).point?.feet, "21000");
  assert.equal(profile(SAMPLES.map, { ...choices(), range: 0 }).point, undefined);
  assert.equal(profile({ ...SAMPLES.map, selAltitude: 45000 }, choices()).selected, undefined);
});

test("times are minutes, then hours and minutes", () => {
  assert.deepEqual([lasting(4), lasting(59), lasting(60), lasting(511)], ["4", "59", "1+00", "8+31"]);
  assert.equal(screen(1, "map", { wpTime: 9 * 3600 }).step().nav?.goal[3].text, "---");
});

test("sources: the flight management in magenta, a radio in green, none in red, both alike in amber", () => {
  const source = (side: number, sample: keyof typeof SAMPLES, more = {}) => screen(side, sample,
    more).step().nav?.source;
  assert.deepEqual(source(1, "map"), { text: "FMS", colour: "magenta" });
  assert.deepEqual(source(2, "map"), { text: "VOR2", colour: "green" });
  assert.deepEqual(source(1, "approach"), { text: "LOC1", colour: "green" });
  assert.deepEqual(source(1, "ground"), { text: "FMS", colour: "red" });
  const { step } = screen(1, "map");
  step({ fmsKey: 1 });
  assert.equal(step().nav?.source.colour, "amber");
});

test("a heading bug beyond the arc becomes an arrow", () => {
  const bug = (selHeading: number) => screen(1, "map", { selHeading }).step().nav?.bug;
  assert.deepEqual(bug(335), { angle: 23, off: 0 });
  assert.deepEqual(bug(60), { angle: 60, off: 1 });
  assert.deepEqual(bug(200), { angle: -60, off: -1 });
});
