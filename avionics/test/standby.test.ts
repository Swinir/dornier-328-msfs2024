import assert from "node:assert/strict";
import { test } from "node:test";
import { standby } from "../src/small/standby.ts";
import { shows } from "./fake.ts";

const shown = standby(1), level = shown.samples.level;

test("the ball takes the simulator's angles with the nose up and the right wing down as positive", () => {
  const picture = shown.step({ ...level, pitch: -8, bank: -25 }, shown.start(), 0.1);
  assert.deepEqual(picture, { up: 8, turn: -25, flag: false });
});

test("caged the ball stands level behind the flag", () => {
  const picture = shown.step({ ...level, pitch: 9, bank: 30, caged: 1 }, shown.start(), 0.1);
  assert.deepEqual(picture, { up: 0, turn: 0, flag: true });
  assert.ok(shows(shown, "caged").includes("OFF"));
  assert.ok(!shows(shown, "level").includes("OFF"));
});

test("without power the flag comes at once, the ball falls later, and it takes time to stand up again", () => {
  const memory = shown.start(), off = { ...level, power: 0 };
  shown.step(level, memory, 0.1);
  assert.deepEqual(shown.step(off, memory, 1), { up: 0, turn: 0, flag: true });
  assert.equal(shown.step(off, memory, 60).turn, 0);
  assert.ok(shown.step(off, memory, 200).turn > 30);
  assert.equal(shown.step(level, memory, 1).flag, true);
  assert.deepEqual(shown.step(level, memory, 30), { up: 0, turn: 0, flag: false });
});

test("a cold aeroplane starts with a fallen ball", () => {
  assert.ok(shown.step({ ...level, power: 0 }, shown.start(), 0).turn > 30);
});
