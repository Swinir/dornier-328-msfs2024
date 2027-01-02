/** The engine display: the messages of the brakes, the steering and the flight controls. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { eicas } from "../src/eicas/eicas.ts";
import type { Seen } from "../src/eicas/sources.ts";
import { HEALTHY_ONE, HEALTHY_PAIRS } from "../src/kit/air.ts";
import { HEALTHY } from "../src/kit/hydraulics.ts";

const shown = eicas(1), { cruise } = shown.samples;
/** The lines that a flight gets with this change, each with its colour. */
function lines(changed: Partial<Seen>, seconds = 3): string[] {
  const memory = shown.start(), seen = new Set<string>();
  const step = (more: Partial<Seen>) => shown.step({ ...cruise, ...HEALTHY, ...HEALTHY_ONE, ...HEALTHY_PAIRS, ...more }, memory, 0.1);
  for (let i = 0; i < 10; i++) step({});
  for (let i = 0; i < seconds * 10; i++) {
    const { window } = step(changed);
    if (i > seconds * 10 - 20) for (const { text, colour } of window.rows) if (text && text !== "END") seen.add(`${text} ${colour}`);
  }
  return [...seen].sort();
}

test("a brake is hot from 135 degrees, or when its trend goes there: page 714 of the manual", () => {
  const hot = ["BRK TEMP HIGH amber"];
  assert.deepEqual(lines({ brakeHeat2: 134 }), []);
  assert.deepEqual(lines({ brakeHeat2: 136 }), hot);
  assert.deepEqual(lines({ brakeHeat2: 115, brakeTrend2: 10 }), []);
  assert.deepEqual(lines({ brakeHeat2: 115, brakeTrend2: 40 }), hot);
  assert.deepEqual(lines({ brakeHeat4: 150, brakeTrend4: -90 }), hot);
  assert.deepEqual(lines({ brakeHeat4: 401 }), ["BRK MAINT amber", ...hot]);
});

test("a dead probe takes its brake out of the messages and has its own", () => {
  assert.deepEqual(lines({ brakeHeat3: 450, brakeDead3: 1 }), ["BRK TEMP INOP cyan"]);
});

test("without our systems the simulator's own temperatures count", () => {
  assert.deepEqual(lines({ systems: 0, brake1: 20, brake2: 130 }), ["BRK TEMP HIGH amber"]);
});

test("the steering and the proximity switches have a line for each failure", () => {
  assert.deepEqual(lines({ bypassFail: 1 }), ["NWS BYPASS FAIL amber"]);
  assert.deepEqual(lines({ steeringStart: 1 }), ["NWS PWR UP FAIL amber"]);
  assert.deepEqual(lines({ hydProxi: 1, weightSwitch: 1 }), ["PROXI HYD SINGLE cyan"]);
  assert.deepEqual(lines({ hydProxi: 2, weightSwitch: 1, lockSwitch: 1 }), ["PROXI SYSTEM amber"]);
  assert.deepEqual(lines({ switchUnit: 1 }), ["PROXI SYSTEM amber"]);
});

test("a system of the weight on wheels that is lost has a blue line, and the ground is what the aircraft is told", () => {
  assert.deepEqual(lines({ weightLost1: 1, weightLost2: 1 }), ["WOW 1 INOP cyan", "WOW 2 INOP cyan"]);
  const packs = (more: Partial<Seen>) => lines({ ground: 1, ...more }).includes("AIR COND ON cyan");
  assert.deepEqual([packs({}), packs({ weightWrong: 1 }), packs({ weightWrong: 1, systems: 0 })], [true, false, true]);
});

test("a parted control, a trim and the stall warning have their lines", () => {
  for (const [changed, line] of [
    [{ aileronsParted: 1 }, "AIL DISCONNECT amber"], [{ elevatorsParted: 1 }, "ELEV DISCONNECT amber"],
    [{ tabsApart: 1 }, "PITCH TRIM ASYM amber"], [{ trimFast: 1 }, "TRIM SPEED FAST amber"],
    [{ trimSlow: 1 }, "TRIM SPEED SLOW amber"], [{ shakerFail1: 1 }, "L SHAKER FAIL amber"],
    [{ shakerFail1: 2, shakerFail2: 1 }, "L-R SHAKER FAIL amber"], [{ pusherFail: 1 }, "PUSHER FAIL amber"],
    [{ pusherFail: 1, pusherOff: 1 }, "PUSH DISARM cyan"], [{ pusherDisarmed: 1 }, "PUSH DISARM cyan"],
  ] as [Partial<Seen>, string][]) assert.deepEqual(lines(changed), [line]);
  assert.deepEqual(lines({ pusherFail: 4, shakerFail1: 3, vaneFail1: 5 }), [], "a plan is no failure yet");
});

// PDF pages 327 and 329
test("a pusher that keeps its clean angle or stays forward, and vanes that disagree, have their lines", () => {
  const ice = "SHAKER-PUSHER ICE cyan";
  assert.deepEqual(lines({ pusherIce: 1, horns1: 1, horns2: 1 }), ["PUSHER NO ICE amber", ice]);
  assert.deepEqual(lines({ pusherIce: 1, horns1: 1 }), [ice], "both horns' heaters are on first");
  assert.deepEqual(lines({ resetFail: 1 }), ["PUSH RESET FAIL amber"]);
  assert.deepEqual(lines({ vanesApart: 1 }, 14), []);
  assert.deepEqual(lines({ vanesApart: 1 }, 18), ["AOA MISCOMPARE amber"]);
  assert.deepEqual(lines({ vanesApart: 1, vaneFail1: 1 }, 18), ["L AOA FAIL amber", "R SHAKER ONSIDE cyan"]);
});

test("a vane that is lost leaves the other side's shaker with its own one alone", () => {
  assert.deepEqual(lines({ vaneFail1: 1 }), ["L AOA FAIL amber", "R SHAKER ONSIDE cyan"]);
  assert.deepEqual(lines({ vaneFed2: 0 }), ["L SHAKER ONSIDE cyan", "R AOA FAIL amber"]);
  assert.deepEqual(lines({ vaneFail1: 1, vaneFail2: 1 }), ["L-R AOA FAIL amber"]);
});

test("the right tab has a pointer only when it is apart from the left one, and both are amber: page 644", () => {
  const trims = (more: Partial<Seen>) => shown.step({ ...cruise, tab1: 7, tab2: 4, ...more }, shown.start(), 0.1).flight.trims;
  const apart = trims({ tabsApart: 1 });
  assert.deepEqual([apart.elevator, apart.right, apart.colour], [7, 4, "amber"]);
  const alike = trims({});
  assert.deepEqual([alike.right, alike.colour], [undefined, "white"]);
  assert.equal(trims({ tabsApart: 1, elevatorSignal2: 0 }).right, undefined);
});
