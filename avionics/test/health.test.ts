/** Which avionics unit works, which one a side uses, and when two of them disagree. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { altimetersApart, apart, heightsApart, type Shown, WRONG } from "../src/kit/apart.ts";
import { acquired, attitude, channel, generator, NORMAL, turned, unit, units, warner, working, works }
  from "../src/kit/health.ts";

const ALL = ["adc", "ahrsMain", "ahrsAux", "ahrs", "iac", "sg", "fwc", "dauA", "dauB", "radar", "radarWrong"] as const;
const WELL = { ...working(...ALL), ...NORMAL };

test("a unit needs its power and no failure, and a planned failure is none yet", () => {
  assert.ok(works(WELL, "adc", 1) && works(WELL, "adc", 2));
  for (const [changed, one, two] of [[{ adcFed1: 0 }, false, true], [{ adcFail2: 1 }, true, false],
    [{ adcFail1: 2 }, false, true], [{ adcFail1: 3, adcFail2: 6 }, true, true]] as const) {
    const now = { ...WELL, ...changed };
    assert.deepEqual([works(now, "adc", 1), works(now, "adc", 2)], [one, two], JSON.stringify(changed));
  }
});

test("an attitude unit lives on either supply; an avionics computer takes its parts with it", () => {
  const lives = (changed: object) => attitude({ ...WELL, ...changed }, 1);
  assert.deepEqual([lives({ ahrsMainFed1: 0 }), lives({ ahrsAuxFed1: 0 }), lives({ ahrsMainFed1: 0, ahrsAuxFed1: 0 }),
    lives({ ahrsFail1: 1 })], [true, true, false, false]);
  const parts = (changed: object) => [generator({ ...WELL, ...changed }, 2), warner({ ...WELL, ...changed }, 2)];
  assert.deepEqual([parts({ iacFed2: 0 }), parts({ iacFail2: 1 }), parts({ sgFail2: 1 }), parts({ fwcFail2: 1 })],
    [[false, false], [false, false], [false, true], [true, false]]);
});

test("the knob DAU moves one unit to its channel B, a dead panel leaves all on NORM", () => {
  const at = (sourceDau: number, more: object = {}) => {
    const now = { ...WELL, sourceDau, ...more };
    return [channel(now, 1), channel(now, 2)];
  };
  assert.deepEqual([at(0), at(1), at(2)], [["dauB", "dauA"], ["dauA", "dauA"], ["dauA", "dauB"]]);
  assert.deepEqual(at(0, { reversionFail: 1 }), ["dauA", "dauA"]);
  const lost = { ...WELL, dauAFail1: 1 };
  assert.deepEqual([acquired(lost, 1), acquired(lost, 2), acquired({ ...lost, sourceDau: 0 }, 1)], [false, true, true]);
  assert.deepEqual([0, 1, 2].map(sourceSg => unit(turned({ ...WELL, sourceSg }, "sourceSg"), 2)), [1, 2, 2]);
});

test("two units disagree only beyond the limits, and only where both show a value", () => {
  const none: Shown = { pitch: 2, bank: -3, heading: 355, speed: 140, altitude: 3000, lateral: 0, slope: 0,
    height: 800 };
  const flags = (other: Shown, one = none) =>
    Object.entries(apart(one, { ...none, ...other })).filter(it => it[1]).map(it => it[0]);
  for (const [within, beyond, flag] of [
    [{ pitch: 7 }, { pitch: 7.1 }, "ATT"], [{ bank: 3 }, { bank: 3.1 }, "ATT"],
    [{ heading: 5 }, { heading: 5.1 }, "HDG"], [{ speed: 160 }, { speed: 160.1 }, "IAS"],
    [{ altitude: 2800 }, { altitude: 2799 }, "ALT"], [{ lateral: 0.5 }, { lateral: -0.51 }, "LOC"],
    [{ slope: 0.66 }, { slope: 0.67 }, "GS"], [{ height: 910 }, { height: 925 }, "RA"],
  ] as const) {
    assert.deepEqual([flags(within), flags(beyond)], [[], [flag]], flag);
    const gone = Object.fromEntries(Object.keys(beyond).map(key => [key, undefined]));
    assert.deepEqual(flags(beyond, { ...none, ...gone }), [], flag);
  }
});

test("radio heights may differ by 10 ft and an eighth of their mean", () => {
  assert.deepEqual([heightsApart(100, 122), heightsApart(100, 126), heightsApart(0, 10), heightsApart(0, 11)],
    [false, true, false, true]);
  // a wrong one is found at every height that they measure
  for (const feet of [0, 50, 400, 2500]) {
    assert.ok(altimetersApart({ ...WELL, radarWrongFail2: 1 }, feet), String(feet));
    assert.ok(!altimetersApart(WELL, feet));
  }
  assert.ok(!altimetersApart({ ...WELL, radarWrongFail2: 1 }, 2501));
  assert.ok(!altimetersApart({ ...WELL, radarWrongFail2: 1, radarFail1: 1 }, 400), "one alone has nothing to compare");
  const wrong = apart({ pitch: 0, bank: 0, heading: 0, speed: 0, altitude: 0, lateral: 0, slope: 0, height: 100 },
    { ...WRONG, height: 100 * (1 + WRONG.part) + WRONG.height });
  assert.ok(Object.values(wrong).every(Boolean), "each wrong unit is beyond its limit");
});

test("every failure that is asked for is one that the systems know", () => {
  const known = readFileSync(new URL("../../systems/core/src/faults.rs", import.meta.url), "utf8");
  const asked = Object.values(units("adc", "ahrs", "iac", "sg", "fwc", "dauA", "dauB", "control", "radar", "adcWrong",
    "ahrsWrong", "radarWrong", "navWrong", "engineApart", "fuelApart", "probe", "com", "nav", "dme",
    "adf", "atc", "rmu") as Record<string, readonly [string, string]>)
    .map(one => one[0]).filter(name => name.startsWith("L:"));
  assert.equal(asked.length, 44);
  for (const name of [...asked, "L:DO328_FAIL_DAU_DIFF_TRIM", "L:DO328_FAIL_DAU_DIFF_AIR", "L:DO328_FAIL_REV_CTRL",
    "L:DO328_FAIL_FWC_DIFF"]) {
    assert.ok(known.includes(`"${name.replace("L:DO328_FAIL_", "")}"`), name);
  }
});
