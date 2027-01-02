/** Draws the words in and around the ball, and the deviation scales at its edge. */
import type { Colour } from "../kit/colours.ts";
import { type Pen, type Places } from "../kit/pen.ts";
import type { Ball } from "./attitude.ts";
import type { Deviations } from "./deviation.ts";
import { BALL, FLAT } from "./layout.ts";
import type { Mode } from "./modes.ts";
import type { Caution } from "./sensed.ts";

const { x: X, y: Y, r: R } = BALL;
/** From dot to dot of the two scales, and where they stand. */
const ACROSS = 35, DOWN = 33, BELOW = Y + R + 22, BESIDE = X + FLAT + 26;

/** Words in a box, which hides what is under it. */
export function boxed(pen: Pen, words: string, x: number, y: number, colour: Colour, size = 18): void {
  const rows = words.split("\n"), wide = Math.max(...rows.map(row => row.length)) * size * 0.8 + 10;
  const high = (rows.length * 1.5 - 0.5) * size + 14;
  pen.box(x - wide / 2, y - high / 2, wide, high, { fill: "black", colour, width: 2 });
  pen.text(words, x, y - (rows.length - 1) * size * 0.75, { size, colour });
}

export function drawModes(pen: Pen, mode: Mode, fail: boolean): void {
  if (fail || mode.fail) {
    pen.text("FD FAIL", X, 40, { colour: "amber", size: 22 });
    return;
  }
  pen.text(mode.armedLateral, 170, 40, { size: 19 });
  pen.text(mode.lateral, 282, 40, { colour: "green", size: 23 });
  pen.text(mode.vertical, 402, 40, { colour: "green", size: 23 });
  pen.text(mode.armedVertical, 513, 40, { size: 19 });
  const left = mode.arrow.includes("\u2190"), right = mode.arrow.includes("\u2192");
  if (!left && !right) return;
  const how = { colour: "green", width: 3.5 } as const;
  pen.line([[X - 20, 72], [X + 20, 72]], how);
  if (left) pen.line([[X - 12, 64], [X - 21, 72], [X - 12, 80]], how);
  if (right) pen.line([[X + 12, 64], [X + 21, 72], [X + 12, 80]], how);
}

/** Where the autopilot stands, and in what colour: PDF page 516. */
const AUTOPILOT = { on: ["AP", "green"], off: ["AP", "red"], tcs: ["TCS", "white"] } as const;

export function drawAround(pen: Pen, ball: Ball, mode: Mode, sources: { attitude: string; air: string },
  tested: boolean): void {
  if (mode.autopilot) {
    const [text, colour] = AUTOPILOT[mode.autopilot];
    pen.text(text, 184, 128, { colour, size: 21 });
  }
  // green: an estimate, the manual's page does not say it
  if (mode.categoryTwo && !ball.declutter) pen.text("CAT 2", 524, 128, { colour: "green", size: 19 });
  if (ball.fail) boxed(pen, tested ? "ATT\nTEST" : "ATT\nFAIL", X, Y - 84, tested ? "amber" : "red", 21);
  pen.text(sources.attitude, 222, 88, { colour: "amber", size: 17 });
  pen.text(sources.air, 478, 88, { colour: "amber", size: 17 });
  if (ball.alert) boxed(pen, ball.alert, X - 108, Y - 58, "amber");
  // "in blue": the light one of the tubes, for the sky is blue too; the box is an estimate
  if (ball.pushes) boxed(pen, "PUSHER", X - 98, Y - 100, "cyan", 16);
  if (ball.marker) boxed(pen, ball.marker.letter, X - 122, Y + 62, ball.marker.colour, 21);
  if (ball.ground) boxed(pen, "GPWS", X + 98, Y - 62, "red", 18);
  else if (ball.glide) boxed(pen, "BELOW\nGLIDE", X + 98, Y - 62, "amber", 16);
  if (ball.radio) pen.text(ball.radio.text, X, Y + 122, { colour: ball.radio.colour, size: 23 });
  if (!ball.minimum) return;
  const { text, label, colour } = ball.minimum;
  pen.text(text, 506, 506, { colour, size: 18, align: "right" });
  pen.text(label, 516, 506, { colour: text[0] === "-" ? "cyan" : colour, size: 18, align: "left" });
}

/** Where the comparison's words stand: PDF page 548, measured in its figure. FWC is not in it: estimate. */
const APART: Readonly<Record<Caution, readonly [x: number, y: number]>> = {
  ATT: [X + 104, Y - 100], HDG: [430, 526], IAS: [76, Y - 94], ALT: [652, Y - 94], LOC: [X + 112, BELOW - 16],
  GS: [BESIDE, Y + 98], RA: [652, Y + 94], ENG: [X - 104, Y + 104],
  FWC: [X - 86, Y + 133],
};
export function drawApart(pen: Pen, words: readonly Caution[]): void {
  for (const one of words) boxed(pen, one, ...APART[one], "amber", one === "ALT" || one === "RA" ? 18 : 16);
}

/** The pointers have their tip cut off, but for the flight management's, PDF page 519. */
const BEAM: Places = [[8, -5], [22, -13], [22, 13], [8, 5]];
const PATH: Places = [[-8, 0], [-24, -11], [-24, 11]];

export function drawDeviations(pen: Pen, { lateral, slope }: Deviations): void {
  if (lateral) {
    for (const dot of [-2, -1, 1, 2]) pen.arc(X + dot * ACROSS, BELOW, 4.5, 0, 360, { width: 2.5 });
    pen.box(X - 6, BELOW - 9, 12, 18, { width: 2.5 });
    const at = lateral.at;
    if (at !== undefined) {
      pen.at(X + at * ACROSS, BELOW, 90, () => pen.shape(BEAM, { fill: lateral.colour, bare: true }));
    }
  }
  if (!slope) return;
  for (const dot of [-2, -1, 1, 2]) pen.arc(BESIDE, Y + dot * DOWN, 4.5, 0, 360, { width: 2.5 });
  pen.box(BESIDE - 9, Y - 6, 18, 12, { width: 2.5 });
  const { beam, path } = slope;
  if (beam !== undefined) {
    pen.at(BESIDE, Y + beam * DOWN, 0, () => pen.shape(BEAM, { fill: slope.colour, bare: true }));
  }
  if (path !== undefined) {
    pen.at(BESIDE, Y + path * DOWN, 0, () => pen.shape(PATH, { fill: "magenta", bare: true }));
  }
  if (slope.vta) pen.text("VTA", BESIDE, Y - DOWN * 2 - 36, { colour: "magenta", size: 17 });
  if (slope.failed) pen.text("G\nS", BESIDE + 21, Y - DOWN * 2 + 4, { colour: "red", size: 17 });
}
