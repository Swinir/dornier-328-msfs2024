/** The multifunction display worked by hand, for its tests. */
import assert from "node:assert/strict";
import { mfd } from "../src/mfd/mfd.ts";
import { SAMPLES } from "../src/mfd/samples.ts";
import type { Now } from "../src/mfd/sources.ts";

export const near = (found: number, wanted: number, by = 0.5) => assert.ok(Math.abs(found - wanted) <= by, `${found},
  not ${wanted}`);

/** A screen that is worked by hand: keys by number, the knob by clicks. */
export function screen(side = 1, sample: keyof typeof SAMPLES = "map", now: Partial<Now> = {}) {
  const shown = mfd(side), memory = shown.start();
  let values: Now = { ...SAMPLES[sample], ...now }, knob = 0;
  const step = (more: object = {}, seconds = 0.1) => shown.step({ ...values, knob, ...more }, memory, seconds);
  step();
  return {
    memory, step,
    set: (more: Partial<Now>) => { values = { ...values, ...more }; return step(); },
    press(...keys: number[]) {
      for (const key of keys) { step({ [`key${key}`]: 1 }); step(); }
      return step();
    },
    turn(clicks: number) {
      for (let i = 0; i < Math.abs(clicks); i++) { knob = (knob + Math.sign(clicks) + 100) % 100; step(); }
      return step();
    },
    title: () => step().menu.title,
    marked: () => step().menu.labels.filter(one => one.mark && one.words.includes(one.mark) || one.mark === "*")
      .map(one => one.mark === "*" ? one.words : one.mark),
  };
}
