/** The multifunction display: every page and format can be drawn, whatever the simulator says. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { known } from "../src/kit/letters.ts";
import { PAGES } from "../src/mfd/choices.ts";
import { mfd } from "../src/mfd/mfd.ts";
import { SAMPLES } from "../src/mfd/samples.ts";
import type { Now } from "../src/mfd/sources.ts";
import { fake } from "./fake.ts";

/** Each value of the simulator the same, however strange. */
const alike = (value: number): Now => Object.fromEntries(Object.entries(mfd(1).sources).map(([key, [, unit]]) =>
  [key, unit === "string" ? "" : unit === "route" ? [] : value])) as unknown as Now;

test("every page and format draws each sample with known letters and finite places", () => {
  const seen: [string, Now][] = [...Object.entries(SAMPLES), ...[0, -1, 1e9, -1e9].map((one): [string, Now] =>
    [String(one), alike(one)])];
  for (const side of [1, 2]) for (const page of [undefined, ...PAGES]) for (const [sample, values] of seen) {
    for (const format of page ? ["arc"] as const : ["arc", "rose", "plan"] as const) {
      const shown = mfd(side, page), memory = shown.start(), { pen, calls, words } = fake(), name = `${page} ${sample}`;
      memory.controls.chosen.format = format;
      shown.draw(pen, shown.step(values, memory, 0.1));
      assert.ok(calls.length < 12000, `${name}: ${calls.length} calls`);
      for (const one of calls.flatMap(call => call.args)) assert.ok(typeof one !== "number" || Number.isFinite(one),
        name);
      for (const { text } of words) {
        assert.doesNotMatch(text, /NaN|undefined|Infinity/, name);
        for (const letter of text) assert.ok(letter === "\n" || known(letter), `${name}: ${letter}`);
      }
    }
  }
});
