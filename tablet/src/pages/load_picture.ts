/** The picture of the load sheet: weight upwards, balance to the right, the allowed field, and where the aircraft is
 * without its fuel and with it. */
import { h, type Node } from "../kit/tree.ts";
import FIGURES from "./loading.json" with { type: "json" };

const WIDE = 560, HIGH = 330, LEFT = 86, FOOT = 40, TOP = 12, RIGHT = 14;
/** Pounds and percent at the edges of the picture. */
const PERCENT = [10, 45] as const, POUNDS = [19000, 32000] as const;

const x = (at: number): number => LEFT + (at - PERCENT[0]) / (PERCENT[1] - PERCENT[0]) * (WIDE - LEFT - RIGHT);
const y = (weight: number): number =>
  HIGH - FOOT - (weight - POUNDS[0]) / (POUNDS[1] - POUNDS[0]) * (HIGH - FOOT - TOP);
const kept = (value: number, low: number, high: number): number => Math.min(Math.max(value, low), high);
interface Point { readonly weight: number; readonly at: number }
/** A point, kept inside the picture. */
const spot = ({ weight, at }: Point): readonly [number, number] =>
  [x(kept(at, ...PERCENT)), y(kept(weight, ...POUNDS))].map(value => Math.round(value * 10) / 10) as [number, number];

export function envelope(dry: Point, full: Point, high: number): Node {
  const { forward, aft, limits } = FIGURES, takeoff = limits.takeoff;
  const inside = forward.filter(([pounds]) => pounds <= takeoff);
  const field = [...inside.map(([weight, at]) => [at, weight]), [aft, takeoff], [aft, inside[0][0]]]
    .map(([at, weight]) => spot({ weight, at }).join(",")).join(" ");
  const [from, to] = [spot(dry), spot(full)];
  return h("svg", { class: "envelope", viewBox: `0 0 ${WIDE} ${HIGH}`,
    style: `width:${Math.round(high * WIDE / HIGH)}px;height:${high}px` },
  [20000, 24000, 28000, 32000].map(weight => [h("path", { class: "grid", d: `M${LEFT} ${y(weight)} H${WIDE - RIGHT}` }),
    h("text", { x: LEFT - 8, y: y(weight) + 6, class: "right" }, String(weight / 1000) + ",000")]),
  [10, 20, 30, 40].map(at => [h("path", { class: "grid", d: `M${x(at)} ${TOP} V${HIGH - FOOT}` }),
    h("text", { x: x(at), y: HIGH - 14, class: "middle" }, at + " %")]),
  h("polygon", { points: field, class: "field" }),
  h("path", { class: "limit", d: `M${x(forward[0][1])} ${y(limits.zero_fuel)} H${x(aft)}` }),
  h("polyline", { points: `${from.join(",")} ${to.join(",")}`, class: "burn" }),
  h("circle", { cx: from[0], cy: from[1], r: 7, class: "dry" }),
  h("circle", { cx: to[0], cy: to[1], r: 9, class: "full" }));
}
