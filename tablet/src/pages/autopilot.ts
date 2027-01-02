/** What the autopilot asks for and what the aircraft does, to see how well the simulator follows our flight guidance,
 * and the way in which the simulator is told the pitch. */
import type { Now } from "../kit/scheme.ts";
import { h, type Node } from "../kit/tree.ts";
import type { Order } from "./ground.ts";

/** Without "L:". The simulator stores it for the next flights. */
export const BY_EVENT = "DO328_AP_BY_EVENT";

/** The simulator's own variables that this page reads, by our names. Nose down and left bank are positive. */
export const FLOWN: Readonly<Record<string, readonly [string, string]>> = {
  FLOWN_PITCH: ["PLANE PITCH DEGREES", "degrees"], FLOWN_BANK: ["PLANE BANK DEGREES", "degrees"],
};

const WAYS = [[0, "As a variable"], [1, "By an event"]] as const;
const STATES = ["Off", "On", "Pilot steers"] as const;

/** What a tap on `auto-way-1` tells the simulator. */
export function choose(name: string): readonly Order[] {
  const [, value] = /^auto-way-([01])$/.exec(name) ?? [];
  return value === undefined ? [] : [{ variable: "L:" + BY_EVENT, unit: "number", value: Number(value) }];
}

/** Degrees with the side they point to: 2.5 and "up", "down" read 2.5° up. */
function angle(value: number, more: string, less: string): string {
  const size = Math.abs(value).toFixed(1);
  return size === "0.0" ? "0.0\u00B0" : `${size}\u00B0 ${value > 0 ? more : less}`;
}
const row = (name: string, asked: string, flown: string): Node => h("div", { class: "sum" },
  h("span", { class: "grow" }, name), h("span", { class: "most" }, asked), h("span", { class: "most" }, flown));

export function autopilot(now: Now): Node {
  const way = now("AP_BY_EVENT") > 0.5 ? 1 : 0;
  const state = STATES[Math.round(now("FGC_AP"))] ?? STATES[0], flies = state === STATES[1];
  const asks = (value: number, more: string, less: string) => flies ? angle(value, more, less) : "\u2013";
  return h("div", { class: "choices" },
    h("p", {}, "The Dornier's own flight guidance, with the modes and limits of the real one. NAV flies the route of "
      + "the flight management unit, not yet its heights."),
    h("div", { class: "follows" },
      h("div", { class: "sum head" }, h("span", { class: "grow" }, "Autopilot: " + state),
        h("span", { class: "most" }, "Asked for"), h("span", { class: "most" }, "Flown")),
      row("Pitch", asks(now("FGC_PITCH"), "up", "down"), angle(-now("FLOWN_PITCH"), "up", "down")),
      row("Bank", asks(now("FGC_BANK"), "right", "left"), angle(-now("FLOWN_BANK"), "right", "left")),
      h("div", { class: "chips" }, h("span", { class: "says wide" }, "How the simulator is told the pitch"),
        WAYS.map(([value, name]) => h("div", { class: "chip" + (value === way ? " chosen" : ""), role: "button",
          "aria-pressed": String(value === way), "data-press": "auto-way-" + value }, name))),
      h("p", {}, "Try the other way when the nose does not go where it is asked to.")));
}
