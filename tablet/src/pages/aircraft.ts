/** Choices about the aircraft itself: clean or dirty. The app only sets L:DO328_DIRT; the 3D model shows it. */
import { size } from "../kit/draw.ts";
import { h, type Node } from "../kit/tree.ts";

/** Without "L:". 0 is clean, 1 is dirty. */
export const DIRT = "DO328_DIRT";
export type Dirt = 0 | 1;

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

export const aircraft = (now: Dirt): Node => h("div", { class: "choices" },
  h("p", {}, "How the outside of the aircraft looks. The tablet keeps your choice for the next flights."),
  h("div", { class: "pair" }, CHOICES.map(({ dirt, name, about }) =>
    h("div", { class: "choice" + (dirt === now ? " chosen" : ""), role: "button", "aria-pressed": String(dirt === now),
      "data-press": "dirt" + dirt }, skin(dirt), h("div", { class: "line" }, h("h2", {}, name),
      dirt === now && h("span", { class: "tick" }, h("svg", { viewBox: "0 0 24 24", style: size(28) },
        h("polyline", { points: "4,13 10,19 20,6" })), "Chosen")), h("p", {}, about)))));
