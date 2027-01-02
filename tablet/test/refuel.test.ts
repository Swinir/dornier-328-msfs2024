/** Fuel from wing to wing on the ground: the switches on the page Fuel. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { Frame } from "../src/frame.ts";
import { pressed } from "../src/kit/tree.ts";
import type { Node } from "../src/kit/tree.ts";

const at = (values: Record<string, number>) => (name: string): number => values[name] ?? 0;
const PARKED = { GROUND_STANDS: 1, GROUND_SPEED: 0, FUEL_ELPMP_LH_PRSS: 30 };
const words = (node: Node): string => node.children.map(one => typeof one === "string" ? one : words(one)).join(" ");
const strip = (values: Record<string, number>) => {
  const frame = new Frame();
  frame.press("page-fuel", at(values));
  const find = (node: Node): Node | undefined => node.attributes.class === "chips refuel" ? node
    : node.children.map(one => typeof one === "string" ? undefined : find(one)).find(Boolean);
  return find(frame.view(1600, 1000, at(values), "running"));
};

test("the switches are there on a parked aircraft only", () => {
  assert.ok(strip(PARKED));
  assert.equal(strip({ ...PARKED, GROUND_STANDS: 0 }), undefined);
  assert.equal(strip({ ...PARKED, GROUND_SPEED: 10 }), undefined);
});

test("a tap opens the panel and sends the fuel over, and Off shuts both", () => {
  const told = (name: string) => new Frame().press(name, at(PARKED))
    .map(({ variable, value }) => [variable, value]);
  assert.deepEqual(told("xfer-2"), [["L:DO328_REFUEL_MASTER", 1], ["L:DO328_REFUEL_TRANSFER", 2]]);
  assert.deepEqual(told("xfer-1"), [["L:DO328_REFUEL_MASTER", 1], ["L:DO328_REFUEL_TRANSFER", 1]]);
  assert.deepEqual(told("xfer-0"), [["L:DO328_REFUEL_MASTER", 0], ["L:DO328_REFUEL_TRANSFER", 0]]);
});

test("it says which pump has to run: the one of the wing that gives", () => {
  assert.match(words(strip({ ...PARKED, REFUEL_TRANSFER: 1 })!), /Switch on the RH electric pump/);
  assert.match(words(strip({ ...PARKED, REFUEL_TRANSFER: 2 })!), /LH to RH/);
});

test("the picture gives the row its room: the sim's browser goes by the style, not by the height attribute", () => {
  const frame = new Frame();
  frame.press("page-fuel", at(PARKED));
  const find = (node: Node): Node | undefined => node.tag === "svg" && node.attributes.class === "scheme" ? node
    : node.children.map(one => typeof one === "string" ? undefined : find(one)).find(Boolean);
  const svg = find(frame.view(1600, 1000, at(PARKED), "running"))!;
  assert.match(String(svg.attributes.style), new RegExp(`height:${svg.attributes.height}px`));
});
