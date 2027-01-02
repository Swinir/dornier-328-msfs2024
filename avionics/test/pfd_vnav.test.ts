/** What the primary flight display shows for VNAV: the deviation pointer and VTA, the magenta target altitude and the
 * speed bug. AOM volume 2, PDF pages 519, 530, 535 and 927. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { pfd } from "../src/pfd/pfd.ts";
import { VERTICAL } from "../src/pfd/words.ts";
import { fake } from "./fake.ts";

const shown = pfd(1), { cruise } = shown.samples;
type Change = Partial<typeof cruise>;
const vertical = (one: typeof VERTICAL[number]) => VERTICAL.indexOf(one);

/** At 19,020 ft and 210 kt with our guidance, the FMS as the source, on a profile that goes down to 3,000 ft. */
const profile: Change = { guided: 1, flownVertical: vertical("VALT"), gps: 1, selAltitude: 19000, vertical: 0,
  vnavOn: 1, vnavClimb: 19000, vnavFall: 3000, vnavPath: 19020, vnavSink: 1300, vnavSpeed: 230 };

/** The pictures of a while, 20 a second. */
function film(change: Change, seconds = 0.05) {
  const now = { ...cruise, ...profile, ...change }, memory = shown.start();
  return Array.from({ length: Math.round(seconds * 20) }, () => shown.step(now, memory, 0.05));
}
const fly = (change: Change = {}) => film(change)[0];
const pointer = (change: Change) => fly(change).deviations?.slope?.path;
/** Whether VTA shows at all in two seconds, and whether it ever goes dark in them. */
function alert(change: Change) {
  const lit = film(change, 2).map(one => !!one.deviations?.slope?.vta);
  return [lit.includes(true), lit.includes(false)];
}

/** The words and outlines that are magenta. */
function magenta(picture: ReturnType<typeof fly>) {
  const { pen } = fake(), words: string[] = [], shapes: { filled: boolean; places: readonly (readonly number[])[] }[] = [];
  const text = pen.text.bind(pen), shape = pen.shape.bind(pen);
  pen.text = (one, x, y, how) => { if (how?.colour === "magenta") words.push(String(one)); text(one, x, y, how); };
  pen.shape = (places, how) => {
    if (how?.colour === "magenta" || how?.fill === "magenta") shapes.push({ filled: !!how.fill, places });
    shape(places, how);
  };
  shown.draw(pen, picture);
  return { words, shapes };
}

test("the pointer is below the middle when we are above the path, one dot for 250 ft", () => {
  assert.equal(pointer({ flownVertical: vertical("VPTH"), vnavPath: 18770 }), 1);
  assert.equal(pointer({ flownVertical: vertical("VPTH"), vnavPath: 19270 }), -1);
  assert.equal(pointer({}), 0);
  // 3,000 ft above it, as in the sim: at the end of the scale
  assert.equal(pointer({ flownVertical: vertical("VPTH"), vnavPath: 16020 }), 2.4);
  assert.equal(magenta(fly({ vnavPath: 16020 })).shapes.filter(one => one.filled).length, 1);
});

test("the pointer comes with the FMS as source or with VNAV, near the descent", () => {
  const other: Change = { flownVertical: vertical("ALT") };
  assert.equal(pointer({ ...other, gps: 1 }), 0);
  assert.equal(pointer({ ...other, gps: 0 }), undefined);
  assert.equal(pointer({ gps: 0 }), 0);
  // before the descent the path is far over us
  assert.equal(pointer({ vnavPath: 21000 }), undefined);
  assert.equal(pointer({ vnavPath: 19900, vnavSink: 500 }), -2.4);
  // invalid FMS data, or no altitude to hold it against
  assert.equal(pointer({ vnavOn: 0 }), undefined);
  assert.equal(pointer({ failAltitude: 1 }), undefined);
});

test("VTA flashes for the 60 s before the path comes down to us", () => {
  assert.deepEqual(alert({ vnavPath: 20000 }), [true, true]);               // 980 ft at 1,300 ft a minute
  assert.ok(magenta(film({ vnavPath: 20000 }, 0.05)[0]).words.includes("VTA"));
  assert.equal(alert({ vnavPath: 20400 })[0], false);                       // 1,380 ft
  // a climb into it brings it sooner
  assert.equal(alert({ vnavPath: 21000, vertical: 1000, flownVertical: vertical("VFLCH"), selAltitude: 25000,
    vnavClimb: 25000 })[0], true);
  for (const change of [{ flownVertical: vertical("VPTH") }, { flownVertical: vertical("ALT") },
    { vnavPath: 18000 }, { vnavFall: 19000 }, { vnavOn: 0 }, { vertical: -2000 }]) {
    assert.equal(alert({ vnavPath: 20000, ...change })[0], false, JSON.stringify(change));
  }
});

const target = (change: Change = {}) => fly(change).vnav.altitude;

test("the target of VNAV at the altitude tape: what the FMS climbs to or goes down to", () => {
  const climbs: Change = { flownVertical: vertical("VFLCH"), selAltitude: 25000, vnavClimb: 21000 };
  assert.equal(target(climbs)!.text, "21000");
  assert.equal(target({ flownVertical: vertical("VPTH"), selAltitude: 5000 })!.text, "3000");
  // level: the cruise with the selector still there, the descent's end once it is lower
  assert.equal(target()!.text, "19000");
  assert.equal(target({ selAltitude: 5000 })!.text, "3000");
  // held at a limit of the arrival, the selector at the same
  assert.equal(target({ vnavFall: 19000, vnavClimb: 25000 })!.text, "19000");
  for (const change of [{ flownVertical: vertical("ALT") }, { vnavOn: 0 }, { guided: 0 }, { failAltitude: 1 },
    { bank: 70 }]) {
    assert.equal(target(change), undefined, JSON.stringify(change));
  }
});

test("its figure is boxed near the target, and it and the hollow bug are magenta", () => {
  const near = (vnavClimb: number) => target({ flownVertical: vertical("VFLCH"), selAltitude: 25000, vnavClimb })!;
  assert.deepEqual([19120, 19500, 21000].map(feet => near(feet).boxed), [false, true, false]);
  assert.ok(Math.abs(near(19500).up - 480 * 192 / 550) < 1e-9);
  assert.equal(near(25000).up, 192);                                        // at the end of the tape
  const seen = magenta(fly({ flownVertical: vertical("VFLCH"), selAltitude: 25000, vnavClimb: 21000, vnavSpeed: 0,
    gps: 0, vnavPath: 30000 }));
  assert.ok(seen.words.includes("21000"));
  assert.deepEqual(seen.shapes.map(one => one.filled), [false]);
});

test("the speed of the FMS has a hollow magenta bug while VNAV flies", () => {
  const speed = (change: Change = {}) => fly(change).vnav.speed;
  assert.equal(speed(), 20 * 4.85);
  assert.equal(speed({ vnavSpeed: 270 }), 192);
  for (const change of [{ flownVertical: vertical("FLCH") }, { vnavOn: 0 }, { vnavSpeed: 0 }, { failSpeed: 1 },
    { guided: 0 }]) {
    assert.equal(speed(change), undefined, JSON.stringify(change));
  }
  const { shapes } = magenta(fly({ flownVertical: vertical("VASEL"), gps: 0, vnavPath: 30000 }));
  assert.deepEqual(shapes.map(one => one.filled), [false, false]);
});
