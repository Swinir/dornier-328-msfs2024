/** Draws the speed tape. */
import { crossed } from "../kit/cross.ts";
import type { Pen, Places } from "../kit/pen.ts";
import type { Wheel } from "./flash.ts";
import type { Colour } from "../kit/colours.ts";
import { SPEED, TAPE } from "./layout.ts";
import type { SpeedTape } from "./speed.ts";

const { left: L, right: R } = SPEED, { top, bottom, middle: Y, half } = TAPE;
const HIGH = bottom - top;
/** The window: a low part for the tens, a tall one at the right in which the last figure rolls. */
const WINDOW: Places = [[L + 4, Y - 19], [84, Y - 19], [84, Y - 46], [109, Y - 46], [109, Y + 46], [84, Y + 46],
  [84, Y + 19], [L + 4, Y + 19]];

/** A figure that rolls down to make room for the next one. */
export function drawWheel(pen: Pen, { digit, roll }: Wheel, x: number, y: number, size: number, colour: Colour,
  blank = false): void {
  const step = size * 1.4;
  if (!blank) pen.text(digit, x, y + roll * step, { size, colour });
  if (roll > 0) pen.text((digit + 1) % 10, x, y + (roll - 1) * step, { size, colour });
}

/** The chosen value's triangle. At the end of the tape only the half that is still on it shows. */
export function drawBug(pen: Pen, x: number, up: number, way: 1 | -1, colour: Colour): void {
  const y = Y - up, a = up >= half ? 0 : -10, b = up <= -half ? 0 : 10;
  pen.shape([[x, y], [x + 17 * way, y + a], [x + 17 * way, y + b]], { fill: colour, colour, width: 1.5 });
}

/** The targets of the FMS in VNAV: a hollow magenta arrowhead, PDF pages 530 and 535. */
export function drawTarget(pen: Pen, x: number, up: number, way: 1 | -1): void {
  const y = Y - up, a = up >= half ? 0 : -10, b = up <= -half ? 0 : 10;
  pen.shape([[x, y], [x + 17 * way, y + a], [x + 17 * way, y + b]], { colour: "magenta", width: 2 });
}

/** The speeds of the reference data: a tick, and the name at the right of it. */
function bugs(pen: Pen, tape: SpeedTape): void {
  const { bugColour: colour } = tape;
  for (const { up, label, aside } of tape.bugs) {
    const y = Y - up, x = R + 16 + aside * 17;
    pen.line([[R + 3, y], [x, y]], { colour });
    pen.line([[x, y - 6], [x, y + 6]], { colour });
    pen.text(label, x + 6, y, { colour, size: 14, align: "left", narrow: 0.9 });
  }
  if (tape.reference === undefined) return;
  const y = Y - tape.reference;
  pen.line([[R + 16, y - 13], [R + 4, y - 13], [R + 4, y - 7], [R + 12, y], [R + 4, y + 7], [R + 4, y + 13],
    [R + 16, y + 13]], { colour: tape.referenceColour });
}

function inside(pen: Pen, tape: SpeedTape): void {
  for (const { up, label } of tape.marks) {
    pen.line([[R - 13, Y - up], [R, Y - up]], { width: 2.5 });
    pen.text(label, R - 19, Y - up, { size: 18, align: "right", narrow: 0.95 });
  }
  if (tape.over !== undefined) pen.box(R - 9, top, 9, half - tape.over, { fill: "red", bare: true });
  if (tape.under !== undefined) pen.box(R - 9, Y - tape.under, 9, half + tape.under, { fill: "red", bare: true });
  if (tape.reference !== undefined) {
    pen.line([[L, Y - tape.reference], [R, Y - tape.reference]], { colour: tape.referenceColour, width: 2.5 });
  }
}

/** `fms`: the speed that VNAV asks for, in pixels above the reading line. */
export function drawSpeed(pen: Pen, tape: SpeedTape, fms?: number): void {
  pen.box(L, top, R - L, HIGH, { fill: "tape", bare: true });
  if (!tape.fail) pen.window(L, top, R - L + 2, HIGH, () => inside(pen, tape));
  pen.line([[L, top], [R, top], [R, bottom], [L, bottom]], { width: 2.5 });
  pen.shape(WINDOW, { fill: "black", width: 2.5 });
  pen.line([[R - 7, Y], [R + 16, Y]], { width: 2.5 });
  if (tape.fail) crossed(pen, L, top, R - L, HIGH);
  else {
    pen.inside(WINDOW, () => {
      tape.wheels.forEach((wheel, i) =>
        drawWheel(pen, wheel, 51 + i * 21, Y, 27, tape.colour, i === 0 && !wheel.digit));
      const whole = Math.floor(tape.last);
      for (let i = -1; i <= 2; i++) {
        pen.text((whole + i + 10) % 10, 96.5, Y - (whole + i - tape.last) * 34, { size: 27, colour: tape.colour });
      }
    });
    if (Math.abs(tape.trend) > 3) pen.line([[R + 6, Y], [R + 6, Y - tape.trend]], { colour: "magenta", width: 5 });
    bugs(pen, tape);
    if (fms !== undefined) drawTarget(pen, R + 3, fms, 1);
  }
  if (tape.chosen) {
    pen.text(tape.chosen.text, (L + R) / 2, 80, { colour: tape.chosen.colour, size: 20 });
    if (tape.chosen.up !== undefined) drawBug(pen, R + 3, tape.chosen.up, 1, tape.chosen.colour);
  }
  pen.text(tape.foot.text, (L + R) / 2, 502, { colour: tape.foot.colour, size: 18, narrow: 0.95 });
}
