// The tablet shows only what the module writes: every variable that a page asks for has to be there.
// TABLET_SCENES=1 in the environment writes the tablet's made-up flights anew.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { test } from "node:test";
import LIST from "../tablet/src/pages/electrics/breakers.json" with { type: "json" };
import { PAGES } from "../tablet/src/pages/index.ts";
import { asked } from "../tablet/test/asked.ts";
import { scenes } from "./scenes.mjs";

test("the module has every variable that the tablet asks for", () => {
  const all = scenes();
  const names = [...new Set([...PAGES.flatMap(({ scheme }) => scheme ? asked(scheme) : []),
    ...LIST.breakers.map(one => one[4])])].sort();
  assert.deepEqual(names.filter(name => !(`DO328_${name}` in all.cold)), []);
  const round = value => Math.round(value * 100) / 100;
  const pick = own => Object.fromEntries(names.map(name => [name, round(own["DO328_" + name])])
    .filter(([, value]) => value));
  const text = Object.entries(all).map(([name, own]) => `${JSON.stringify(name)}: ${JSON.stringify(pick(own))}`);
  const file = new URL("../tablet/test/scenes.json", import.meta.url);
  if (process.env.TABLET_SCENES) writeFileSync(file, `{\n${text.join(",\n")},\n"none": {}\n}\n`);
});
