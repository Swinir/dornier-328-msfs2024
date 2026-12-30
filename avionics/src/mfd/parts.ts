/** The words, boxes, valves and scales that the system pages are made of. A page is a list of them, so all that a page
 * decides can be tested without a canvas. Colours: AOM volume 2, PDF pages 585 to 611, frames in cyan by the photos. */
import type { Colour } from "../kit/colours.ts";
import type { Line, Pen, Places, Shape, Words } from "../kit/pen.ts";
import { Pen as Ruler } from "../kit/pen.ts";

export type Part =
  | { readonly kind: "line"; readonly places: Places; readonly how: Line }
  | { readonly kind: "shape"; readonly places: Places; readonly how: Shape }
  | { readonly kind: "ring"; readonly x: number; readonly y: number; readonly radius: number; readonly how: Shape }
  | { readonly kind: "words"; readonly words: string; readonly x: number; readonly y: number; readonly how: Words };
/** Parts, lists of parts, and nothing for what is not shown. */
export type Parts = readonly (Part | Parts | false | undefined)[];

export const SMALL = 16, HIGH = 26;

export const words = (text: string, x: number, y: number, how: Words = {}): Part =>
  ({ kind: "words", words: text, x, y, how: { size: SMALL, narrow: 0.95, ...how } });
export const line = (places: Places, how: Line = {}): Part => ({ kind: "line", places, how: { width: 2.5, ...how } });
export const shape = (places: Places, how: Shape = {}): Part =>
  ({ kind: "shape", places, how: { width: 2.5, ...how } });
export const ring = (x: number, y: number, radius: number, how: Shape = {}): Part =>
  ({ kind: "ring", x, y, radius, how: { width: 2.5, ...how } });
export const box = (x: number, y: number, wide: number, high: number, how: Shape = {}): Part =>
  shape([[x, y], [x + wide, y], [x + wide, y + high], [x, y + high]], how);

/** A figure in its frame, the middle of the frame at x and y, with a unit behind it or before it. */
export function value(text: string, x: number, y: number, wide: number, unit = "", colour: Colour = "white",
  before = false): Parts {
  const half = wide / 2;
  return [
    box(x - half, y - HIGH / 2, wide, HIGH, { colour: "cyan", width: 2, fill: "black" }),
    words(text, x + half - 7, y, { align: "right", colour, size: 17 }),
    unit !== "" && words(unit, before ? x - half - 6 : x + half + 6, y, { align: before ? "right" : "left" }),
  ];
}

/** A message in its own frame: cyan for a state, amber for a caution, red for a warning. */
export function note(text: string, x: number, y: number, colour: Colour, wide = 0): Parts {
  const long = Math.max(wide, Ruler.long(text, SMALL, 0.95) + 16);
  return [box(x - long / 2, y - 12, long, 24, { colour, width: 2, fill: "black" }), words(text, x, y, { colour })];
}
/** Messages one below the other. Those that do not hold leave no gap. */
export function notes(x: number, y: number, wide: number,
  told: readonly (readonly [holds: boolean, text: string, colour: Colour])[]): Parts {
  return told.filter(([holds]) => holds).map(([, text, colour], i) => note(text, x, y + i * 26, colour, wide));
}

/** A valve in a pipe. The bar in the circle lies along the pipe when it is open and across it when closed. */
export function valve(x: number, y: number, open: boolean, pipe: "up" | "level", colour: Colour, radius = 20): Parts {
  const upright = open === (pipe === "up"), end = radius - 1;
  return [ring(x, y, radius, { colour, fill: "black" }),
    line(upright ? [[x, y - end], [x, y + end]] : [[x - end, y], [x + end, y]], { colour, width: 3 })];
}

/** A filled pointer whose tip is at x and y and which points to the right (90), the left (270), up (0) or down. */
export function tip(x: number, y: number, way: 0 | 90 | 180 | 270, colour: Colour = "white", long = 14): Part {
  const half = long * 0.55;
  return shape(way === 90 ? [[x, y], [x - long, y - half], [x - long, y + half]]
    : way === 270 ? [[x, y], [x + long, y - half], [x + long, y + half]]
      : way === 0 ? [[x, y], [x - half, y + long], [x + half, y + long]]
        : [[x, y], [x - half, y - long], [x + half, y - long]], { colour, fill: colour, width: 1 });
}

/** The colour of a value: that of the first limit above it. The last colour holds for all that is higher. */
export function band(value: number, limits: readonly (readonly [below: number, colour: Colour])[],
  last: Colour): Colour {
  return limits.find(([below]) => value < below)?.[1] ?? last;
}

export function flat(parts: Parts): Part[] {
  const found: Part[] = [];
  for (const part of parts) {
    if (!part) continue;
    if ("kind" in part) found.push(part);
    else found.push(...flat(part));
  }
  return found;
}
export function paint(pen: Pen, parts: readonly Part[]): void {
  for (const part of parts) {
    if (part.kind === "line") pen.line(part.places, part.how);
    else if (part.kind === "shape") pen.shape(part.places, part.how);
    else if (part.kind === "ring") pen.arc(part.x, part.y, part.radius, 0, 360, part.how);
    else pen.text(part.words, part.x, part.y, part.how);
  }
}
