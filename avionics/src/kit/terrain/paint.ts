/** Paints one line of the radar's picture as a slice of its sector, the aircraft at (`middle`, `middle`) and the far
 * end of the range at that radius, heading up. */
import { LINE } from "./sweep.ts";

export interface Brush {
  beginPath(): void;
  closePath(): void;
  arc(x: number, y: number, radius: number, from: number, to: number, back?: boolean): void;
  fill(): void;
  fillStyle: string | CanvasGradient | CanvasPattern;
  globalCompositeOperation: GlobalCompositeOperation;
}

/** Degrees that a slice reaches over its neighbours, so that no seam is left between them. */
const OVER = 0.15;
const TURN = Math.PI / 180;

/** `levels` from near to far, each 0 none or 1 to 3 for the colours. With a `ground` colour the slice is painted in it
 * first; without, what was there is taken away and what lies under the canvas shows. */
export function paintLine(on: Brush, middle: number, radius: number, angle: number, levels: Uint8Array,
  colours: readonly string[], ground?: string): void {
  const from = (angle - LINE / 2 - OVER - 90) * TURN, to = (angle + LINE / 2 + OVER - 90) * TURN;
  const slice = (near: number, far: number) => {
    on.beginPath();
    on.arc(middle, middle, far, from, to);
    on.arc(middle, middle, near, to, from, true);
    on.closePath();
    on.fill();
  };
  if (ground === undefined) on.globalCompositeOperation = "destination-out";
  on.fillStyle = ground ?? "#000000";
  slice(0, radius);
  on.globalCompositeOperation = "source-over";
  for (let start = 0, at = 1; at <= levels.length; at++) {
    if (at < levels.length && levels[at] === levels[start]) continue;
    if (levels[start]) {
      on.fillStyle = colours[levels[start] - 1];
      slice(start * radius / levels.length, at * radius / levels.length);
    }
    start = at;
  }
}
