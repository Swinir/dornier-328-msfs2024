/** The primary flight display with our own flight guidance: issue 16 has the variables, AOM volume 2, PDF pages 516 to
 * 538, the words and colours. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { mfd } from "../src/mfd/mfd.ts";
import { pfd } from "../src/pfd/pfd.ts";
import { LATERAL, VERTICAL } from "../src/pfd/words.ts";
import { fake } from "./fake.ts";

const shown = pfd(1), { cruise, limited, dual, takeoff } = shown.samples;
type Change = Partial<typeof cruise>;
const lateral = (one: typeof LATERAL[number]) => LATERAL.indexOf(one);
const vertical = (one: typeof VERTICAL[number]) => VERTICAL.indexOf(one);
/** Our guidance runs and flies a heading and an altitude. */
const ours: Change = { guided: 1, autopilot: 1, flownLateral: lateral("HDG"), flownVertical: vertical("ALT"), bars: 2 };

/** The pictures of a while, 20 a second. */
function film(change: Change, seconds = 0.05, from = cruise, memory = shown.start()) {
  const now = { ...from, ...ours, ...change };
  return Array.from({ length: Math.round(seconds * 20) }, () => shown.step(now, memory, 0.05));
}
const fly = (change: Change, from = cruise) => film(change, 0.05, from)[0];

/** What is written above the ball in one picture, and the target of the vertical speed, with their colours; and how
 * many command bars are drawn. */
function drawn(picture: ReturnType<typeof fly>) {
  const { pen } = fake(), words = new Map<string, string>();
  let bars = 0;
  const text = pen.text.bind(pen), line = pen.line.bind(pen);
  pen.text = (one, x, y, how) => {
    if (y < 140 || String(one).startsWith("VS")) words.set(String(one), how?.colour ?? "white");
    text(one, x, y, how);
  };
  pen.line = (places, how) => { if (how?.colour === "magenta" && how.width === 4) bars++; line(places, how); };
  shown.draw(pen, picture);
  return { words, bars };
}

test("the numbers of the words are those of systems/core/src/guidance/words.rs", () => {
  const rust = readFileSync(new URL("../../systems/core/src/guidance/words.rs", import.meta.url), "utf8");
  for (const [name, words] of [["LATERAL", LATERAL], ["VERTICAL", VERTICAL]] as const) {
    const list = rust.match(new RegExp(`pub const ${name}: \\[&str; \\d+\\] =\\s*\\[([^\\]]*)\\]`))![1];
    assert.deepEqual([...list.matchAll(/"([^"]*)"/g)].map(one => one[1]), [...words], name);
  }
});

test("each word is written, flown in green and armed in white", () => {
  LATERAL.forEach((word, i) => {
    if (!word) return;
    assert.equal(drawn(fly({ flownLateral: i })).words.get(word), "green");
    assert.equal(drawn(fly({ lateralArmed: i, flownLateral: i === 1 ? 2 : 1 })).words.get(word), "white");
  });
  VERTICAL.forEach((word, i) => {
    if (!word) return;
    assert.equal(drawn(fly({ flownVertical: i })).words.get(word), "green");
    assert.equal(drawn(fly({ verticalArmed: i, flownVertical: i === 1 ? 2 : 1 })).words.get(word), "white");
  });
  assert.equal(fly({ flownLateral: 99, flownVertical: -3 }).mode.active, false);
});

test("the simulator's autopilot counts only while ours does not run", () => {
  const sim: Change = { ap: 1, fd: 1, navMode: 1, hdgMode: 0, altMode: 0, vsMode: 1 };
  assert.deepEqual([fly(sim).mode.lateral, fly(sim).mode.vertical], ["HDG", "ALT"]);
  assert.deepEqual([fly({ ...sim, guided: 0 }).mode.lateral, fly({ ...sim, guided: 0 }).mode.vertical], ["VOR", "VS"]);
  const { mode } = fly({ ...sim, autopilot: 0, flownLateral: 0, flownVertical: 0, bars: 0 });
  assert.deepEqual([mode.lateral, mode.vertical, mode.arrow, mode.autopilot, mode.bars],
    ["", "", "", undefined, undefined]);
});

test("a captured mode flashes for five seconds", () => {
  const seen = (change: Change) => [fly(change).mode.lateral, fly(change).mode.vertical];
  assert.deepEqual(seen({ lateralAge: 0.2, verticalAge: 4.7 }), ["HDG", ""]);
  assert.deepEqual(seen({ lateralAge: 0.7, verticalAge: 4.2 }), ["", "ALT"]);
  assert.deepEqual(seen({ lateralAge: 5.7, verticalAge: 60.7 }), ["HDG", "ALT"]);
  assert.equal(fly({ lateralAge: 0.7 }).mode.active, true);
});

test("the autopilot: AP green, TCS white, AP red and flashing for as long as the guidance warns", () => {
  assert.equal(drawn(fly({})).words.get("AP"), "green");
  const { words } = drawn(fly({ autopilot: 2 }));
  assert.deepEqual([words.get("TCS"), words.get("AP")], ["white", undefined]);
  assert.equal(fly({ autopilot: 0 }).mode.autopilot, undefined);
  for (const warning of [1, 2]) {
    const memory = shown.start(), pictures = film({ autopilot: 0, warning }, 10, cruise, memory);
    assert.equal(drawn(pictures[0]).words.get("AP"), "red");
    const red = pictures.filter(one => one.mode.autopilot === "off").length;
    assert.ok(red > 80 && red < 120, `${red} of 200 pictures`);
    assert.equal(pictures.slice(-10).some(one => one.mode.autopilot === "off"), true);
    assert.equal(film({ autopilot: 0 }, 0.05, cruise, memory)[0].mode.autopilot, undefined);
  }
});

test("bars: both, only that of pitch, or none", () => {
  const crossed = (change: Change) => drawn(fly({ cross: 1, ...change })).bars;
  assert.deepEqual([crossed({ bars: 2 }), crossed({ bars: 1 }), crossed({ bars: 0 })], [2, 1, 0]);
  const { bars } = fly({ pitch: -1, bank: 4, wantedPitch: 3.5, wantedBank: 6 }).ball;       // left wing 4 degrees down
  assert.deepEqual([bars!.up, bars!.right], [2.5, 10]);
  assert.equal(fly({ bars: 1, cross: 0, wantedBank: 20 }).ball.bars!.right, 0);
  // the menu switches them off, but not in take-off and go-around
  assert.equal(fly({ directorOff: 1 }).ball.bars, undefined);
  for (const word of ["T/O", "GA"] as const) {
    assert.ok(fly({ directorOff: 1, flownVertical: vertical(word) }).ball.bars, word);
  }
  // the simulator's: a mode in pitch alone
  assert.equal(fly({ guided: 0, hdgMode: 0, navMode: 0 }).mode.bars, "pitch");
  assert.equal(fly({ guided: 0, altMode: 0 }).mode.bars, "both");
});

test("a steep attitude clears the words and the bars", () => {
  const { words, bars } = drawn(fly({ bank: 70, categoryTwo: 1 }));
  assert.deepEqual([words.has("HDG"), words.has("ALT"), words.has("CAT 2"), bars], [false, false, false, 0]);
});

test("the couple arrow", () => {
  assert.deepEqual([0, 1, 2].map(couple => fly({ couple }).mode.arrow), ["\u2190", "\u2192", "\u2190\u2192"]);
});

test("FD FAIL stands in place of the modes, CAT 2 beside the ball, the arc for the BANK button", () => {
  const { words } = drawn(fly({ directorFail: 1 }));
  assert.deepEqual([words.get("FD FAIL"), words.has("HDG"), words.has("ALT")], ["amber", false, false]);
  assert.ok(drawn(fly({}, dual)).words.has("CAT 2"));
  assert.ok(!drawn(fly({})).words.has("CAT 2"));
  assert.deepEqual([fly({ lowBank: 1 }).mode.lowBank, fly({ maxBank: 17 }).mode.lowBank], [true, false]);
});

test("the targets are cyan, and amber while the speed protection flies", () => {
  const colours = (change: Change) => {
    const { speed, vertical: scale } = fly({ flownVertical: vertical("VS"), ...change }, limited);
    return [speed.chosen!.colour, scale.target?.colour, scale.target?.text];
  };
  assert.deepEqual(colours({ limiting: 0 }), ["cyan", "cyan", "VS\u21933000"]);
  assert.deepEqual(colours({ limiting: 1 }), ["amber", "amber", "VS\u21933000"]);
  assert.deepEqual(colours({ flownVertical: vertical("FLCH"), limiting: 1 }), ["amber", undefined, undefined]);
  assert.equal(drawn(fly({ flownVertical: vertical("VS") }, limited)).words.get("VS\u21933000"), "amber");
});

test("the altitude's bug goes when a glide path is flown", () => {
  for (const [word, there] of [["ALT", true], ["GS", false], ["GP", false]] as const) {
    const { chosen } = fly({ flownVertical: vertical(word) }).altitude;
    assert.equal(chosen!.up !== undefined, there, word);
  }
});

test("each pilot has a heading bug of their own", () => {
  for (const make of [pfd, mfd]) {
    assert.deepEqual([1, 2].map(side => make(side).sources.selHeading[0]), ["L:DO328_HDG_BUG_L", "L:DO328_HDG_BUG_R"]);
  }
});

test("on the ground the targets are dashes until a knob is turned", () => {
  const memory = shown.start(), parked: Change = { selSpeed: 0, selHeading: 0 };
  const [first] = film(parked, 0.05, takeoff, memory);
  assert.deepEqual([first.speed.chosen!.text, first.rose.bugText], ["---", "---"]);
  const [then] = film({ selSpeed: 118, selHeading: 75 }, 0.05, takeoff, memory);
  assert.deepEqual([then.speed.chosen!.text, then.rose.bugText], ["118", "075"]);
});
