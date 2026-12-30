/** The page of the probe: what its buttons order, what it shows, and that it speaks of variables that the module has. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Frame } from "../src/frame.ts";
import { all, words } from "../src/kit/tree.ts";
import { angle, ENDS, probeOrder, tried } from "../src/pages/probe.ts";
import { STANDS } from "./stands.ts";

type Values = Readonly<Record<string, number>>;
const at = (change: Values = {}) => (name: string) => ({ ...STANDS.probe, ...change } as Values)[name] ?? 0;
const ordered = (name: string, change: Values = {}) => {
  const order = probeOrder(name, at(change));
  return order && [order.variable, order.value];
};
const rust = (file: string) => readFileSync(new URL(`../../systems/sim/src/${file}`, import.meta.url), "utf8");

test("the buttons order what the module reads", () => {
  assert.deepEqual(ordered("probe-pitch--3"), ["L:DO328_PROBE_PITCH", -3]);
  assert.deepEqual(ordered("probe-bank-20"), ["L:DO328_PROBE_BANK", 20]);
  assert.deepEqual(ordered("probe-trim-1"), ["L:DO328_PROBE_TRIM", 2]);
  assert.deepEqual(ordered("probe-turn_bank-1"), ["L:DO328_PROBE_TURN_BANK", 1]);
  assert.deepEqual(ordered("probe-way-0"), ["L:DO328_PROBE_WAY", 0]);
  assert.equal(ordered("probe-else-1"), undefined);
});

test("a way starts only when none runs, and targets need one", () => {
  assert.equal(ordered("probe-way-2"), undefined);
  assert.deepEqual(ordered("probe-way-2", { PROBE_WAY: 0 }), ["L:DO328_PROBE_WAY", 2]);
  for (const name of ["probe-pitch-5", "probe-bank-0", "probe-trim-1"]) {
    assert.equal(ordered(name, { PROBE_WAY: 0 }), undefined);
  }
});

test("the angles have nose up and right bank positive", () => {
  assert.deepEqual(angle("PITCH", at()), ["+5.0", "+5.1", "+5.0", "2.8 s", "0.6", "0.3"]);
  assert.deepEqual(angle("BANK", at()), ["+20.0", "+12.3", "+13.0", "not in 3 s", "0.0", "11.0"]);
  assert.equal(angle("BANK", at({ SEEN_BANK: 0 }))[1], "0.0");
});

test("each order keeps the try before it, once, and the last seven", () => {
  const frame = new Frame(), rows = () => [...all(frame.view(1400, 900, at(), "running"))]
    .find(one => one.attributes.class === "tries")!.children.length - 1;
  frame.press("page-probe", at());
  assert.equal(rows(), 0);
  frame.press("probe-bank-0", at()), frame.press("probe-pitch-0", at());
  assert.equal(rows(), 1);
  for (let i = 0; i < 9; i++) frame.press("probe-bank-0", at({ PROBE_BANK_OVER: i + 1 }));
  assert.equal(rows(), 7);
  assert.equal(tried(at({ PROBE_PITCH_GONE: 0.5, PROBE_BANK_GONE: 0.2 })), undefined);
  assert.equal(tried(at({ PROBE_WAY: 0, PROBE_END: 1 }))![0], ENDS[1]);
});

test("it says why the probe ended, and that nothing works without the module", () => {
  const frame = new Frame();
  frame.press("page-probe", at());
  const said = (change: Values, pulse: "running" | "never" = "running") =>
    words(frame.view(1400, 900, at(change), pulse)).join("|");
  assert.ok(said({}).includes("Steers: 1 Variables") && said({}).includes("AP_MASTER \u00d72"));
  ENDS.forEach((end, i) => assert.ok(said({ PROBE_WAY: 0, PROBE_END: i }).includes(end)));
  assert.ok(said({}, "never").includes("systems do not run"));
  assert.ok(said({ KEY_HEARD: 0 }).includes("cannot listen"));
});

test("the module has every variable of the page, and an end for each word", () => {
  const names = [...rust("probe/names.rs").matchAll(/"([A-Z_]+)"/g)].map(one => one[1]);
  const page = readFileSync(new URL("../src/pages/probe.ts", import.meta.url), "utf8");
  const asked = [...page.matchAll(/now\("PROBE_([A-Z_]+)"\)/g)].map(one => one[1]);
  asked.push(...["PITCH", "BANK"].flatMap(one => ["", "_REACHED", "_GONE", "_OVER", "_SWING"].map(end => one + end)));
  assert.ok(asked.length > 15);
  assert.deepEqual(asked.filter(one => !names.includes(one)), []);
  assert.equal(rust("probe.rs").match(/^ {4}\w+ = \d,$/gm)!.length, ENDS.length);
});
