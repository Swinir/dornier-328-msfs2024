/** Figures made of seven bars, for the small windows: the clearance head, the voltmeters and the landing elevation. */
import type { Colour } from "../kit/colours.ts";
import type { Pen, Places } from "../kit/pen.ts";

/** Which bars are lit: a the top one, then clockwise to f, g the middle one. */
const LIT: Readonly<Record<string, string>> = {
  0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abfgcd",
  "-": "g", E: "afged", r: "eg",
};
/** The ends of each bar in a box 1 wide and 2 high, 0 0 at its upper left. */
const BARS: Readonly<Record<string, readonly [number, number, number, number]>> = {
  a: [0, 0, 1, 0], b: [1, 0, 1, 1], c: [1, 1, 1, 2], d: [0, 2, 1, 2], e: [0, 1, 0, 2], f: [0, 0, 0, 1], g: [0, 1, 1, 1],
};

export interface Bars {
  /** The width and height of one figure, from the middle of a bar to that of the opposite one. */
  wide: number;
  high: number;
  /** From one figure to the next. */
  pitch: number;
  thick: number;
  colour?: Colour;
  /** How far the top leans to the right. */
  lean?: number;
}

/** Writes a row whose first figure has its middle at x. A point takes no place of its own. */
export function figures(pen: Pen, row: string, x: number, y: number, how: Bars): void {
  const { wide, high, pitch, thick, colour = "white", lean = 0 } = how, half = thick / 2;
  let middle = x;
  const place = (u: number, v: number): readonly [number, number] => [middle + u - lean * v / high, y + v];
  for (const letter of row) {
    if (letter === ".") {
      const u = wide / 2 - pitch + (pitch - wide) / 2, v = high / 2;
      const dot: Places = [[-half, -thick], [half, -thick], [half, 0], [-half, 0]];
      pen.shape(dot.map(([a, b]) => place(u + a, v + b + half)), { fill: colour, bare: true });
      continue;
    }
    for (const bar of LIT[letter] ?? "") {
      const [u0, v0, u1, v1] = BARS[bar], flat = v0 === v1, gap = thick * 0.12;
      const [a, b] = [(u0 - 0.5) * wide, (v0 - 1) * high / 2], [c, d] = [(u1 - 0.5) * wide, (v1 - 1) * high / 2];
      const [left, right, top, foot] = [a - half, a + half, b - half, b + half];
      const outline: Places = flat
        ? [[a + gap, b], [right, top], [c - half, top], [c - gap, b], [c - half, foot], [right, foot]]
        : [[a, b + gap], [right, foot], [right, d - half], [a, d - gap], [left, d - half], [left, foot]];
      pen.shape(outline.map(([u, v]) => place(u, v)), { fill: colour, bare: true });
    }
    middle += pitch;
  }
}
