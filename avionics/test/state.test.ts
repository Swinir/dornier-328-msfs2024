import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { paperShelf, type Shelf } from "../src/kit/shelf.ts";
import { FAULTS, SAVED, SWITCHED } from "../src/kit/saved.ts";
import { Keeper, SETTLE } from "../src/kit/state.ts";

const { controls, sim } = JSON.parse(readFileSync(new URL("../../data/cockpit-controls.json", import.meta.url), "utf8"));

/** A simulator of named values that takes the events our switches send, and the shelves by their key. */
function world(values: Record<string, number | string> = {}, shelves = new Map<string, Shelf>()) {
  const now: Record<string, number | string> = { "SIM ON GROUND": 1, "A:LIVERY NAME": "White", ...values };
  const shelf = (key: string) => shelves.get(key) ?? shelves.set(key, paperShelf()).get(key)!;
  const sent: [string, number][] = [], units: Record<string, string | undefined> = {};
  const keeper = new Keeper({
    read: name => now[name] ?? 0,
    flying: () => now.flying !== 0,
    write: (name, value, unit) => {
      sent.push([name, value]);
      units[name] = unit;
      const switched = SWITCHED.find(one => "K:" + one.event === name && (one.index ?? value) === value);
      if (switched) now[switched.variable] = switched.index ? 1 - Number(now[switched.variable] ?? 0) : value;
      else now[name] = value;
    },
  }, shelf);
  /** So many seconds of the flight. */
  const fly = (seconds: number) => {
    for (let i = 0; i < seconds; i++) {
      now["E:SIMULATION TIME"] = Number(now["E:SIMULATION TIME"] ?? 100) + 1;
      keeper.step();
    }
  };
  return { now, sent, units, shelves, fly };
}

test("what is saved: every switch, knob, guard and breaker that stays where it is put", () => {
  const name = (control: any) => control.clip.slice(4);
  const momentary = /(^|_)TEST(_|$)|^REFUEL_|^ENRICH_/;
  const wanted = controls.filter((control: any) => {
    const row = sim[name(control)];
    // with a code of their own, but the systems and the screens follow our variable alone
    const ours = /^(SIGN_|VOL_|DIM_(EFIS|EICAS|STBY)|FMS1_BRT)/.test(name(control));
    if (row) return "toggle" in row ? !row.after : ours && row.variable === "L:DO328_" + name(control);
    if (control.kind === "endless") return false;
    if (control.kind === "button") return control.positions.length > 0;
    return control.kind === "guard" || !momentary.test(name(control));
  }).map(name).sort();
  assert.deepEqual([...SAVED].sort(), wanted);
  assert.ok(SAVED.includes("BREAKER_B23") && SAVED.includes("FUEL_XFEED") && !SAVED.includes("TEST_NH_OVERSPEED"));
  for (const one of SWITCHED) {                             // each is a switch of the cockpit on that variable
    assert.ok(Object.values(sim).some((row: any) =>
      row.variable?.startsWith(one.variable + ",") && row.set.includes(one.event ? "K:" + one.event : ">" + one.variable)),
      one.variable);
  }
});

test("a cold start has the cockpit as this livery left it", () => {
  const first = world();
  first.fly(SETTLE + 1);
  Object.assign(first.now, { "L:DO328_BREAKER_B23": 1, "L:DO328_FUEL_XFEED": 2, "A:LIGHT NAV": 1,
    "A:ELECTRICAL MASTER BATTERY:2": 1 });
  first.fly(2);
  const next = world({}, first.shelves);
  next.fly(SETTLE);
  assert.deepEqual(next.sent, [], "not before the flight has settled");
  next.fly(3);
  assert.equal(next.now["L:DO328_BREAKER_B23"], 1);
  assert.equal(next.now["L:DO328_FUEL_XFEED"], 2);
  assert.equal(next.now["A:LIGHT NAV"], 1);
  assert.equal(next.now["A:ELECTRICAL MASTER BATTERY:2"], 1);
  assert.deepEqual(next.sent.filter(([name]) => name === "K:TOGGLE_MASTER_BATTERY"), [["K:TOGGLE_MASTER_BATTERY", 2]],
    "battery 1 was off already");
});

test("the screens before the flight count for nothing: there a parked aircraft is not yet on the ground", () => {
  const first = world();
  first.fly(SETTLE + 1);
  first.now["L:DO328_FUEL_XFEED"] = 2;
  first.fly(2);
  const next = world({ "SIM ON GROUND": 0, flying: 0 }, first.shelves);
  next.fly(60);                                             // loading, then "Ready to fly"
  Object.assign(next.now, { "SIM ON GROUND": 1, flying: 1 });
  next.fly(SETTLE + 3);
  assert.equal(next.now["L:DO328_FUEL_XFEED"], 2);
});

test("each livery has its own, and a flight that starts with engines running is left alone", () => {
  const first = world();
  first.fly(SETTLE + 1);
  first.now["L:DO328_FUEL_XFEED"] = 2;
  first.fly(2);
  const other = world({ "A:LIVERY NAME": "House colours" }, first.shelves);
  other.fly(SETTLE + 3);
  assert.equal(other.now["L:DO328_FUEL_XFEED"] ?? 0, 0);
  for (const running of [{ "GENERAL ENG COMBUSTION:1": 1 }, { "GENERAL ENG COMBUSTION:2": 1 }, { "SIM ON GROUND": 0 }]) {
    const ready = world(running, first.shelves);
    ready.fly(SETTLE + 1);
    assert.deepEqual(ready.sent, [], JSON.stringify(running));
  }
});

test("switched off it neither saves nor restores", () => {
  const first = world({ "L:DO328_STATE_OFF": 1 });
  first.now["L:DO328_FUEL_XFEED"] = 2;
  first.fly(SETTLE + 3);
  assert.equal(first.shelves.size, 0);
});

test("reset forgets this livery, and nothing more of this flight is saved", () => {
  const first = world();
  first.fly(SETTLE + 1);
  first.now["L:DO328_FUEL_XFEED"] = 2;
  first.fly(2);
  first.now["L:DO328_STATE_FORGET"] = 1;
  first.fly(1);
  first.now["L:DO328_FUEL_XFEED"] = 1;
  first.fly(3);
  const next = world({}, first.shelves);
  next.fly(SETTLE + 3);
  assert.deepEqual(next.sent, []);
});

test("a record that cannot be read, or from another version, restores nothing", () => {
  for (const words of ["nonsense", "null", '{"version":9,"values":{"L:DO328_FUEL_XFEED":2}}',
    '{"version":1,"values":{"L:DO328_SOMETHING_GONE":1,"L:DO328_FUEL_XFEED":"x"}}']) {
    const shelves = new Map([["DO328_STATE:White", paperShelf(words)]]);
    const next = world({}, shelves);
    next.fly(SETTLE + 1);
    assert.deepEqual(next.sent, [], words);
  }
});

test("failed parts are kept only when that is switched on, and never a plan", () => {
  const source = readFileSync(new URL("../../systems/core/src/faults.rs", import.meta.url), "utf8");
  assert.deepEqual([...FAULTS], [...source.matchAll(/^ {4}\w+ = "([A-Z0-9_]+)",$/gm)].map(found => found[1]));
  const failed = { "L:DO328_FAIL_GEN_LH": 1, "L:DO328_FAIL_INV_1": 2, "L:DO328_FAIL_PACK_LH": 4 };
  const without = world();
  without.fly(SETTLE + 1);
  Object.assign(without.now, failed);
  without.fly(2);
  const clean = world({ "L:DO328_STATE_FAILURES": 1 }, without.shelves);
  clean.fly(SETTLE + 3);
  assert.deepEqual(clean.sent, [], "nothing was kept without the switch");

  const first = world({ "L:DO328_STATE_FAILURES": 1 });
  first.fly(SETTLE + 1);
  Object.assign(first.now, failed);
  first.fly(2);
  const next = world({ "L:DO328_STATE_FAILURES": 1 }, first.shelves);
  next.fly(SETTLE + 3);
  assert.equal(next.now["L:DO328_FAIL_GEN_LH"], 1);
  assert.equal(next.now["L:DO328_FAIL_INV_1"], 2);
  assert.equal(next.now["L:DO328_FAIL_PACK_LH"] ?? 0, 0, "a plan belongs to its flight");
});

test("kept failures stay away when the switch is off again", () => {
  const first = world({ "L:DO328_STATE_FAILURES": 1 });
  first.fly(SETTLE + 1);
  first.now["L:DO328_FAIL_GEN_LH"] = 1;
  first.fly(2);
  const next = world({}, first.shelves);
  next.fly(SETTLE + 3);
  assert.equal(next.now["L:DO328_FAIL_GEN_LH"] ?? 0, 0);
});

test("the generator switches are put back by their own variable", () => {
  const first = world({ "A:ELECTRICAL GENERATOR SWITCH:1": 1 });
  first.fly(SETTLE + 1);
  first.now["A:ELECTRICAL GENERATOR SWITCH:1"] = 0;
  first.fly(2);
  const next = world({ "A:ELECTRICAL GENERATOR SWITCH:1": 1 }, first.shelves);
  next.fly(SETTLE + 3);
  assert.equal(next.now["A:ELECTRICAL GENERATOR SWITCH:1"], 0);
});

test("each tank has the fuel that the livery was left with, an empty one too", () => {
  const tank = (n: number) => "A:FUELSYSTEM TANK QUANTITY:" + n;
  const first = world(Object.fromEntries([1, 2, 3, 4, 5, 6].map(n => [tank(n), 100 + n])));
  first.fly(SETTLE + 1);
  first.now[tank(3)] = 0;
  first.fly(2);
  const next = world(Object.fromEntries([1, 2, 3, 4, 5, 6].map(n => [tank(n), 200])), first.shelves);
  next.fly(SETTLE + 3);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(n => next.now[tank(n)]), [101, 102, 0, 104, 105, 106]);
  assert.equal(next.units[tank(1)], "gallons");
});
