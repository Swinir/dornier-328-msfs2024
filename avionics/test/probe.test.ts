/** The two sensors of the air temperature probe, and what goes with them: quick reference handbook, PDF page 297. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { eicas } from "../src/eicas/eicas.ts";
import { mfd } from "../src/mfd/mfd.ts";
import { pfd } from "../src/pfd/pfd.ts";
import { airPage } from "../src/small/fms_more.ts";
import { SAMPLES } from "../src/small/fms_sources.ts";
import { shows } from "./fake.ts";

const lost = (text: readonly string[]) => text.filter(one => /^-+$|^-\.--$/.test(one)).length;

test("each sensor has its message, and the data channels one of their own", () => {
  const said = (changed: object) => shows(eicas(1), "cruise", changed);
  assert.ok(said({ probeFail2: 1 }).includes("TAT PROBE 2 FAIL"));
  assert.ok(!said({ probeFail2: 1 }).includes("TAT PROBE 1 FAIL"));
  assert.ok(said({ airApart: 1 }).includes("MISCMP-CPCS/OXY"));
  assert.ok(!said({ airApart: 1, dauBFail1: 1 }).includes("MISCMP-CPCS/OXY"));
  assert.ok(said({ packStarved1: 1 }).includes("L PACK FAIL"));
});

test("a pilot loses temperature, true airspeed and Mach number with the own sensor", () => {
  const map = (changed: object) => lost(shows(mfd(1), "map", changed));
  assert.equal(map({ probeFail1: 1 }) - map({}), 2);
  assert.equal(map({ probeFail2: 1 }), map({}));
  const tape = (changed: object) => shows(pfd(1), "cruise", changed).includes("-.--");
  assert.deepEqual([tape({}), tape({ probeFail1: 1 }), tape({ probeFail2: 1 }), tape({ probeFail1: 1, sourceAdc: 2 })],
    [false, true, false, false]);
});

test("the automatic torque goes with both", () => {
  const torque = (changed: object) => {
    const screen = eicas(1), memory = screen.start(), now = { ...screen.samples.ground, ...changed };
    for (const key of ["key2", "key2"] as const) {
      screen.step(now, memory, 0.1);
      screen.step({ ...now, [key]: 1 }, memory, 0.1);
    }
    const { rating, menu } = screen.step(now, memory, 0.1);
    return [rating, menu.torque?.left];
  };
  assert.deepEqual(torque({ probeFail1: 1 }), ["CLB", "85.0"]);
  assert.deepEqual(torque({ probeFail1: 1, probeFail2: 1 }), ["CLB", "---"]);
});

test("the flight management unit has its air data while one sensor lives", () => {
  const page = (changed: object) => JSON.stringify(airPage({ ...Object.values(SAMPLES)[0], ...changed }));
  assert.equal(page({ probeFail2: 1 }), page({}));
  assert.ok(!page({}).includes("---") && /230\/-\.--M.*---/.test(page({ probeFail1: 1, probeFail2: 1 })));
});
