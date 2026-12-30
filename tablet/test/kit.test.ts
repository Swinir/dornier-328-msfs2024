/** The drawing kit, on a small schematic of its own, and the watch on the module. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { Alive } from "../src/kit/alive.ts";
import { picture } from "../src/kit/draw.ts";
import { way } from "../src/kit/geometry.ts";
import { on, type Scheme, volts } from "../src/kit/scheme.ts";
import { all, h, type Node, words } from "../src/kit/tree.ts";

const part = (id: string, row: number) => ({ id, name: id, kind: "bus" as const, at: [0, row] as const, about: "",
  rows: [],
  read: (now: (name: string) => number) => ({ power: on(now(id)) ? "live" as const : "dead" as const,
    values: [volts(now(id))] }) });
const scheme: Scheme = { columns: 1, rows: 2, words: ["", "", ""],
  parts: [part("up", 0), part("down", 1)], wires: [{ from: "up", to: "down",
  way: [[0, 0], [0, 1]], contact: { id: "relay", name: "", about: "", rows: [], kind: "relay",
    passes: now => on(now("relay")) } }] };
const draw = (values: Record<string, number>, blind = false) =>
  picture(scheme, { wide: 200, high: 400 }, name => values[name] ?? 0, blind);
const wires = (node: Node) =>
  [...all(node)].map(one => one.attributes.class ?? "").filter(name => name.startsWith("wire"));

test("a wire goes from edge to edge", () => {
  const [[x, from], [, to]] = way(scheme, { wide: 200, high: 400 }, scheme.wires[0]);
  assert.deepEqual([x, from, to], [100, 150, 250]);
});

test("behind an open contact a wire has the state of its other end", () => {
  assert.deepEqual(wires(draw({ up: 28, relay: 0 })), ["wire live", "wire dead"]);
  assert.deepEqual(wires(draw({ up: 28, down: 28, relay: 1 })), ["wire live", "wire live"]);
});

test("while the systems do not run nothing is live and no value is shown", () => {
  const node = draw({ up: 28, down: 28, relay: 1 }, true);
  assert.deepEqual([words(node), wires(node)], [["up", "-", "down", "-"], ["wire dead", "wire dead"]]);
});

test("a node leaves out what is false", () => {
  assert.deepEqual(h("p", { a: false, b: 0 }, false, [undefined, "x"]),
    { tag: "p", attributes: { b: "0" }, children: ["x"] });
});

test("no steps is never, steps that stop are still after a while, and new steps run again", () => {
  const alive = new Alive();
  assert.equal(alive.look(0, 1), "never");
  assert.equal(alive.look(20, 1), "running");
  assert.equal(alive.look(20, 1), "running");
  assert.equal(alive.look(20, 2), "still");
  assert.equal(alive.look(21, 1), "running");
});
