/** The page of the failures: its list against the core's, and what a tap tells the simulator. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Frame } from "../src/frame.ts";
import { all, words } from "../src/kit/tree.ts";
import { FAULTS, GROUPS } from "../src/pages/failure_list.ts";
import { MOMENTS } from "../src/pages/failures.ts";
import { STANDS } from "./stands.ts";

const source = (name: string) => readFileSync(new URL("../../systems/" + name, import.meta.url), "utf8");
const at = (scene: string) => (name: string): number => STANDS[scene]?.[name] ?? 0;
/** The page after these taps, and all that the simulator was told. */
function after(scene: string, ...taps: string[]) {
  const frame = new Frame(), told = ["page-failures", ...taps].map(tap => frame.press(tap, at(scene))).flat();
  return { told: told.map(({ variable, value }) => [variable, value]),
    nodes: [...all(frame.view(1400, 900, at(scene), "running"))] };
}
const pressed = (nodes: ReturnType<typeof after>["nodes"], name: string) =>
  nodes.find(node => node.attributes["data-press"] === name)!;

test("the page has every failure of the core, once", () => {
  const core = [...source("core/src/faults.rs").matchAll(/^    \w+ = "(\w+)",$/gm)].map(([, name]) => name);
  assert.ok(core.length > 100);
  assert.deepEqual([...FAULTS].sort(), core.sort());
});

test("the moments are those that the systems know", () => {
  const text = source("sim/src/failures.rs");
  const known = [/UNTIL_RESET: f64 = (\d)/, /LATER: f64 = (\d)/, /PASSED: \[f64; 3\] = \[(\d)\.0, (\d)\.0, (\d)\.0\]/]
    .flatMap(form => form.exec(text)!.slice(1).map(Number));
  assert.deepEqual(MOMENTS.map(one => one.value), known);
});

test("a tap fails a part at the chosen moment, another mends it", () => {
  assert.deepEqual(after("none", "fail-part-GEN_LH").told, [["L:DO328_FAIL_GEN_LH", 2]]);
  assert.deepEqual(after("none", "fail-when-2", "fail-part-HEAT_PITOT_STBY").told, [["L:DO328_FAIL_HEAT_PITOT_STBY", 4]]);
  for (const fault of ["GEN_LH", "INV_1", "TRU"]) {
    assert.deepEqual(after("broken", "fail-part-" + fault).told, [["L:DO328_FAIL_" + fault, 0]]);
  }
});

test("every part shows how it is, also in words", () => {
  const { nodes } = after("broken");
  const seen = (fault: string) => words(pressed(nodes, "fail-part-" + fault));
  assert.deepEqual([seen("GEN_LH"), seen("GEN_RH"), seen("TRU")],
    [["Left", "failed"], ["Right", "works"], ["Fail", "at 1,000 ft"]]);
});

test("each group is a tap away and counts what has failed in it", () => {
  for (const { id, rows } of GROUPS) {
    const { nodes, told } = after("broken", "fail-group-" + id);
    assert.equal(told.length, 0);
    for (const { parts } of rows) for (const [, fault] of parts) assert.ok(pressed(nodes, "fail-part-" + fault), fault);
  }
  const { nodes } = after("broken");
  assert.deepEqual(["electrics", "air", "fuel"].map(id => words(pressed(nodes, "fail-group-" + id))),
    [["Electrics", "2"], ["Air", "1"], ["Fuel"]]);
});

test("chance has a rate, and one tap repairs all that is broken or planned", () => {
  assert.deepEqual(after("none", "fail-rate-1").told, [["L:DO328_FAIL_RATE", 0.1]]);
  assert.deepEqual(after("broken", "fail-all-parts").told.map(([name, value]) => [String(name).slice(13), value]).sort(),
    [["GEN_LH", 0], ["INV_1", 0], ["PACK_RH", 0], ["TRU", 0]]);
  assert.equal(pressed(after("none").nodes, "fail-all-parts"), undefined);
});
