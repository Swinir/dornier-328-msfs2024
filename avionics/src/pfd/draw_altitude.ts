/** Draws the altitude tape and the vertical speed scale. */
import type { Colour } from "../kit/colours.ts";
import type { Pen, Places } from "../kit/pen.ts";
import type { AltitudeTape, VerticalScale } from "./altitude.ts";
import { rung } from "./altitude.ts";
import { crossed } from "../kit/cross.ts";
import { drawBug, drawTarget, drawWheel } from "./draw_speed.ts";
import { ALTITUDE, TAPE, VERTICAL } from "./layout.ts";
import type { VnavMarks } from "./vnav.ts";

const { left: L, right: R } = ALTITUDE, { top, bottom, middle: Y } = TAPE;
const HIGH = bottom - top;
const WINDOW: Places = [[L + 9, Y - 18], [662, Y - 18], [662, Y - 34], [R - 2, Y - 34], [R - 2, Y + 34], [662, Y + 34],
  [662, Y + 18], [L + 9, Y + 18]];

/** Below 10,000 ft a hatched field stands for the first figure. */
function hatch(pen: Pen, x: number, y: number, size: number, colour: Colour): void {
  const wide = size * 0.56, high = size;
  pen.box(x - wide / 2, y - high / 2, wide, high, { colour, width: 1.5 });
  for (const at of [-0.3, 0, 0.3]) {
    pen.line([[x - wide / 2, y + high * (at + 0.18)], [x + wide / 2, y + high * (at - 0.18)]], { colour, width: 1.5 });
  }
}

function inside(pen: Pen, tape: AltitudeTape): void {
  if (tape.ground) pen.box(L, bottom - tape.ground, R - L, tape.ground, { fill: "ground", bare: true });
  for (const { up, long, label } of tape.marks) {
    pen.line([[L, Y - up], [L + (long ? 20 : 14), Y - up]], { width: long ? 4 : 2.5 });
    pen.text(label, R - 5, Y - up, { size: 18, align: "right", narrow: 0.95 });
  }
  if (tape.minimum) pen.line([[L, Y - tape.minimum.up], [R, Y - tape.minimum.up]], { colour: tape.minimum.colour });
}

function figures(pen: Pen, tape: AltitudeTape): void {
  tape.wheels.forEach((wheel, i) => {
    const blank = i === 0 && wheel.digit === 0 || i === 1 && !tape.wheels[0].digit && !wheel.digit;
    if (i || tape.sign !== "hatch") drawWheel(pen, wheel, L + 21 + i * 17.5, Y, 22, "white", blank);
  });
  if (tape.sign === "hatch") hatch(pen, L + 20, Y, 21, "white");
  if (tape.sign === "minus") pen.text("-", L + 20, Y, { size: 22 });
  const step = Math.floor(tape.last / 20);
  for (let i = -1; i <= 2; i++) {
    const feet = (step + i) * 20, figure = String(Math.abs(feet) % 100).padStart(2, "0");
    pen.text(figure, 682, Y - (feet - tape.last) * 1.15, { size: 17, narrow: 0.95 });
  }
}

export function drawAltitude(pen: Pen, tape: AltitudeTape, fms?: VnavMarks["altitude"]): void {
  pen.box(L, top, R - L, HIGH, { fill: "tape", bare: true });
  if (!tape.fail) pen.window(L - 2, top, R - L + 2, HIGH, () => inside(pen, tape));
  pen.line([[R, top], [L, top], [L, bottom], [R, bottom]], { width: 2.5 });
  pen.shape(WINDOW, { fill: "black", width: 2.5 });
  pen.line([[L - 18, Y], [L + 9, Y]], { width: 2.5 });
  if (tape.fail) crossed(pen, L, top, R - L, HIGH);
  else {
    pen.inside(WINDOW, () => figures(pen, tape));
    if (Math.abs(tape.trend) > 3) pen.line([[L - 6, Y], [L - 6, Y - tape.trend]], { colour: "magenta", width: 5 });
  }
  if (tape.minimum) {
    const y = Y - tape.minimum.up;
    pen.line([[L - 16, y - 13], [L - 4, y - 13], [L - 4, y - 7], [L - 12, y], [L - 4, y + 7], [L - 4, y + 13],
      [L - 16, y + 13]], { colour: tape.minimum.colour });
  }
  const chosen = tape.chosen;
  if (chosen?.lit) {
    pen.text(chosen.text, R - 6, 78, { colour: chosen.colour, size: 20, align: "right" });
    if (chosen.hatch) hatch(pen, R - 6 - chosen.text.length * 16.2 - 7, 78, 19, chosen.colour);
    if (chosen.boxed) pen.box(L + 4, 64, R - L - 2, 28, { colour: chosen.colour, width: 2 });
  }
  if (chosen?.up !== undefined) drawBug(pen, L - 3, chosen.up, -1, chosen.colour);
  if (fms) {
    // the target of VNAV, at the upper left corner of the scale: PDF page 535
    const wide = fms.text.length * 11 + 8;
    pen.text(fms.text, L - 8, top + 2, { colour: "magenta", size: 17, align: "right" });
    if (fms.boxed) pen.box(L - 4 - wide, top - 11, wide, 26, { colour: "magenta", width: 2 });
    drawTarget(pen, L - 3, fms.up, -1);
  }
  pen.text(tape.baro, 650, 503, { colour: "cyan", size: 19 });
  pen.text(tape.metres, 650, 530, { size: 19 });
}

const { left, right, middle: ZERO, half: REACH } = VERTICAL;
/** The needle turns about a place outside the glass, so only its left end moves much. */
const PIVOT = { x: 766, y: ZERO };

export function drawVertical(pen: Pen, scale: VerticalScale): void {
  pen.line([[right, ZERO - REACH], [left, ZERO - REACH], [left, ZERO + REACH], [right, ZERO + REACH]], { width: 2.5 });
  if (!scale.fail) {
    for (const { low, high, colour } of scale.bands) {
      pen.box(left + 1, ZERO - high, 11, high - low, { fill: colour, bare: true });
    }
    for (const way of [-1, 1]) {                            // the outer marks lean towards the needle's pivot
      for (const feet of [500, 1000, 2000, 3000]) {
        const y = ZERO - way * rung(feet), lean = way * rung(feet) * 0.1;
        pen.line([[left, y], [left + (feet === 500 ? 8 : 13), y + lean * (feet === 500 ? 0.6 : 1)]], { width: 2.5 });
        if (feet !== 500) pen.text(feet / 1000, left + 23, y + lean * 1.6, { size: 15 });
      }
    }
    pen.line([[left, ZERO], [left + 14, ZERO]], { width: 2.5 });
    pen.window(left - 6, ZERO - REACH, right - left + 6, 2 * REACH, () =>
      pen.line([[left - 4, ZERO - scale.up], [PIVOT.x, PIVOT.y]], { width: 4 }));
    if (scale.target && !scale.target.beyond) {
      const y = ZERO - scale.target.up;
      pen.line([[left - 20, y + scale.target.up * -0.1], [left + 10, y]], { colour: scale.target.colour, width: 4.5 });
    }
  }
  pen.box(643, ZERO - 14, right - 643, 28, { fill: "black", width: 2.5 });
  if (scale.fail) crossed(pen, left, ZERO - REACH, right - left, 2 * REACH);
  else pen.text(scale.text, right - 5, ZERO, { size: 17, align: "right", narrow: 0.92 });
  const { text, colour } = scale.traffic;
  if (text) pen.text(text === "TA ONLY" ? text : "TCAS " + text, 658, ZERO + REACH + 20, { size: 14, colour });
  if (!scale.target) return;
  pen.text(scale.target.text, 658, ZERO - REACH - 17, { colour: scale.target.colour, size: 17 });
}
