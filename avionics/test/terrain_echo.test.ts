/** What comes back to the radar: the beam, the shadows, the surfaces. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { type Antenna, BINS, echo, type Terrain } from "../src/kit/terrain/echo.ts";
import type { Spot } from "../src/kit/terrain/ground.ts";

const NM = 1852, RANGE = 20;
/** A world that depends only on how far north of the aircraft a place is, in miles. */
const north = (what: (miles: number) => Partial<Spot>): Terrain => ({
  at: lat => ({ height: 0, water: 0, town: 0, ...what(lat * 60) }),
});
const flat = north(() => ({})), sea = north(() => ({ water: 1 }));
const GMAP: Antenna = { tilt: -5, weather: false };
/** The levels along the line straight north from 3,000 m, each with its miles. */
function look(ground: Terrain, antenna: Partial<Antenna> = {}, altitude = 3000, range = RANGE) {
  const levels = echo(ground, { lat: 0, lon: 0, altitude }, 0, range * NM, { ...GMAP, ...antenna });
  assert.ok(levels);
  return (from: number, to: number) => [...levels].slice(Math.round(from / range * BINS), Math.round(to / range * BINS));
}
const most = (levels: number[]) => Math.max(...levels), sum = (levels: number[]) => levels.reduce((a, b) => a + b, 0);

test("the sea gives nothing back, flat land does where the beam meets it", () => {
  assert.equal(most(look(sea)(0, 20)), 0);
  const down = look(flat);
  assert.ok(most(down(12, 18)) >= 1);                       // 5 degrees down from 3,000 m: about 18 miles
  assert.equal(most(down(0, 5)), 0);
  assert.equal(most(look(flat, { tilt: 12 })(0, 20)), 0);
});

test("with the beam level the ground close by is under it and the ground far off is not", () => {
  const level = look(flat, { tilt: 0 }, 3000, 50);
  assert.equal(most(level(0, 8)), 0);
  assert.ok(most(level(15, 40)) >= 1);
});

test("a ridge shines where it faces the radar and hides what is behind it", () => {
  const ridge = north(miles => ({ height: Math.max(0, 1500 - Math.abs(miles - 10) * 900) }));
  const seen = look(ridge), plain = look(flat);
  assert.ok(most(seen(8.5, 10)) > most(plain(8.5, 10)));
  assert.equal(most(seen(11, 16)), 0);
  assert.ok(most(plain(11, 16)) >= 1);
});

test("a town gives more than the fields, and a coast is where the picture ends", () => {
  const town = north(miles => ({ town: Math.abs(miles - 14) < 1 ? 1 : 0 }));
  assert.ok(most(look(town)(13.5, 14.5)) > most(look(flat)(13.5, 14.5)));
  const coast = north(miles => ({ water: miles > 15 ? 1 : 0 }));
  assert.ok(most(look(coast)(12, 14.5)) >= 1);
  assert.equal(most(look(coast)(15.5, 20)), 0);
});

test("the gain by hand goes below the preset one and above it", () => {
  const all = (gain?: number) => sum(look(flat, { gain })(0, 20));
  assert.ok(all(0) < all(undefined));
  assert.ok(all(100) > all(undefined));
  assert.equal(all(50), all(undefined));
});

test("weather mode shows less of the ground than ground mapping does", () => {
  const ground = sum(look(flat)(0, 20)), weather = sum(look(flat, { weather: true })(0, 20));
  assert.ok(weather < ground);
});

test("while a part of the ground has not come there is no line", () => {
  const hole: Terrain = { at: lat => lat > 0.1 ? undefined : { height: 0, water: 0, town: 0 } };
  assert.equal(echo(hole, { lat: 0, lon: 0, altitude: 3000 }, 0, RANGE * NM, GMAP), undefined);
});

test("the far shore of a lake is no wall, whatever is under the water", () => {
  const lake = north(miles => miles > 12 && miles < 15 ? { height: -600, water: 1 } : { height: 500 });
  const dry = north(() => ({ height: 500 }));
  assert.deepEqual(look(lake)(15, 20), look(dry)(15, 20));       // from the first step on shore
});

test("far off the earth has turned away from the beam", () => {
  // 116 miles from 6,400 m: flat ground is met at 1.2 degrees, not at the 2.5 under which the aircraft is seen
  const levels = (gain: number) => echo(flat, { lat: 0, lon: 0, altitude: 6400 }, 0, 230000,
    { tilt: -2.5, gain, weather: false })![139];
  assert.deepEqual([levels(62), levels(85)], [0, 1]);
});

test("east is to the right", () => {
  const town: Terrain = { at: (_lat, lon) => ({ height: 0, water: 0, town: Math.abs(lon * 60 - 14) < 1 ? 1 : 0 }) };
  const toward = (bearing: number) => most([...echo(town, { lat: 0, lon: 0, altitude: 3000 }, bearing, RANGE * NM, GMAP)!]
    .slice(Math.round(13.5 / RANGE * BINS), Math.round(14.5 / RANGE * BINS)));
  assert.ok(toward(90) > toward(270));
});
