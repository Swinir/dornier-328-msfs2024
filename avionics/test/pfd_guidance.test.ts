/** The primary flight display's modes, navigation sources and compass. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { modes } from "../src/pfd/modes.ts";
import { pfd } from "../src/pfd/pfd.ts";

type Change = Partial<ReturnType<typeof pfd>["samples"]["cruise"]>;
const SHOWN = [pfd(1), pfd(2)], { cruise, approach } = SHOWN[0].samples;

function fly(sample: string, changes: [Change, number][] = [[{}, 4]], side = 1) {
  const shown = SHOWN[side - 1], memory = shown.start(), samples: Record<string, any> = shown.samples;
  let now = samples[sample], picture = shown.step(now, memory, 0.05);
  for (const [change, seconds] of changes) {
    now = { ...now, ...change };
    for (let i = 0; i < seconds * 20; i++) picture = shown.step(now, memory, 0.05);
  }
  return picture;
}
const four = (change: Change, from = cruise) => Object.values(modes({ ...from, ...change }, ""));

test("the modes flown and armed", () => {
  assert.deepEqual(four({}), ["VOR", "HDG", "ALT", ""]);
  assert.deepEqual(four({ hdgMode: 0, navMode: 0, altMode: 0 }), ["", "ROL", "PIT", ""]);
  assert.deepEqual(four({ altMode: 0, vsMode: 1, altArm: 1, gsArm: 1, loc1: 1 }), ["LOC", "HDG", "VS", "AL-GS"]);
  assert.deepEqual(four({ gps: 1, hdgMode: 0, altMode: 0, flchMode: 1, altArm: 1 }), ["", "LNAV", "FLCH", "ASEL"]);
  assert.deepEqual(four({}, approach), ["", "LOC", "GS", ""]);
  assert.deepEqual(four({ ap: 0, fd: 0 }), ["", "", "", ""]);
});

test("command bars: with the director, not for the two basic modes, not when switched off", () => {
  assert.ok(fly("cruise").ball.bars);
  assert.equal(fly("cruise", [[{ hdgMode: 0, navMode: 0, altMode: 0 }, 1]]).ball.bars, undefined);
  assert.equal(fly("cruise", [[{ directorOff: 1 }, 1]]).ball.bars, undefined);
  const { bars } = fly("arc").ball;                                            // pitch 5 to 6.5 up, left bank 14 to 20
  assert.deepEqual([bars!.up, bars!.right], [1.5, -6]);
});

test("take-off on the ground, go-around in the air", () => {
  assert.equal(fly("takeoff").mode.vertical, "T/O");
  assert.equal(fly("approach", [[{ takeoff: 1, gsActive: 0 }, 6]]).mode.vertical, "GA");
});

test("the autopilot's word flashes red for two seconds when it goes off", () => {
  assert.equal(fly("cruise").mode.autopilot, "on");
  assert.equal(fly("cruise", [[{ ap: 0 }, 0.1]]).mode.autopilot, "off");
  assert.equal(fly("cruise", [[{ ap: 0 }, 3]]).mode.autopilot, undefined);
});

test("the couple arrow points to the pilot who steers, or to both", () => {
  assert.equal(fly("cruise").mode.arrow, "\u2190");
  assert.equal(fly("cruise", [[{ couple: 1 }, 1]]).mode.arrow, "\u2192");
  assert.equal(fly("approach", [[{ loc2: 1, ident2: "IAL" }, 1]]).mode.arrow, "\u2190\u2192");
});

test("deviation: dots, sides and the turned localizer", () => {
  const { rose, deviations } = fly("approach");
  assert.ok(Math.abs(deviations!.lateral!.at! - 14 / 127 * 2.5) < 1e-9);
  assert.ok(deviations!.slope!.beam! < 0);                                     // the path is above the aircraft
  assert.equal(rose.course!.to, 0);                                            // a localizer has no TO
  assert.ok(fly("approach", [[{ heading: 14 }, 1]]).deviations!.lateral!.at! < 0);
  assert.equal(fly("approach", [[{ cdi1: 127 }, 1]]).deviations!.lateral!.at, 2.4);
  assert.equal(fly("approach", [[{ flag1: 0 }, 1]]).deviations!.slope!.failed, true);
  assert.equal(fly("cruise").deviations!.lateral, undefined);                  // a VOR has no scale under the ball
  assert.equal(fly("cruise").rose.course!.to, 1);
});

test("the compass counts across north", () => {
  const { rose } = fly("cruise", [[{ heading: 355, selHeading: 5, obs1: 350, radial1: 190, track: 2 }, 1]]);
  assert.equal(rose.bug!.angle, 10);
  assert.equal(rose.course!.angle, -5);
  assert.equal(rose.track!.angle, 7);
  assert.equal(rose.bearings[0]!.angle, 15);
  assert.deepEqual(rose.labels.find(one => one.text === "N"), { angle: 5, text: "N" });
  assert.equal(fly("cruise", [[{ selHeading: 360 }, 1]]).rose.bugText, "360");
});

test("the format key gives the arc, where a far heading bug becomes an arrow", () => {
  const { rose } = fly("arc");
  assert.equal(rose.reach, 62);
  assert.equal(rose.bug!.off, 1);
  assert.equal(fly("arc", [[{ selHeading: 300 }, 1]]).rose.bug!.off, -1);
  assert.equal(fly("arc", [[{ format: 0 }, 1], [{ format: 1 }, 1]]).rose.reach, 130);
});

test("bearing keys step through the sources; a silent station has no pointer", () => {
  const push = (times: number) =>
    Array.from({ length: times * 2 }, (_, i): [Change, number] => [{ bearing1: i % 2 ? 0 : 1 }, 0.2]);
  const names = [0, 1, 2, 3, 4].map(times => fly("cruise", push(times)).rose.bearings[0]?.name);
  assert.deepEqual(names, ["VOR1", "ADF1", "FMS", undefined, "VOR1"]);
  assert.equal(fly("cruise", push(1)).rose.bearings[0]!.angle, undefined);
  assert.equal(fly("approach").rose.bearings[0]!.angle, undefined);            // tuned to a localizer
});

test("the captain's source follows the simulator, the first officer's his keys", () => {
  assert.equal(fly("cruise").rose.name.text, "VOR1");
  const left = fly("arc").rose;
  assert.deepEqual([left.name.text, left.name.colour, left.previewName?.text], ["FMS", "magenta", "LOC1"]);
  const idle: [Change, number] = [{ vlKey: 0, fmsKey: 0 }, 0.2], vl: [Change, number] = [{ vlKey: 1 }, 0.2];
  assert.equal(fly("cruise", [idle], 2).rose.name.text, "VOR2");
  const crossed = fly("cruise", [idle, vl], 2).rose.name;
  assert.deepEqual([crossed.text, crossed.colour], ["VOR1", "amber"]);         // both pilots on one receiver
  assert.equal(fly("cruise", [idle, vl, idle, vl], 2).rose.name.text, "VOR2");
  const fms: [Change, number] = [{ fmsKey: 1, wpId: "KORAX" }, 0.2], preview = fly("cruise", [idle, fms, vl], 2);
  assert.deepEqual([preview.rose.name.text, preview.rose.previewName?.text], ["FMS", "VOR2"]);
});

test("no signal: red name, no bar, dashes for the distance", () => {
  const { rose } = fly("cruise", [[{ has1: 0 }, 1]]);
  assert.deepEqual([rose.name.colour, rose.course!.lateral, rose.distance, rose.ident],
    ["red", undefined, "---NM", ""]);
  assert.equal(fly("cruise").rose.distance, "53.8NM");
});
