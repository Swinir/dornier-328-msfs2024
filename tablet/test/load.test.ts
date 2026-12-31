/** The load sheet: the sums, the limits and what a tap tells the simulator. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { balance, filled, forward, fuel, load, LOADED, seated, wrong } from "../src/pages/load.ts";
import FIGURES from "../src/pages/loading.json" with { type: "json" };
import { STANDS } from "./stands.ts";

const at = (scene: string, changes: Record<string, number> = {}) => (name: string): number =>
  ({ ...STANDS[scene], ...changes })[name] ?? 0;
/** The flight after the orders of these taps. */
function after(scene: string, ...taps: string[]) {
  const state: Record<string, number> = { ...STANDS[scene] }, now = (name: string) => state[name] ?? 0;
  for (const tap of taps) for (const { variable, value } of load(tap, now)) {
    state[Object.keys(LOADED).find(name => LOADED[name][0] === variable)!] = value;
  }
  return now;
}
const near = (is: number, wanted: number, by = 0.5) => assert.ok(Math.abs(is - wanted) <= by, `${is}, not ${wanted}`);

test("the sum and its balance are those of the parts", () => {
  const { dry, full } = balance(at("loaded"));
  near(dry.weight, 19665 + 2 * 187 + 21 * 189 + 600);
  near(full.weight, dry.weight + fuel(at("loaded")));
  // by hand: the empty aircraft at 32.44 ft is 25 % of a chord of 6.683 ft that begins at 30.768 ft
  near(balance(() => 0).dry.at, 25.02, 0.05);
  assert.ok(dry.at > 25 && dry.at < 40, String(dry.at));
});

test("the forward limit follows its corners", () => {
  assert.deepEqual([15000, 20723, 23616, 27800, 29167, 40000].map(forward), [16, 16, 16, 20.2, 21.3, 22.7]);
  near(forward((23616 + 27800) / 2), 18.1, 0.001);
});

test("a normal load is right, and each limit is told in words", () => {
  assert.deepEqual(wrong(at("loaded")), []);
  const said = wrong(at("overloaded")).join("; ");
  for (const word of ["zero fuel weight", "take-off weight", "rear baggage"]) assert.ok(said.includes(word), said);
  assert.match(wrong(at("shut")).join(), /under the least weight/);
  assert.match(wrong(at("loaded", { LOAD_9: 882, LOAD_10: 772, LOAD_4: 0, LOAD_5: 0, LOAD_6: 0, LOAD_7: 1323,
    LOAD_8: 378, LOAD_3: 0 })).join(), /behind/);
});

test("any number of passengers is spread over the seats and stays in balance", () => {
  const seats = FIGURES.stations.map(one => ("seats" in one ? one.seats! : 0)).filter(Boolean);
  for (let count = 0; count <= 32; count++) {
    const here = seated(count);
    assert.equal(here.reduce((sum, many) => sum + many, 0), count);
    here.forEach((many, i) => assert.ok(many <= seats[i]));
    const loads = Object.fromEntries(here.map((many, i) => ["LOAD_" + (i + 4), many * 189]));
    const now = at("loaded", { ...loads, LOAD_9: Math.min(count * 25, 882), LOAD_10: 0 });
    assert.doesNotMatch(wrong(now).join(), /heavy/, `${count} passengers`);
  }
});

test("fuel fills feeder, outer and inner tank in this order, the same in both wings", () => {
  const now = at("loaded"), sum = (all: readonly number[]) => all.reduce((a, b) => a + b, 0);
  assert.deepEqual(filled(0, now), [0, 0, 0, 0, 0, 0]);
  const little = filled(1000, now);
  near(sum(little) * 6.7, 1000);
  assert.deepEqual([little[0], little[4]], [0, 28.2]);
  assert.deepEqual(filled(1e6, now), [328.6, 328.6, 210.1, 210.1, 28.2, 28.2]);
});

test("taps change one thing and stop at its limits", () => {
  near(after("loaded", "load-station+4")("LOAD_4"), 4 * 189);
  near(after("loaded", ...Array(9).fill("load-station+4"))("LOAD_4"), 5 * 189);
  near(after("loaded", ...Array(9).fill("load-station-4"))("LOAD_4"), 0);
  near(after("loaded", ...Array(9).fill("load-station+9"))("LOAD_9"), 882);
  near(fuel(after("loaded", "load-fuel2")), 1133.8 * 6.7 / 2, 1);
  near(fuel(after("loaded", "load-fuel4", "load-tank-")), 7000);
  near([4, 5, 6, 7, 8].reduce((sum, n) => sum + after("loaded", "load-all2")("LOAD_" + n), 0), 32 * 189);
});

test("nothing is loaded in flight or while the aircraft moves", () => {
  for (const change of [{ GROUND_STANDS: 0 }, { GROUND_SPEED: 5 }]) {
    const now = at("loaded", change);
    for (const tap of ["load-all2", "load-fuel4", "load-station+4"]) assert.deepEqual(load(tap, now), []);
  }
});
