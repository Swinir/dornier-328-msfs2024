/** The hold-back tables of the engine display: a test for each column. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ADVISORIES } from "../src/eicas/advisories.ts";
import { CAUTIONS } from "../src/eicas/cautions.ts";
import { eicas } from "../src/eicas/eicas.ts";
import { type Hold, holding, HOLDS, WAITING } from "../src/eicas/holds.ts";
import { Past, type Plane } from "../src/eicas/plane.ts";
import type { Seen } from "../src/eicas/sources.ts";

const shown = eicas(1), { cruise, ground } = shown.samples;
const plane = (changed: Partial<Seen>, sample = cruise): Plane =>
  new Past().look({ ...sample, ...changed }, 0.1);
/** The lines of a flight that has gone on for some seconds without the change, then with it. */
function lines(changed: Partial<Seen>, sample = cruise, before: Partial<Seen> = {}): string[] {
  const memory = shown.start(), seen = new Set<string>();
  for (let i = 0; i < 10; i++) shown.step({ ...sample, ...before }, memory, 0.1);
  for (let i = 0; i < 80; i++) {
    const { window } = shown.step({ ...sample, ...before, ...changed }, memory, 0.1);
    if (i > 60) for (const { text } of window.rows) seen.add(text);
  }
  return [...seen].filter(text => text && text !== "END");
}
const RUNS: Partial<Seen> = { ground: 1, nh1: 95, nh2: 95, np1: 80, np2: 80 };

/** Each column: what brings it, just inside its limit, and what just does not. */
const COLUMNS: readonly [name: string, inside: Partial<Seen>, outside: Partial<Seen>][] = [
  ["ground, NH 1", { ...RUNS, nh1: 63.9 }, { ...RUNS, nh1: 64 }],
  ["ground, NH 2", { ...RUNS, nh2: 63.9 }, { ...RUNS, nh2: 64, nh1: 5 }],
  ["ground, left NP", { ...RUNS, np1: 63.9 }, { ...RUNS, np1: 64, np2: 5 }],
  ["ground, both NH", { ...RUNS, nh1: 63.9, nh2: 63.9 }, { ...RUNS, nh1: 5, nh2: 64 }],
  ["ground, both NP", { ...RUNS, np1: 63.9, np2: 63.9 }, { ...RUNS, np1: 5, np2: 64 }],
  ["ground, pitot heat off", { ...RUNS, pitot2: 0 }, { pitot2: 0 }],
  ["air, NH 1", { nh1: 63.9 }, { nh1: 64 }],
  ["air, NH 2", { nh2: 63.9 }, { nh2: 63.9, ground: 1 }],
  ["air, both NH", { nh1: 63.9, nh2: 63.9 }, { nh1: 5, nh2: 64 }],
  ["air, NP 1", { np1: 63.9 }, { np1: 64 }],
  ["air, NP 2", { np2: 63.9 }, { np2: 64, np1: 5 }],
  ["air, both NP", { np1: 63.9, np2: 63.9 }, { np1: 64, np2: 5 }],
  ["air, one NP", { np2: 63.9 }, { np1: 64, np2: 64 }],
  ["NON-ESS 1", { extraVolts1: 17.9 }, { extraVolts1: 18, extraVolts2: 0 }],
  ["DC BUS 1", { busVolts1: 17.9 }, { busVolts1: 18, busVolts2: 0 }],
  ["ESS BUS", { essentialVolts: 17.9 }, { essentialVolts: 18 }],
  ["DC BUS 2", { busVolts2: 17.9 }, { busVolts2: 18, busVolts1: 0 }],
  ["NON-ESS 2", { extraVolts2: 17.9 }, { extraVolts2: 18, extraVolts1: 0 }],
  ["ESS BUS, NON-ESS 1", { essentialVolts: 17, extraVolts1: 17 }, { essentialVolts: 0, extraVolts1: 18 }],
  ["DC BUS 2, NON-ESS 1", { busVolts2: 17, extraVolts1: 17 }, { busVolts2: 18, extraVolts1: 0 }],
  ["DC BUS 1, ESS BUS", { busVolts1: 17, essentialVolts: 17 }, { busVolts1: 0, essentialVolts: 18 }],
  ["DC BUS 2, ESS BUS", { busVolts2: 17, essentialVolts: 17 }, { busVolts2: 0, essentialVolts: 18 }],
  ["ESS BUS, NON-ESS 2", { essentialVolts: 17, extraVolts2: 17 }, { essentialVolts: 0, extraVolts2: 18 }],
  ["INV BUS 1", { inverterVolts1: 97 }, { inverterVolts1: 98, inverterVolts2: 0 }],
  ["INV BUS 2", { inverterVolts2: 97 }, { inverterVolts2: 98, inverterVolts1: 0 }],
];

test("each column has its limit", () => {
  const byName = new Map(HOLDS.map((one): [string, Hold] => [one.name, one]));
  assert.deepEqual([...byName.keys()].sort(), COLUMNS.map(one => one[0]).sort());
  for (const [name, inside, outside] of COLUMNS) {
    const { when } = byName.get(name)!;
    assert.deepEqual([when(plane(inside)), when(plane(outside))], [true, false], name);
  }
});

test("each line of the tables is a line that the window can write, or waits for its message", () => {
  const all = [...CAUTIONS, ...ADVISORIES].map(({ words, each }) =>
    each ? (each === "LR" ? ["L", "R"] : ["1", "2"]).map(it => words.replace("#", it)) : [words]).flat();
  const asked = [...new Set(HOLDS.map(one => one.words).flat())];
  assert.deepEqual(asked.filter(one => !all.includes(one)).sort(), [...WAITING].sort());
  assert.ok(!holding("L ENGINE FAIL")(plane({ nh1: 5, np1: 5, busVolts1: 0 })), "a line in no table stays");
});

test("a dead DC bus 2 makes one amber line, and what fails besides makes its own", () => {
  const dead = { busVolts2: 0, packOpen2: 0, doorSwitch: 1, fuelFail1: 1, hydProxi: 1, standbyPitotFail: 1 };
  assert.deepEqual(lines(dead), ["DC BUS 2 FAIL"]);
  assert.deepEqual(lines({ ...dead, fuelFail2: 1 }), ["R FUEL QTY FAIL", "DC BUS 2 FAIL"]);
  assert.ok(lines({ ...dead, busVolts2: 28 }).length >= 4);
});

test("an engine that stops takes its messages with it, those that stood there too", () => {
  const broken = { generatorFail1: 1, ecuFail1: 1, ecuFail2: 1 };
  assert.deepEqual(lines({}, cruise, broken).sort(), ["L DC GEN FAIL", "L-R ENG ECU FAIL"]);
  assert.deepEqual(lines({ nh1: 5, condition1: 0 }, cruise, broken).sort(), ["L PACK INOP", "R ENG ECU FAIL"]);
});

test("on the ground one standing engine silences its own part only", () => {
  const taxi = { ...RUNS, speed: 5, height: 0, power1: 0, power2: 0, tq1: 5, tq2: 5,
    generatorHot1: 1, generatorHot2: 1 };
  assert.ok(lines(taxi, ground).includes("L-R DC GEN OVHT"));
  assert.ok(lines({ ...taxi, nh1: 5, np1: 0 }, ground).includes("R DC GEN OVHT"));
});
