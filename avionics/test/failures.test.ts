/** The flight and navigation displays, the radio units and the reversionary knobs when a unit behind them is gone or
 * wrong. The engine display has eicas_avionics.test.ts. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { WRONG } from "../src/kit/apart.ts";
import { mfd } from "../src/mfd/mfd.ts";
import { pfd } from "../src/pfd/pfd.ts";
import type { Now } from "../src/pfd/sources.ts";
import { rmu } from "../src/small/rmu.ts";
import { shows } from "./fake.ts";

type Change = Partial<Now>;
/** A flight display after `seconds` in which the changes held. */
function fly(changed: Change, side = 1, sample: "approach" | "cruise" | "dual" | "upset" = "approach", seconds = 8) {
  const shown = pfd(side), memory = shown.start(), now = { ...shown.samples[sample], ...changed };
  let picture = shown.step(now, memory, 0.1);
  for (let gone = 0; gone < seconds; gone += 0.1) picture = shown.step(now, memory, 0.1);
  return picture;
}

test("a dead air data computer takes the tapes of its side, the knob gives them back", () => {
  const flags = (changed: Change, side = 1) => {
    const { speed, altitude, vertical, ball } = fly(changed, side);
    return [speed.fail, altitude.fail, vertical.fail, ball.fail].map(Boolean);
  };
  assert.deepEqual(flags({ adcFail1: 1 }), [true, true, true, false]);
  assert.deepEqual(flags({ adcFed1: 0 }), [true, true, true, false]);
  assert.deepEqual(flags({ adcFail1: 1 }, 2), [false, false, false, false]);
  assert.deepEqual(flags({ adcFail1: 1, sourceAdc: 2 }), [false, false, false, false]);
  assert.deepEqual(flags({ adcFail1: 1, sourceAdc: 2, reversionFail: 1 }), [true, true, true, false]);
  assert.deepEqual(flags({ adcFail1: 4 }), [false, false, false, false], "only planned");
});

test("a dead attitude unit takes the ball and the compass", () => {
  const flags = (changed: Change, side = 1) => {
    const { ball, rose, speed } = fly(changed, side);
    return [ball.fail, rose.fail, speed.fail].map(Boolean);
  };
  assert.deepEqual(flags({ ahrsFail1: 1 }), [true, true, false]);
  assert.deepEqual(flags({ ahrsMainFed1: 0 }), [false, false, false], "it lives on its other supply");
  assert.deepEqual(flags({ ahrsMainFed1: 0, ahrsAuxFed1: 0 }), [true, true, false]);
  assert.deepEqual(flags({ ahrsFail1: 1 }, 2), [false, false, false]);
  assert.deepEqual(flags({ ahrsFail1: 1, sourceAtt: 2 }), [false, false, false]);
  assert.ok(shows(pfd(1), "approach", { ahrsFail1: 1 }).includes("ATT\nFAIL"));
});

test("a dead symbol generator leaves a cross on the screens of its side", () => {
  for (const make of [pfd, mfd]) {
    const words = (side: number, changed: object) =>
      shows(make(side) as any, make === pfd ? "approach" : "map", changed).length > 0;
    assert.deepEqual([words(1, { sgFail1: 1 }), words(2, { sgFail1: 1 }), words(1, { iacFed1: 0 }),
      words(1, { sgFail1: 1, sourceSg: 2 }), words(2, { sgFail1: 1, sourceSg: 0 })], [false, true, false, true, false]);
  }
});

test("both pilots see which value the units disagree on", () => {
  for (const side of [1, 2]) {
    const apart = (changed: Change, sample: "approach" | "dual" = "approach") => fly(changed, side, sample).apart;
    assert.deepEqual(apart({}), []);
    assert.deepEqual(apart({}, "dual"), []);
    assert.deepEqual(apart({ ahrsWrongFail2: 1 }), ["ATT", "HDG"]);
    assert.deepEqual(apart({ adcWrongFail1: 1 }), ["IAS", "ALT"]);
    assert.deepEqual(apart({ radarWrongFail2: 1 }), ["RA"]);
    assert.deepEqual(apart({ radarWrongFail2: 1, radio: 2501 }), []);
    assert.deepEqual(apart({ navWrongFail1: 1, cdi2: 14, gsi2: -20 }, "dual"), ["LOC", "GS"]);
    assert.deepEqual(apart({ engineApartFail2: 1 }), ["ENG"]);
    assert.deepEqual(apart({ engineApartFail2: 1, dauBFail2: 1 }), [], "one channel has nothing to compare");
    assert.deepEqual(apart({ warningsApart: 1 }), ["FWC"]);
    // both sides on one unit agree, and a dead unit shows nothing that could differ
    assert.deepEqual(apart({ adcWrongFail1: 1, sourceAdc: 0 }), []);
    assert.deepEqual(apart({ adcWrongFail1: 1, adcFail2: 1 }), []);
  }
});

test("a word of the comparison flashes for five seconds, and only three stay in a steep attitude", () => {
  const shown = pfd(1), memory = shown.start(), lit: boolean[] = [];
  for (let i = 0; i < 100; i++) {
    const { apart } = shown.step({ ...shown.samples.approach, adcWrongFail2: 1 }, memory, 0.1);
    lit.push(apart.includes("IAS"));
  }
  assert.ok(lit.slice(5, 45).includes(false) && lit.slice(5, 45).includes(true));
  assert.ok(lit.slice(55).every(Boolean));
  assert.deepEqual(fly({ adcWrongFail1: 1, ahrsWrongFail2: 1, engineApartFail1: 1 }, 1, "upset").apart,
    ["ATT", "IAS", "ALT"]);
});

test("a wrong unit shows its wrong value on its own side", () => {
  const [mine, theirs] = [1, 2].map(side => fly({ ahrsWrongFail2: 1 }, side).rose.nose);
  assert.notDeepEqual(mine, theirs);
  assert.deepEqual(fly({ ahrsWrongFail2: 1, sourceAtt: 0 }, 2).rose.nose, mine);
});

test("one radio altimeter stands in for the other", () => {
  const height = (changed: Change) => fly(changed).ball.radio?.text;
  assert.equal(height({ radarFail1: 1 }), height({}));
  assert.notEqual(height({}), undefined);
  assert.equal(height({ radarFail1: 1, radarFed2: 0 }), "RA");
  assert.notEqual(height({ radarFail1: 1, radarWrongFail2: 1 }), height({}));
});

test("without its display controller a side shows what the other chose, without both dashes", () => {
  const bug = (changed: Change) =>
    shows(pfd(1), "cruise", { selHeading: 40, crossHeading: 120, ground: 0, ...changed });
  assert.ok(bug({}).some(one => one.includes("040")) && !bug({}).some(one => one.includes("120")));
  const other = bug({ controlFail1: 1 });
  assert.ok(other.some(one => one.includes("120")) && !other.some(one => one.includes("040")));
  const none = bug({ controlFail1: 1, controlFail2: 1 });
  assert.ok(!none.some(one => /040|120/.test(one)) && none.some(one => one.includes("---")));
});

test("the navigation display loses heading, air data and the systems with their units", () => {
  const words = (changed: object, side = 1) => shows(mfd(side), "map", changed);
  assert.ok(!words({}).includes("HDG\nFAIL") && words({}).includes("298"));
  assert.ok(words({ ahrsFail1: 1 }).includes("HDG\nFAIL") && !words({ ahrsFail1: 1 }, 2).includes("HDG\nFAIL"));
  assert.ok(!words({ adcFail1: 1 }).includes("298") && words({ adcFail1: 1 }, 2).includes("298"));
  assert.ok(words({ adcFail1: 1, sourceAdc: 2 }).includes("298"));
  assert.ok(words({ adcWrongFail1: 1 }).includes(String(298 + WRONG.speed)));
  assert.deepEqual([0, 1, 2].map(sourceSg => words({ sourceSg }).filter(one => /^SG/.test(one))),
    [["SG1"], [], ["SG2"]]);
  assert.deepEqual(words({ sourceSg: 2, reversionFail: 1 }).filter(one => /^SG/.test(one)), []);
  const page = (changed: object) => shows(mfd(1, "FUEL"), "map", changed).length;
  assert.equal(page({ dauAFail1: 1 }), page({}));
  assert.ok(page({ dauAFail1: 1, dauAFail2: 1 }) < page({}));
});

test("the radio unit's pages: heading, radio and engine without their units", () => {
  const words = (sample: string, changed: object = {}) => shows(rmu(1), sample, changed);
  assert.ok(!words("navigation").includes("FAIL") && words("navigation", { ahrsFail1: 1 }).includes("FAIL"));
  assert.ok(!words("navigation", { ahrsFail2: 1 }).includes("FAIL"));
  assert.ok(words("navigation").includes("57.2") && !words("navigation", { navFed1: 0 }).includes("57.2"));
  // one channel is enough for the engines
  assert.ok(words("engine", { dauAFail1: 1 }).includes("85.2") && !words("silent").includes("85.2"));
  assert.ok(words("silent").includes("84.7"));
});

test("unit 2 opens the engine page when the engine screen has lost its picture or its data", () => {
  const page = (changed: object, side = 2) => {
    const shown = rmu(side), memory = shown.start(), now = { ...shown.samples.flight, ...changed };
    shown.step(now, memory, 0.1);
    return shown.step(now, memory, 0.1).page;
  };
  for (const [changed, wanted] of [
    [{}, "radios"], [{ sgFail1: 1 }, "engine"], [{ iacFed1: 0 }, "engine"], [{ sgFail2: 1 }, "radios"],
    [{ sgFail1: 1, sourceSg: 2 }, "radios"], [{ dauAFail1: 1 }, "engine"], [{ dauAFail1: 1, sourceDau: 0 }, "radios"],
    [{ dauBFail1: 1 }, "radios"], [{ eicasFed: 0, standIn1: 2 }, "radios"],
    [{ eicasFed: 0, standIn1: 2, reversionFail: 1 }, "engine"],
  ] as const) assert.equal(page(changed), wanted, JSON.stringify(changed));
  assert.equal(page({ sgFail1: 1 }, 1), "radios");
});
