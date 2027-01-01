/** The calibration of hardware power levers, on the page Aircraft: the player holds the lever at a place and taps it.
 * The module does the rest (systems/sim/src/levers.rs), and only while it is on. */
import type { Now } from "../kit/scheme.ts";
import { h, type Node } from "../kit/tree.ts";
import type { Order } from "./ground.ts";

/** The places, with their bit of `DO328_LEVER_<n>_HAS`. */
const PLACES = [["REV", 1, "Full reverse"], ["GI", 2, "Ground idle"], ["FI", 4, "Flight idle"],
  ["MAX", 8, "Full power"]] as const;
const NEEDED = 2 | 4 | 8;
const SIDES = [[1, "Left lever"], [2, "Right lever"]] as const;

/** The aircraft's own levers, by our names. */
export const LEVERS_GIVEN: Readonly<Record<string, readonly [string, string]>> = {
  LEVER_1_IS: ["GENERAL ENG THROTTLE LEVER POSITION:1", "percent"],
  LEVER_2_IS: ["GENERAL ENG THROTTLE LEVER POSITION:2", "percent"],
};
/** What the tablet keeps for the next flights, by variable. */
export const KEPT_LEVERS: Readonly<Record<string, string>> = kept();
function kept(): Record<string, string> {
  const all: Record<string, string> = { "L:DO328_LEVER_CAL": "do328.lever.on" };
  for (const [n] of SIDES) {
    for (const what of ["HAS", "REV", "GI", "FI", "MAX"]) all[`L:DO328_LEVER_${n}_${what}`] = `do328.lever.${n}.${what}`;
  }
  return all;
}

const order = (name: string, value: number): Order => ({ variable: "L:DO328_" + name, unit: "number", value });

/** What a tap on `lever-on`, `lever-reset` or `lever-1-GI` tells the simulator. */
export function press(name: string, now: Now): readonly Order[] {
  if (name === "lever-on") return [order("LEVER_CAL", now("LEVER_CAL") > 0.5 ? 0 : 1)];
  if (name === "lever-reset") return [order("LEVER_CAL", 0), order("LEVER_1_HAS", 0), order("LEVER_2_HAS", 0)];
  const [, n, what] = /^lever-([12])-(\w+)$/.exec(name) ?? [];
  const place = PLACES.find(([id]) => id === what);
  if (!place || !(now(`LEVER_${n}_HEARD`) > 0.5)) return [];
  return [order(`LEVER_${n}_${what}`, now(`LEVER_${n}_RAW`)),
    order(`LEVER_${n}_HAS`, now(`LEVER_${n}_HAS`) | place[1])];
}

/** What is wrong with a lever's places, in words. As systems/core/src/engines/calibration.rs takes them. */
function wrong(n: number, now: Now): string | undefined {
  const has = now(`LEVER_${n}_HAS`);
  if ((has & NEEDED) !== NEEDED) return "Set ground idle, flight idle and full power.";
  const at = PLACES.filter(([, bit]) => has & bit).map(([place]) => now(`LEVER_${n}_${place}`));
  const way = Math.sign(now(`LEVER_${n}_MAX`) - now(`LEVER_${n}_GI`));
  return at.every((one, i) => i === 0 || (one - at[i - 1]) * way > 0) ? undefined
    : "The places are out of order: set them again.";
}

const button = (name: string, words: string, set: boolean): Node =>
  h("div", { class: "chip" + (set ? " chosen" : ""), role: "button", "aria-pressed": String(set), "data-press": name },
    words);

export function levers(now: Now): Node {
  const on = now("LEVER_CAL") > 0.5;
  return h("div", { class: "choices levers" },
    h("div", { class: "chips" }, button("lever-close", "Back", false), button("lever-on",
      on ? "Calibration on" : "Calibration off", on), button("lever-reset", "Reset", false)),
    h("p", {}, "For hardware power levers. Hold your lever at a place and tap it; without reverse leave that one "
      + "out. While it is on, your levers place the aircraft's."),
    h("div", { class: "pair" }, SIDES.map(([n, name]) => h("div", { class: "choice" },
      h("div", { class: "line first" }, h("h2", {}, name)),
      h("p", {}, now(`LEVER_${n}_HEARD`) > 0.5 ? `Your lever: ${Math.round(now(`LEVER_${n}_RAW`))}`
        : "Move the lever: nothing heard from it yet."),
      h("div", { class: "chips" }, PLACES.map(([place, bit, words]) =>
        button(`lever-${n}-${place}`, words, (now(`LEVER_${n}_HAS`) & bit) > 0))),
      h("p", {}, wrong(n, now) ?? `Aircraft lever: ${Math.round(now(`LEVER_${n}_IS`))} %`)))));
}
