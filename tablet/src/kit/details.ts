/** What a tap on a part opens: what it is for, its numbers, and the circuit breakers of a bus. */
import LIST from "../pages/electrics/breakers.json" with { type: "json" };
import { size } from "./draw.ts";
import { type Now, on, type Subject } from "./scheme.ts";
import { h, type Node } from "./tree.ts";

/** How many pulled breakers there is room to name. */
const NAMED = 6;

function breakers(bus: string, now: Now): Node | undefined {
  const mine = LIST.breakers.filter(one => one[0] === bus), out = mine.filter(one => on(now(one[4])));
  if (!mine.length) return undefined;
  return h("div", { class: "breakers" }, h("h3", {}, "Circuit breakers"),
    h("p", {}, out.length ? `${out.length} of ${mine.length} pulled:` : `All ${mine.length} are in.`),
    out.slice(0, NAMED).map(([, place, name, size]) =>
      h("div", { class: "row" }, h("span", { class: "place" }, place), h("span", { class: "grow" }, name),
        h("span", {}, size + " A"))),
    out.length > NAMED && h("p", {}, `and ${out.length - NAMED} more`));
}

/** The panel at the left or right edge. `blind`: the systems do not run, so there are no numbers. */
export const details = (one: Subject, now: Now, blind: boolean, left: boolean): Node =>
  h("div", { class: "details " + (left ? "left" : "right") },
    h("div", { class: "head" }, h("h2", {}, one.name),
      h("div", { class: "close", role: "button", "aria-label": "Close", "data-press": "close" },
        h("svg", { viewBox: "0 0 24 24", style: size(30) }, h("polyline", { points: "4,4 20,20" }),
          h("polyline", { points: "20,4 4,20" })))),
    h("p", {}, one.about),
    one.rows.map(([label, value]) =>
      h("div", { class: "row" }, h("span", { class: "grow" }, label),
        h("span", { class: "number" }, blind ? "-" : value(now)))),
    one.breakers && !blind && breakers(one.breakers, now));
