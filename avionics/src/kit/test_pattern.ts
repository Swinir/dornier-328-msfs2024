/** The radar's test picture: bands of its colours, the field that RCT adds, and what TGT finds. AOM volume 2, PDF page
 * 858; the widths are measured there. Black under RCT off is not drawn. */
import type { Colour } from "./colours.ts";
import { type Pen, polar } from "./pen.ts";

const BANDS: readonly (readonly [Colour, number, number])[] = [
  ["green", 0.2, 0.31], ["yellow", 0.31, 0.4], ["red", 0.4, 0.51], ["magenta", 0.51, 0.6]];
const FIELD = [0.6, 0.85, 0.955, 1] as const;
/** The target stands this far to each side of the nose, in degrees. */
const AIM = 9;

export interface Tested { readonly react: boolean; readonly target: boolean; readonly open: number }

export function testPattern(pen: Pen, x: number, y: number, radius: number, { react, target, open }: Tested): void {
  const band = (colour: Colour, from: number, to: number, wide = open) => {
    const many = Math.ceil(wide / 5), at = (i: number, far: number) => polar(x, y, i * wide / many, far * radius);
    const steps = Array.from({ length: 2 * many + 1 }, (_, i) => i - many);
    pen.shape([...steps.map(i => at(i, to)), ...steps.reverse().map(i => at(i, from))], { fill: colour, bare: true });
  };
  for (const [colour, from, to] of BANDS) band(colour, from, to);
  const [low, noise, high, end] = FIELD;
  if (react) {
    band("cyan", low, noise);
    band("cyan", high, end);
  }
  // the noise of the receiver
  for (let i = 0; i < 4; i++) {
    pen.arc(x, y, (noise + (high - noise) * (i + 0.5) / 4) * radius, -open, open,
      { colour: react ? "magenta" : "blue", width: 2, dash: [2 + i % 2 * 3, 7] });
  }
  if (target) band("red", (low + noise) / 2, end, AIM);
}
