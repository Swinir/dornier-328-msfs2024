/** The primary flight display's decisions, looked at in the picture that `step` makes. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { climb, rung } from "../src/pfd/altitude.ts";
import { height, steep } from "../src/pfd/attitude.ts";
import { wheels } from "../src/pfd/flash.ts";
import { unit } from "../src/kit/health.ts";
import { pfd } from "../src/pfd/pfd.ts";
import { localizer } from "../src/pfd/radio.ts";
import { highest, shaker } from "../src/pfd/speed.ts";
import { SPEED } from "../src/pfd/layout.ts";
import { shows } from "./fake.ts";

type Change = Partial<ReturnType<typeof pfd>["samples"]["cruise"]>;
const SHOWN = [pfd(1), pfd(2)];

/** Flies a sample through the changes, each of which lasts so many seconds and keeps those before it. */
function fly(sample: string, changes: [Change, number][] = [[{}, 4]], side = 1) {
  const shown = SHOWN[side - 1], memory = shown.start(), samples: Record<string, any> = shown.samples;
  let now = samples[sample], picture = shown.step(now, memory, 0.05);
  for (const [change, seconds] of changes) {
    now = { ...now, ...change };
    for (let i = 0; i < seconds * 20; i++) picture = shown.step(now, memory, 0.05);
  }
  return picture;
}
const close = (is: number | undefined, wanted: number, by = 0.6) =>
  assert.ok(is !== undefined && Math.abs(is - wanted) <= by, `${is} is not ${wanted}`);

test("counters roll one wheel into the next", () => {
  assert.deepEqual(wheels(124, 10, 9, 2), [{ digit: 1, roll: 0 }, { digit: 2, roll: 0 }]);
  const nearly = wheels(199.5, 10, 9, 2);                   // 199 to 200 moves both
  assert.deepEqual(nearly.map(one => [one.digit, one.roll]), [[1, 0.5], [9, 0.5]]);
  assert.deepEqual(wheels(9990, 100, 80, 3).map(one => one.roll), [0.5, 0.5, 0.5]);
});

test("the speed tape shows the speeds around the aircraft's", () => {
  const { speed } = fly("approach"), labels = speed.marks.map(one => one.label);
  assert.equal(labels[0], "90");
  assert.equal(labels.at(-1), "160");
  assert.deepEqual(speed.bugs.map(one => one.label), ["FLO"]);
  assert.ok(fly("ground").speed.marks.every(one => one.label === "" || Number(one.label) >= 30));
  const fast = fly("cruise").speed.marks;                   // above 200 only every second mark has its figure
  assert.deepEqual(fast.map(one => one.label).filter(label => Number(label) > 200), ["220", "240"]);
});

test("speed limits", () => {
  assert.equal(highest(200, 0.3, 0), 270);
  assert.equal(highest(180, 0.3, 1), 200);                  // the gear handle is down
  close(highest(220, 0.55, 0), 236);                        // high up the Mach number counts
  assert.equal(shaker(100, 16, 16, 0), 107);
  assert.ok(shaker(150, 2, 16, 0) < 90);
  assert.equal(fly("cruise", [[{ ias: 272 }, 9]]).speed.colour, "red");
  assert.equal(fly("cruise", [[{ ias: 265, mach: 0.45 }, 9]]).speed.colour, "white");
  assert.equal(fly("ground").speed.under, undefined);       // no shaker on the ground
});

test("a selected speed over VMO is moved down to it, by the knob of the autopilot that flies", () => {
  const moved = (change: Change) => fly("cruise", [[change, 1]]).send.filter(([name]) => /IAS|SPD/.test(name));
  assert.deepEqual(moved({ selSpeed: 280, guided: 1 }), [["L:DO328_IAS_SELECT", "number", 270]]);
  assert.deepEqual(moved({ selSpeed: 280 }), [["K:AP_SPD_VAR_SET", "number", 270]]);
  assert.deepEqual(moved({ selSpeed: 270 }), []);
  assert.deepEqual(moved({ selSpeed: 240, ias: 220, mach: 0.56 }), [["K:AP_SPD_VAR_SET", "number", 231]]);
  assert.deepEqual(moved({ selSpeed: 240, gear: 1 }), []);  // the gear's limit is not VMO
  assert.deepEqual(moved({ selSpeed: 280, failSpeed: 1 }), []);
  // the test of the air data computers shows a made-up airspeed
  assert.deepEqual(moved({ selSpeed: 200, ias: 220, mach: 0.4, test1: 2 }), []);
});

test("the speed trend looks ten seconds ahead and warns early", () => {
  const shown = SHOWN[0], memory = shown.start(), now = { ...shown.samples.cruise };
  now.ias = 240;
  now.mach = 0.4;
  let picture = shown.step(now, memory, 0.05);
  for (let i = 0; i < 200; i++) {
    now.ias += 0.1;                                         // two knots a second
    picture = shown.step(now, memory, 0.05);
  }
  close(picture.speed.trend, 20 * 4.85, 2);
  assert.equal(picture.speed.colour, "amber");
  assert.equal(fly("cruise").speed.trend, 0);
});

test("values stay unknown on the ground until their knob is turned", () => {
  const texts = ({ speed, altitude, rose }: ReturnType<typeof fly>) =>
    [speed.chosen?.text, altitude.chosen?.text, rose.bugText];
  assert.deepEqual(texts(fly("ground")), ["---", "-----", "---"]);
  const turned = { selSpeed: 120, selHeading: 90, selAltitude: 5000 };
  assert.deepEqual(texts(fly("ground", [[{}, 1], [turned, 1]])), ["120", "5000", "090"]);
});

test("take-off speeds: caution, V1 in the window, bugs that go when passed", () => {
  assert.equal(fly("ground").speed.foot.text, "VSPD");
  assert.equal(fly("takeoff", [[{ ias: 40 }, 1]]).speed.foot.text, "V1=111");
  assert.deepEqual(fly("takeoff").speed.bugs.map(one => one.label), ["1", "R", "2"]);
  assert.deepEqual(fly("takeoff", [[{ ias: 115.5 }, 1]]).speed.bugs.map(one => one.label), ["2", "FSC"]);
});

test("the take-off bugs are amber while the flaps are not those of the menu, and until 400 ft or 20 seconds", () => {
  const tape = (now: Change, seconds = 1) => fly("takeoff", [[now, seconds]]).speed;
  assert.deepEqual([tape({}).bugColour, tape({ flaps: 0 }).bugColour, tape({ flaps: 20 }).bugColour],
    ["green", "amber", "amber"]);
  assert.deepEqual([tape({ flaps: 11.6 }).bugColour, tape({ flaps: 11.4 }).bugColour], ["green", "amber"]);
  assert.equal(tape({ flaps: 0, ias: 40 }).foot.colour, "amber");
  const air = { flaps: 0, ground: 0, ias: 125 };
  assert.deepEqual([390, 410].map(radio => tape({ ...air, radio }).bugColour), ["amber", "green"]);
  assert.deepEqual([tape({ ...air, radio: 300 }, 19).bugColour, tape({ ...air, radio: 300 }, 21).bugColour],
    ["amber", "green"]);
});

test("VREF and its line are amber while the flaps are not those chosen for the landing", () => {
  const colour = (now: Change) => fly("approach", [[now, 1]]).speed.referenceColour;
  assert.deepEqual([colour({}), colour({ flaps: 12 }), colour({ flapsWanted: 32 })], ["green", "amber", "amber"]);
  assert.equal(colour({ flaps: 32, flapsWanted: 32 }), "green");
});

test("in the first climb only 2 and FSC stay, until CLIMB is chosen and 400 ft are passed", () => {
  const up: Change = { ground: 0, radio: 100, ias: 112 };
  const climb: Change = { rating: 2, v1: 0, vr: 0, v2: 0, vfsc: 0, vcl: 130 };
  const bugs = (...changes: Change[]) => fly("takeoff", changes.map(one => [one, 1])).speed.bugs.map(one => one.label);
  const all = { v1: 111, vr: 113, v2: 118, vfsc: 132, vsec: 128, rating: 0 };
  assert.deepEqual(bugs({ ...up, ...all }), ["1", "R", "2", "SEC", "FSC"]);
  assert.deepEqual(bugs({ ...up, vsec: 128 }), ["2", "FSC"]);
  assert.deepEqual(bugs(up, { ...climb, radio: 390 }), ["2", "FSC"]);
  assert.deepEqual(bugs(up, { ...climb, radio: 390 }, { radio: 410 }), ["CL"]);
  assert.deepEqual(bugs(up, { radio: 900 }), ["2", "FSC"]);   // the rating is still the take-off's
});

test("the speed limit is lower when a feeder tank is low and its sensor has failed", () => {
  const colour = (now: Change) => fly("cruise", [[{ ias: 230, mach: 0.4, ...now }, 9]]).speed.colour;
  for (const one of [{}, { lowFail1: 1 }, { feeder1: 169 }, { lowFail1: 1, feeder2: 169 }]) {
    assert.equal(colour(one), "white");
  }
  assert.deepEqual([colour({ lowFail1: 1, feeder1: 169 }), colour({ lowFail2: 1, feeder2: 169 }),
    colour({ lowFail1: 1, feeder1: 171 })], ["red", "red", "white"]);
  assert.equal(highest(150, 0.3, 0, true), 225);
  close(highest(220, 0.55, 0, true), 196);
});

test("the Mach number comes above 0.35 and goes below 0.30", () => {
  assert.equal(fly("cruise").speed.foot.text, "0.45");
  assert.equal(fly("cruise", [[{ mach: 0.32 }, 1]]).speed.foot.text, "0.32");
  assert.equal(fly("cruise", [[{ mach: 0.29 }, 1], [{ mach: 0.32 }, 1]]).speed.foot.text, "");
});

test("the altitude alert", () => {
  const near = fly("cruise", [[{ selAltitude: 19700 }, 1]]).altitude.chosen;
  assert.deepEqual([near?.boxed, near?.colour], [true, "cyan"]);
  assert.equal(fly("cruise", [[{ selAltitude: 21000 }, 1]]).altitude.chosen?.boxed, false);
  assert.equal(fly("cruise").altitude.chosen?.boxed, false);
  const left = fly("cruise", [[{}, 1], [{ altitude1: 19400 }, 1]]).altitude.chosen;
  assert.deepEqual([left?.boxed, left?.colour], [false, "amber"]);
});

test("the altitude tape: figures, brown ground, units of the baro ring", () => {
  const { altitude } = fly("ground");
  assert.deepEqual(altitude.marks.map(one => one.label).filter(Boolean),
    ["1000", "1200", "1400", "1600", "1800", "2000"]);
  close(altitude.ground, 192, 1);
  close(fly("ground", [[{ radio: 275 }, 1]]).altitude.ground, 96);
  assert.equal(fly("cruise").altitude.ground, 0);
  assert.deepEqual([altitude.baro, altitude.metres], ["1019", "453M"]);
  const inches = fly("ground", [[{}, 1], [{ baroRing: 97 }, 1]]).altitude;     // backwards across zero
  assert.deepEqual([inches.baro, inches.metres], ["30.09IN", ""]);
});

test("each side has its own altimeter unless the source knob says otherwise", () => {
  assert.deepEqual([unit(1, 1), unit(1, 2), unit(0, 2), unit(2, 1)], [1, 2, 1, 2]);
  assert.equal(fly("descent", [[{}, 6]], 2).altitude.last, 2950);
  assert.equal(fly("descent", [[{ sourceAdc: 0 }, 6]], 2).altitude.last, 2680);
  assert.equal(fly("descent", [[{}, 6]]).apart.includes("ALT"), true);
  assert.equal(fly("descent", [[{ altitude2: 2700 }, 6]]).apart.includes("ALT"), false);
});

test("the vertical speed scale and its figure", () => {
  assert.deepEqual([rung(0), rung(1000), rung(-2000), rung(9000)], [0, 47, -73, 112]);
  assert.deepEqual([20, 640, -660, 974, -1540, 12000].map(climb), ["0", "+650", "-650", "+950", "1500", "9900"]);
  assert.equal(fly("descent").vertical.target?.text, "VS\u21931000");
  assert.equal(fly("cruise").vertical.target, undefined);
});

test("decision height: preset, flashing before it, amber at it", () => {
  assert.deepEqual(fly("approach").ball.minimum, { text: "200", label: "DH", colour: "cyan" });
  const low = fly("approach", [[{}, 1], [{ radio: 195 }, 1]]);
  assert.deepEqual([low.ball.alert, low.ball.radio?.colour, low.ball.minimum?.colour], ["DH", "amber", "amber"]);
  const lit = new Set([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map(after =>
    fly("approach", [[{}, 1], [{ radio: 230 }, after]]).ball.radio !== undefined));
  assert.equal(lit.size, 2);
  assert.equal(fly("ground", [[{ minimumPush: 1 }, 1]]).ball.alert, "");       // not before the first climb
});

test("minimum altitude", () => {
  const set: [Change, number] = [{ minimumRing: 5 }, 1], pushed: [Change, number] = [{ minimumPush: 1 }, 1];
  const start: [Change, number] = [{ minimumPush: 0 }, 1];
  const above = fly("cruise", [start, set, pushed, [{ altitude1: 1700 }, 1]]);
  assert.deepEqual([above.ball.minimum?.text, above.altitude.minimum?.colour, above.ball.alert], ["1500", "cyan", ""]);
  const below = fly("cruise", [start, set, pushed, [{ altitude1: 1700 }, 1], [{ altitude1: 1490 }, 1]]);
  assert.deepEqual([below.altitude.minimum?.colour, below.ball.alert], ["amber", "MDA"]);
});

test("steep attitudes clear the small print", () => {
  assert.ok(steep(31, 0) && steep(-21, 0) && steep(0, 66) && steep(0, -66));
  assert.ok(!steep(29, 64) && !steep(-19, -64));
  const { ball, speed, altitude, deviations } = fly("upset");
  assert.deepEqual([ball.pitch, ball.bank, ball.minimum, ball.radio], [33, -48, undefined, undefined]);
  assert.deepEqual([speed.chosen, speed.bugs, altitude.chosen, deviations], [undefined, [], undefined, undefined]);
});

test("the radio height: steps of 5 ft below 200 and of 10 above, and an amber RA without power", () => {
  assert.deepEqual([197, 203, 204, 206, 1512, 2496].map(height), [195, 200, 200, 210, 1510, 2500]);
  const { ball } = fly("approach", [[{}, 1], [{ radio: 190, radarFed1: 0, radarFed2: 0 }, 6]]);
  assert.deepEqual([ball.radio, ball.alert], [{ text: "RA", colour: "amber" }, ""]);
});

test("take-off and go-around show the bars although the menu has switched them off", () => {
  const bars = (sample: string, now: Change) => fly(sample, [[now, 1]]).ball.bars !== undefined;
  assert.deepEqual([bars("takeoff", { directorOff: 1 }), bars("approach", { directorOff: 1 }), bars("approach", {})],
    [true, false, true]);
  assert.equal(bars("approach", { directorOff: 1, takeoff: 1, gsActive: 0 }), true);
});

test("the ground proximity warning: a red GPWS in the place of BELOW GLIDE, and both flash at first", () => {
  const lit = (now: Change, seconds = 6) => {
    const { ball } = fly("approach", [[now, seconds]]);
    return [ball.ground, ball.glide];
  };
  assert.deepEqual([lit({}), lit({ belowGlide: 1 }), lit({ groundWarning: 1 })],
    [[false, false], [false, true], [true, false]]);
  const flashes = Array.from({ length: 80 }, (_, i) => lit({ groundWarning: 1 }, i / 20 + 0.05)[0]);
  assert.ok(flashes.includes(false) && flashes.includes(true));
  assert.deepEqual(lit({ groundWarning: 1, belowGlide: 1, pitch: -40 }), [true, false]);      // too steep for the amber
  const words = shows(SHOWN[0], "approach", { groundWarning: 1, belowGlide: 1 });
  assert.ok(words.includes("GPWS") && !words.includes("BELOW\nGLIDE"));
});

test("failed data gives crosses, dashes and red words, not old values", () => {
  const words = shows(SHOWN[0], "failed");
  for (const one of ["ATT\nFAIL", "HDG\nFAIL", "FD FAIL", "-.--", "ATT2", "HDG2", "SG2"]) {
    assert.ok(words.includes(one), one);
  }
  assert.ok(!words.includes("160") && !words.includes("5000"));
});

test("a silent receiver knows a localizer by its frequency", () => {
  assert.deepEqual([109.5, 110.3, 111.95, 109.4, 113.1].map(localizer), [true, true, true, false, false]);
});

test("the TEST menu of the other screens tests this one while its key is held", () => {
  assert.equal(fly("ground", [[{ test1: 1 }, 1]]).ball.radio?.text, "50");
  assert.equal(fly("ground", [[{ test1: 1 }, 3]]).ball.radio?.text, "100");
  const beside = fly("ground", [[{ test1: 1 }, 3]], 2);     // the other pilot's radio altimeter is left alone
  assert.deepEqual([beside.ball.radio?.text, beside.test.radio], ["0", true]);
  const slow = fly("ground", [[{ test2: 2 }, 2]], 2), fast = fly("ground", [[{ test2: 2 }, 6]], 2);
  assert.ok(slow.speed.trend < 0 && fast.speed.trend > 0 && fast.speed.colour === "red" && fast.ball.fail);
  assert.equal(fly("ground", [[{ test2: 2 }, 2]]).ball.fail, false);
  const screens = fly("ground", [[{ test2: 4 }, 6]]);
  assert.ok(screens.speed.fail && screens.altitude.fail && screens.rose.fail && screens.rose.source === "TEST");
  assert.equal(fly("ground", [[{ test2: 4 }, 2]]).altitude.fail, false);
  assert.equal(fly("ground", [[{ test1: 4 }, 6], [{ test1: 0 }, 0.1]]).altitude.fail, false);
  assert.ok(shows(pfd(1), "ground", { test1: 2 }).includes("ATT\nTEST"));
});

test("the systems are told the minimum descent altitude and the decision height when they change", () => {
  const told = (...steps: [Change, number][]) => fly("cruise", [[{ minimumPush: 0 }, 1], ...steps]).send;
  assert.deepEqual(told(), []);
  assert.deepEqual(told([{ minimumRing: 5 }, 1], [{ minimumPush: 1 }, 0.05]), [["L:DO328_MDA_SET_L", "number", 1500]]);
  assert.deepEqual(told([{ minimumRing: 5 }, 1], [{ minimumPush: 1 }, 1], [{}, 1]), []);
  assert.deepEqual(told([{ minimumPush: 1 }, 0.05]), [["L:DO328_DH_SET_L", "number", 200]]);
  assert.deepEqual(told([{ minimumPush: 1 }, 1], [{ minimumRing: 5 }, 0.05]), [["L:DO328_DH_SET_L", "number", 0]]);
  assert.deepEqual(fly("cruise", []).send, [["L:DO328_MDA_SET_L", "number", 0],
    ["L:DO328_DH_SET_L", "number", 0], ["L:DO328_NAV_SOURCE_L", "number", 1]]);         // nothing set at first
  assert.deepEqual(pfd(2).step(pfd(2).samples.cruise, pfd(2).start(), 0.1).send, [["L:DO328_MDA_SET_R", "number", 0],
    ["L:DO328_DH_SET_R", "number", 0], ["L:DO328_NAV_SOURCE_R", "number", 2]]);
});

test("the flight guidance is told which radio, or the FMS, each screen shows", () => {
  assert.deepEqual(fly("cruise", [[{ gps: 0 }, 1], [{ gps: 1 }, 0.05]]).send, [["L:DO328_NAV_SOURCE_L", "number", 3]]);
  const right = pfd(2), memory = right.start(), keys = { ...right.samples.cruise, vlKey: 0 };
  right.step(keys, memory, 0.1);
  assert.deepEqual(right.step({ ...keys, vlKey: 1 }, memory, 0.1).send, [["L:DO328_NAV_SOURCE_R", "number", 1]]);
});

// PDF page 166: the guidance has captured what was previewed
test("a captured preview becomes the source, and the guidance is told what is previewed", () => {
  const right = pfd(2), memory = right.start(), keys = { ...right.samples.cruise, vlKey: 0, fmsKey: 0 };
  const step = (more: Change) => right.step({ ...keys, ...more }, memory, 0.1).send;
  step({});
  assert.deepEqual(step({ fmsKey: 1 }), [["L:DO328_NAV_SOURCE_R", "number", 3]]);
  assert.deepEqual(step({ fmsKey: 1, vlKey: 1 }), [["L:DO328_NAV_PREVIEW_R", "number", 1]]);
  assert.deepEqual(step({ fmsKey: 1, vlKey: 1, takeover: 1 }), []);          // the captain's side
  assert.deepEqual(step({ fmsKey: 1, vlKey: 1, takeover: 2 }),
    [["L:DO328_NAV_SOURCE_R", "number", 2], ["L:DO328_NAV_PREVIEW_R", "number", 0]]);
});

test("the stick pusher has its word, also in a steep attitude", () => {
  assert.ok(!shows(SHOWN[0], "cruise").includes("PUSHER"));
  assert.ok(shows(SHOWN[0], "cruise", { pushes: 1, pitch: -40 }).includes("PUSHER"));
});

// AOM volume 2, PDF page 363: with the elevator horns heated the shaker comes sooner, by 10 kt in the data sheet
test("the shaker's speed rises with the horns heated", () => {
  const under = (more: Change) => fly("cruise", [[{ ias: 130, alpha: 8, ...more }, 20]]).speed.under!;
  close(under({ hornLeft: 1 }) - under({}), 10 * SPEED.knot, 2);
});
