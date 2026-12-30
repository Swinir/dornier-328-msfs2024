/** What holds for every display: its samples are complete, it draws them, and it survives strange values. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { DISPLAYS } from "../src/displays.ts";
import { known } from "../src/kit/letters.ts";
import { fake, shows } from "./fake.ts";

const { screens } = JSON.parse(readFileSync(new URL("../screens.json", import.meta.url), "utf8"));

test("screens.json knows each display and its size", () => {
  assert.deepEqual(new Set(screens.map((one: any) => one.display)), new Set(Object.keys(DISPLAYS)));
  for (const { display, side, size } of screens) {
    const shown = DISPLAYS[display](side);
    assert.deepEqual([shown.width, shown.height], size, display);
  }
});

for (const [name, make] of Object.entries(DISPLAYS)) {
  for (const side of [1, 2]) {
    const shown = make(side), keys = Object.keys(shown.sources).sort();
    test(`${name} ${side} draws its samples`, () => {
      assert.ok(Object.keys(shown.samples).length);
      for (const [sample, values] of Object.entries(shown.samples)) {
        assert.deepEqual(Object.keys(values as object).sort(), keys, sample);
        for (const words of shows(shown, sample)) {
          for (const letter of words) assert.ok(letter === "\n" || known(letter), `${sample}: no letter ${letter}`);
          assert.doesNotMatch(words, /NaN|undefined|Infinity/, sample);
        }
      }
    });
    test(`${name} ${side} survives strange values`, () => {
      for (const value of [0, -1, 1e9, -1e9]) {
        const values = Object.fromEntries(Object.entries(shown.sources).map(([key, source]) =>
          [key, { string: "", route: [] }[(source as string[])[1]] ?? value]));
        const { pen, calls } = fake();
        shown.draw(pen, shown.step(values, shown.start(), 0.1));
        assert.ok(calls.length < 60000, `${calls.length} calls`);
        for (const call of calls) {
          for (const one of call.args) {
            assert.ok(typeof one !== "number" || Number.isFinite(one), `${value}: ${call.name}`);
          }
        }
      }
    });
  }
}
