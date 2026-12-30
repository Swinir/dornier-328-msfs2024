/** The parked aircraft from above, with its doors and the vehicles beside it. Lengths in decimetres: across from the
 * middle, right is positive, and back from the nose. From tools/blender/wing/shape.py and data/airframe-shape.json. */
import type { Spot } from "../kit/geometry.ts";
import { h, type Node } from "../kit/tree.ts";
import type { State } from "./ground.ts";

const WIDE = 250, HIGH = 236;
const both = (half: readonly Spot[]): string =>
  [...half, ...[...half].reverse().map(([x, y]): Spot => [-x, y])].map(spot => spot.join(",")).join(" ");
const BODY = "M0 0 C5 3 10 14 12 32 L12 145 C11 172 5 196 0 210 C-5 196 -11 172 -12 145 L-12 32 C-10 14 -5 3 0 0 Z";
const WING = both([[0, 77], [41, 77], [93, 83], [105, 94], [104, 97], [35, 100], [0, 100]]);
const TAIL = both([[0, 192], [30, 198], [34, 206], [33, 209], [0, 209]]);
const NACELLE = "M-4 52 L4 52 L6 64 L6 96 L3 112 L-3 112 L-6 96 L-6 64 Z";

/** Each door: side, back from the nose, and how long it is. */
const DOORS = [["door0", -1, 40, 8], ["door1", -1, 143, 10], ["door2", 1, 126, 7]] as const;
/** Each vehicle: its middle, width and length, and the line from it to the aircraft. */
const VEHICLES = [["power", -46, 20, 20, 26, [[-36, 25], [-10, 25]]], ["fuel", 80, 40, 22, 52, [[74, 66], [66, 80]]],
  ["baggage", -50, 143, 50, 14, [[-25, 143], [-13, 143]]], ["catering", 46, 126, 50, 20, [[21, 126], [13, 126]]],
  ["tug", 0, -16, 16, 18, [[0, -7], [0, 16]]]] as const;

export function plan(state: (id: string) => State, high: number): Node {
  return h("svg", { class: "plan", viewBox: `${-WIDE / 2} -28 ${WIDE} ${HIGH + 6}`,
    style: `width:${Math.round(high * WIDE / (HIGH + 6))}px;height:${high}px` },
  h("polygon", { points: TAIL, class: "skin" }), h("path", { d: BODY, class: "skin" }),
  h("polygon", { points: WING, class: "skin" }),
  [-1, 1].map(side => h("g", { transform: `translate(${side * 35.4} 0)` },
    h("path", { d: NACELLE, class: "skin" }), h("path", { d: "M-18 54.5 L18 54.5", class: "blades" }))),
  h("path", { d: "M-7 19 Q0 13 7 19 L6 24 Q0 20 -6 24 Z", class: "glass" }),
  VEHICLES.map(([id, x, y, wide, long, [from, to]]) => {
    const { power } = state(id);
    return h("g", { class: "vehicle " + power },
      h("polyline", { points: `${from.join(",")} ${to.join(",")}`, class: "line" }),
      h("rect", { x: x - wide / 2, y: y - long / 2, width: wide, height: long, rx: 3 }));
  }),
  DOORS.map(([id, side, back, long]) => {
    const { power } = state(id), out = side * (power === "dead" ? 11 : 15);
    return h("rect", { x: Math.min(out, out + side * 3), y: back - long / 2, width: 3, height: long,
      class: "door " + power });
  }));
}
