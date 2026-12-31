/** How the standby altimeter and airspeed indicator looks. Lengths were measured in the drawing of the operating manual
 * (AOM volume 2, PDF page 774), whose glass is as wide as this page. */
import { marks } from "../kit/numbers.ts";
import { type Pen, polar } from "../kit/pen.ts";
import { type Drum, TAPE } from "./altimeter.ts";

export interface Face {
  pointer: number; drums: readonly [Drum, Drum, Drum]; below: boolean; low: boolean;
  millibars: string; inches: string; speed: number;
}

/** The altitude's round scale. */
const X = 240, Y = 160, OUTER = 131;
type Box = readonly [left: number, top: number, wide: number, high: number];
/** The counter's windows. */
const TENS: Box = [143, 107, 40, 40], THOUSANDS: Box = [185, 95, 30, 64], HUNDREDS: Box = [217, 107, 70, 40];
/** Pixels between two figures of a drum, and the tape's pixels for a knot. */
const STEP = 34, KNOT = 4.35;

export function drawAltimeter(pen: Pen, face: Face): void {
  scale(pen);
  counter(pen, face);
  pressure(pen, face);
  pen.line([[40, 303], [440, 303]], { width: 4 });
  tape(pen, face.speed);
  pen.at(X, Y, face.pointer, () => {
    pen.shape([[-3.5, 34], [-3.5, -88], [-9, -88], [0, -126], [9, -88], [3.5, -88], [3.5, 34]],
      { fill: "white", colour: "black", width: 1.5 });
    pen.arc(0, 0, 9, 0, 360, { fill: "dark", bare: true });
  });
}

function scale(pen: Pen): void {
  for (const mark of marks(0, 49, 1)) {
    const whole = mark % 5 === 0, long = whole ? 24 : 16, angle = mark * 7.2;
    pen.line([polar(X, Y, angle, OUTER - long), polar(X, Y, angle, OUTER)], { width: whole ? 4 : 2.5 });
    if (whole) pen.text(mark / 5, ...polar(X, Y, angle, OUTER - 40), { size: 19, width: 3 });
  }
  pen.text("ALT", X, Y + 52, { size: 15 });
}

/** The figures of a drum in their window; the next higher one comes from above. */
function figures(pen: Pen, { digit, roll }: Drum, x: number, size: number): void {
  for (const next of [-1, 0, 1, 2]) {
    pen.text((digit + next + 10) % 10, x, 127 + (roll - next) * STEP, { size, width: 3.5 });
  }
}

/** Three windows. Under 10,000 ft the first is hatched, so that nobody misreads the height by that much; under zero it
 * says so, an estimate. The last two figures are painted: the pointer shows them. */
function counter(pen: Pen, { drums, low, below }: Face): void {
  const [tens, thousands, hundreds] = drums;
  pen.window(...TENS, () => {
    pen.box(TENS[0], TENS[1], TENS[2], TENS[3], { fill: "black", bare: true });
    if (below) pen.text("NEG", TENS[0] + 20, 127, { size: 12, colour: "red", width: 2.5 });
    else if (!low) figures(pen, tens, TENS[0] + 20, 24);
    else {
      for (const at of marks(0, 72, 8)) pen.line([[TENS[0] + at - 40, 147], [TENS[0] + at, 107]], { width: 2.5 });
    }
  });
  for (const [place, shown, x] of [[THOUSANDS, thousands, 200], [HUNDREDS, hundreds, 231]] as const) {
    pen.window(...place, () => {
      pen.box(...place, { fill: "black", bare: true });
      figures(pen, shown, x, 24);
      if (place === HUNDREDS) pen.text("00", 264, 127, { size: 24, width: 3.5 });
    });
  }
  for (const place of [TENS, THOUSANDS, HUNDREDS]) pen.box(...place, { width: 2.5 });
}

function pressure(pen: Pen, { millibars, inches }: Face): void {
  for (const [name, figure, x] of [["MB", millibars, 78], ["IN HG", inches, 402]] as const) {
    pen.text(name, x, 226, { size: 15 });
    pen.text(figure, x, 256, { size: 20, width: 3.5 });
  }
}

/** The airspeed tape runs behind a window, the fixed pointer shows the speed. */
function tape(pen: Pen, speed: number): void {
  pen.window(118, 340, 244, 72, () => {
    for (const knots of marks(TAPE[0], TAPE[1], 2)) {
      const x = 240 + (knots - speed) * KNOT, tall = knots % 20 ? knots % 10 ? 8 : 13 : 26;
      if (Math.abs(x - 240) > 160) continue;
      pen.line([[x, 406 - tall], [x, 406]], { width: knots % 20 ? 2.5 : 4 });
      if (knots % 20 === 0) pen.text(knots, x, 359, { size: 20, width: 3.5 });
    }
  });
  pen.shape([[240, 412], [231, 446], [249, 446]], { fill: "white", bare: true });
  pen.text("IAS", 186, 430, { size: 15 });
  pen.text("KNOTS", 304, 430, { size: 15 });
}
