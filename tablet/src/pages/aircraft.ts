/** Choices about the aircraft itself: clean or dirty, control columns out of the way of the screens, the pedals, and
 * whether the cockpit is kept for the next flight. The app only sets variables: the 3D model shows L:DO328_DIRT and
 * L:DO328_YOKE_HIDDEN_L and _R, and a screen of the cockpit keeps the state (avionics/src/kit/state.ts). */
import { size } from "../kit/draw.ts";
import type { Now } from "../kit/scheme.ts";
import { h, type Node } from "../kit/tree.ts";
import type { Order } from "./ground.ts";

/** Without "L:". 0 is clean, 1 is dirty. */
export const DIRT = "DO328_DIRT";
export type Dirt = 0 | 1;
/** Without "L:". 1: the rudder pedals steer as on the real aircraft, and do not work the tiller. */
export const PEDALS = "DO328_PEDALS_REAL";
/** Without "L:". 1: nothing is kept for the next flight. */
export const STATE_OFF = "DO328_STATE_OFF";
/** Without "L:". 1: a part that has failed stays failed in the next flight. */
export const STATE_FAILURES = "DO328_STATE_FAILURES";

const CHOICES = [{ dirt: 0, name: "Clean", about: "Washed not long ago" },
  { dirt: 1, name: "Dirty", about: "Soot, oil and dust from daily work" }] as const;

/** What runs down on the dirty skin: from which rivet, how far, how wide and how dark. */
const STREAKS = [[0, 70, 5, 0.35], [1, 26, 3, 0.25], [3, 104, 7, 0.55], [4, 48, 4, 0.3], [6, 88, 5, 0.4],
  [7, 34, 9, 0.5], [8, 60, 3, 0.25]] as const;

/** A piece of skin with a seam and rivets. */
function skin(dirt: Dirt): Node {
  const rivets = [40, 80, 120, 160, 200, 240, 280, 320, 360];
  return h("svg", { viewBox: "0 0 400 200", width: 400, height: 200, class: "skin" },
    h("rect", { x: 0, y: 0, width: 400, height: 200, class: "paint" }),
    dirt === 1 && [h("path", { d: "M0 142 Q120 118 210 136 T400 108 L400 200 L0 200 Z", class: "dust" }),
      STREAKS.map(([i, long, wide, dark]) => h("path", { class: "streak", "fill-opacity": dark,
        transform: `translate(${rivets[i]} 70)`,
        d: `M${-wide} 0 L${wide} 0 Q${wide} ${long / 2} 0 ${long} Q${-wide} ${long / 2} ${-wide} 0 Z` })),
      h("path", { d: "M0 54 L400 54 L400 63 L0 65 Z", class: "streak", "fill-opacity": 0.25 })],
    h("polyline", { points: "0,58 400,58", class: "seam" }),
    rivets.map(x => h("circle", { cx: x, cy: 70, r: 3.5, class: "rivet" })));
}

/** The columns: a click on the boot at the foot of one in the cockpit does the same. */
const COLUMNS = [["L", "Captain's column"], ["R", "First officer's column"]] as const;
const away = (side: string, now: Now): boolean => now("YOKE_HIDDEN_" + side) > 0.5;

/** What a tap on `column-L` or `column-R` tells the simulator. */
export function column(name: string, now: Now): readonly Order[] {
  const one = COLUMNS.find(([side]) => "column-" + side === name);
  if (!one) return [];
  return [{ variable: "L:DO328_YOKE_HIDDEN_" + one[0], unit: "number", value: away(one[0], now) ? 0 : 1 }];
}

/** What a tap on the switch of the pedals tells the simulator. */
export const pedals = (now: Now): readonly Order[] =>
  [{ variable: "L:" + PEDALS, unit: "number", value: now("PEDALS_REAL") > 0.5 ? 0 : 1 }];

/** What a tap tells the simulator of the state that is kept: `state` switches it, `state-failures` the failed parts,
 * `forget` drops this livery's. */
export function state(name: "state" | "state-failures" | "forget", now: Now): readonly Order[] {
  if (name === "forget") return [{ variable: "L:DO328_STATE_FORGET", unit: "number", value: 1 }];
  const [variable, short] = name === "state" ? [STATE_OFF, "STATE_OFF"] : [STATE_FAILURES, "STATE_FAILURES"];
  return [{ variable: "L:" + variable, unit: "number", value: now(short) > 0.5 ? 0 : 1 }];
}

function kept(now: Now, asked: boolean): Node {
  const on = !(now("STATE_OFF") > 0.5), broken = now("STATE_FAILURES") > 0.5, forgotten = now("STATE_FORGET") > 0.5;
  return h("div", { class: "pair" },
    h("div", { class: "choice" + (on ? " chosen" : ""), role: "button", "aria-pressed": String(on), "data-press": "state" },
      h("div", { class: "line" }, h("h2", {}, "Keep switches and breakers"), h("span", { class: "tick" },
        on ? "On" : "Off"))),
    h("div", { class: "choice" + (broken ? " chosen" : ""), role: "button", "aria-pressed": String(broken),
      "data-press": "state-failures" },
    h("div", { class: "line" }, h("h2", {}, "Keep failed parts"), h("span", { class: "tick" }, broken ? "On" : "Off"))),
    h("div", { class: "choice", role: "button", "data-press": "forget" },
      h("div", { class: "line" }, h("h2", {}, "Reset this livery"), h("span", { class: "tick" },
        forgotten ? "Done: the next flight starts as new" : asked ? "Tap again to reset" : "Reset"))));
}

export const aircraft = (chosen: Dirt, now: Now, asked = false): Node => h("div", { class: "choices" },
  h("p", {}, "How the outside of the aircraft looks. The tablet keeps your choice for the next flights."),
  h("div", { class: "pair" }, CHOICES.map(({ dirt, name, about }) =>
    h("div", { class: "choice" + (dirt === chosen ? " chosen" : ""), role: "button",
      "aria-pressed": String(dirt === chosen), "data-press": "dirt" + dirt }, skin(dirt),
      h("div", { class: "line" }, h("h2", {}, name),
      dirt === chosen && h("span", { class: "tick" }, h("svg", { viewBox: "0 0 24 24", style: size(28) },
        h("polyline", { points: "4,13 10,19 20,6" })), "Chosen")), h("p", {}, about)))),
  h("p", { class: "columns" }, "A column can go out of the way of the screens. The controls work all the same."),
  h("div", { class: "pair" }, COLUMNS.map(([side, name]) =>
    h("div", { class: "choice" + (away(side, now) ? " chosen" : ""), role: "button",
      "aria-pressed": String(away(side, now)), "data-press": "column-" + side },
    h("div", { class: "line" }, h("h2", {}, name),
      h("span", { class: "tick" }, away(side, now) ? "Hidden" : "Shown"))))),
  h("p", { class: "columns" }, "On the ground: without an axis for the tiller, leave the pedals working it."),
  h("div", { class: "pair" }, h("div", { class: "choice" + (now("PEDALS_REAL") > 0.5 ? "" : " chosen"),
    role: "button", "aria-pressed": String(!(now("PEDALS_REAL") > 0.5)), "data-press": "pedals" },
  h("div", { class: "line" }, h("h2", {}, "Rudder pedals work the tiller"),
    h("span", { class: "tick" }, now("PEDALS_REAL") > 0.5 ? "Off: 10 degrees" : "On: 60 degrees"))),
  h("div", { class: "choice", role: "button", "data-press": "lever-open" },
    h("div", { class: "line" }, h("h2", {}, "Hardware power levers"), h("span", { class: "tick" }, "Calibrate")))),
  h("p", { class: "columns" }, "A flight that starts cold on the ground has the cockpit as this livery left it."),
  kept(now, asked));
