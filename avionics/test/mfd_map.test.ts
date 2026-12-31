/** The multifunction display: the flight plan on the map and what stands round it. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { choices } from "../src/mfd/choices.ts";
import { beyond, course, project } from "../src/kit/geo.ts";
import { ARC, PLAN, ROSE } from "../src/mfd/layout.ts";
import { ahead, levelOff, map, onWay, profile } from "../src/mfd/map.ts";
import { MENUS } from "../src/mfd/menu.ts";
import { mfd } from "../src/mfd/mfd.ts";
import { lasting } from "../src/mfd/nav.ts";
import { SAMPLES } from "../src/mfd/samples.ts";
import { fake } from "./fake.ts";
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
  const shown = (range: number) => profile(SAMPLES.map, { ...choices(), range }).points;
  assert.deepEqual(shown(0), []);
  assert.deepEqual(shown(4).map(one => [one.ident, one.feet, one.limit, one.colour]),
    [["ALBEN", "FL210", "at", "magenta"], ["RIVOX", "FL240", "above", "white"], ["TANUS", "12000", "below", "white"]]);
  const [first, second, third] = shown(4);
  assert.ok(first.x < second.x);
  near((third.x - second.x) / (second.x - first.x), course(SAMPLES.map.route[2], SAMPLES.map.route[3]).distance
    / course(SAMPLES.map.route[1], SAMPLES.map.route[2]).distance, 0.01);
  assert.equal(profile({ ...SAMPLES.map, selAltitude: 45000 }, choices()).selected, undefined);
});

test("XFER sends the place under the cursor", () => {
  const press = MENUS.CURSOR.keys[0]!.press, sent: [string, string, number][] = [];
  press(SAMPLES.map, choices(), sent);
  assert.deepEqual(sent, [], "no cursor, nothing to send");
  press(SAMPLES.map, { ...choices(), cursor: { to: undefined, bearing: 0, distance: 60 } }, sent);
  const { lat, lon, heading, trueHeading } = SAMPLES.map, [north, east, count] = sent.map(one => one[2]);
  near(course({ lat, lon }, { lat: north, lon: east }).distance, 60, 0.01);
  near(course({ lat, lon }, { lat: north, lon: east }).bearing, trueHeading - heading, 0.01);
  assert.equal(count, 1);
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

test("the legs ahead are magenta lines with their waypoints' names on the arc, the rose and the plan", () => {
  for (const format of ["arc", "rose", "plan"] as const) {
    const { pen, words } = fake(), lines: [number, string | undefined][] = [], line = pen.line.bind(pen);
    pen.line = (places, how) => { lines.push([places.length, how?.colour]); line(places, how); };
    const shown = mfd(1, format), picture = shown.step(SAMPLES.map, shown.start(), 0.1);
    shown.draw(pen, picture);
    const { fixes } = ahead(SAMPLES.map);
    assert.ok(lines.some(([long, colour]) => long === fixes.length && colour === "magenta"), format);
    // on the rose the third one is where the names of the card are, and is left out
    for (const { ident } of format === "rose" ? fixes.slice(0, 3) : fixes) assert.ok(words.some(one => one.text === ident), `${format} ${ident}`);
  }
});

test("no leg is drawn over a gap in the plan", () => {
  const { route } = SAMPLES.map, open = route.map((fix, i) => i === 3 ? { ...fix, gap: true } : fix);
  for (const format of ["arc", "rose", "plan"] as const) {
    const long: number[] = [], { pen } = fake(), line = pen.line.bind(pen);
    pen.line = (places, how) => { if (how?.colour === "magenta") long.push(places.length); line(places, how); };
    const now = { ...SAMPLES.map, route: open }, shown = mfd(1, format), { fixes } = ahead(now);
    shown.draw(pen, shown.step(now, shown.start(), 0.1));
    const at = fixes.findIndex(one => one.gap);
    assert.ok(at > 0);
    assert.ok(!long.includes(fixes.length) && [at, fixes.length - at].filter(one => one > 1)
      .every(one => long.includes(one)), `${format}: ${long}`);
  }
});

test("on the rose the edge of the card is the range, and the map's other marks stay on the arc", () => {
  const rose = map({ ...SAMPLES.map, altitude: 21000, vertical: 1000 }, { ...choices(), format: "rose", range: 1,
    cursor: { to: undefined, bearing: 0, distance: 5 } }, true);
  const goal = rose.points.find(one => one.ident === "ALBEN")!;
  near(Math.hypot(goal.x - ROSE.x, goal.y - ROSE.y), 20.2 / 10 * ROSE.radius, 2);
  assert.deepEqual([rose.labels, rose.cursor, rose.cursorText, rose.traffic, rose.level], ["10", undefined, "", 0, 0]);
});

test("a plan that the simulator's GPS does not fly: the leg nearest to the aircraft is the active one", () => {
  const route = [[0, 0], [1, 0], [2, 0], [2, 1]].map(([lat, lon], i) => ({ ident: "P" + i, lat, lon }));
  const active = (lat: number, lon: number, track = 0) => {
    const { fixes, active } = ahead({ ...SAMPLES.map, route, wpId: "", lat, lon, track, heading: 0, trueHeading: 0 });
    return fixes[active].ident;
  };
  assert.deepEqual([active(-0.1, 0), active(0.5, 0.1), active(1.4, -0.1), active(2.1, 0.5, 90)],
    ["P1", "P1", "P2", "P3"]);
  // there and back on one line: the track decides
  const back = [route[0], route[1], { ...route[0], ident: "HOME" }];
  const way = (track: number) => ahead({ ...SAMPLES.map, route: back, wpId: "", lat: 0.5, lon: 0.01, track, heading: 0,
    trueHeading: 0 }).active;
  assert.deepEqual([way(0), way(180)], [1, 1]);
  assert.equal(ahead({ ...SAMPLES.map, route: back, wpId: "", lat: 0.5, lon: 0.01, track: 180, heading: 0,
    trueHeading: 0 }).fixes[1].ident, "HOME");
  // a name of the simulator's own that is not in the route leaves the route on the map
  assert.equal(ahead({ ...SAMPLES.map, wpId: "TIMEVERT" }).fixes.length > 2, true);
});

test("the ends of climb and descent lie on the legs, a holding pattern at its place", () => {
  const route = [0, 1, 2].map(lat => ({ ident: `P${lat}`, lat, lon: 0 }));
  const now = { ...SAMPLES.map, route, wpId: "P1", lat: 0.5, lon: 0, wpDistance: 30, toc: 12, tod: 45 };
  const at = (far: number) => onWay(now, route, 1, far);
  near(at(12)!.lat, 0.7, 1e-6);
  near(at(45)!.lat, 1.25, 1e-6);
  assert.deepEqual([at(0), at(91)], [undefined, undefined]);
  assert.deepEqual(map(now, choices(), true).ends.map(one => one.name), ["TOC", "TOD"]);
  assert.deepEqual(map({ ...now, toc: 0, tod: 0 }, choices(), true).ends, []);
  const hold = { course: 0, turn: "R" as const, miles: 4 }, drawn = map({ ...now, route: [route[0], { ...route[1], hold },
    route[2]] }, choices(), true);
  assert.equal(drawn.holds.length, 1);
  near(drawn.holds[0][0][0], drawn.line[1][0], 1e-6);
});
