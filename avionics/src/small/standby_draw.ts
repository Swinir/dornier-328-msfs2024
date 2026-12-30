/** How the standby horizon looks. Lengths were measured in photos of it, as shares of the glass's radius. */
import { marks } from "../kit/numbers.ts";
import { type Pen, polar } from "../kit/pen.ts";

const MIDDLE = 240, BALL = 160, DEGREE = 5.4;
/** The marks of the fixed bank scale: angle, length, width. */
const SCALE: readonly (readonly [number, number, number])[] = [
  [10, 13, 6], [20, 13, 6], [30, 25, 10], [60, 22, 10], [90, 22, 10],
];

export function drawStandby(pen: Pen, { up, turn, flag }: { up: number; turn: number; flag: boolean }): void {
  const round = Array.from({ length: 72 }, (_, i) => polar(MIDDLE, MIDDLE, i * 5, BALL));
  pen.inside(round, () => {
    pen.cover(480, 480, "sky");
    pen.cover(480, 480, "cyan", 0.42);
    pen.at(MIDDLE, MIDDLE, turn, () => {
      ball(pen, up);
      pointer(pen);
    });
  });
  pen.arc(MIDDLE, MIDDLE, BALL + 1, 0, 360, { colour: "dark", width: 3 });
  for (const [angle, long, width] of SCALE) {
    for (const at of [-angle, angle]) {
      pen.line([polar(MIDDLE, MIDDLE, at, BALL + 9), polar(MIDDLE, MIDDLE, at, BALL + 9 + long)], { width });
    }
  }
  pen.shape([[MIDDLE, 80], [MIDDLE - 15, 44], [MIDDLE + 15, 44]], { fill: "white", bare: true });
  if (flag) warning(pen);
}

/** The painted ball: the ground, the horizon and the pitch marks, black on the sky and white on the ground. */
function ball(pen: Pen, up: number): void {
  const down = (pitch: number) => (up - pitch) * DEGREE;
  pen.box(-BALL * 2, down(0), BALL * 4, 1000, { fill: "ground", bare: true });
  pen.line([[-BALL * 2, down(0)], [BALL * 2, down(0)]], { width: 7 });
  for (const pitch of marks(-85, 85, 5)) {
    const y = down(pitch), colour = pitch > 0 ? "black" : "white";
    if (!pitch || Math.abs(y) > BALL + 12) continue;
    const half = pitch % 10 ? 18 : 48;
    pen.line([[-half, y], [half, y]], { colour, width: 3.5 });
    if (pitch % 10) continue;
    for (const x of [-72, 72]) pen.text(Math.abs(pitch), x, y, { size: 18, colour, width: 3.5 });
  }
}

/** The pointer at the ball's top that shows the bank on the fixed scale. */
function pointer(pen: Pen): void {
  pen.shape([[0, -BALL], [-22, -BALL + 40], [22, -BALL + 40]], { fill: "black", bare: true });
  pen.shape([[0, -BALL + 5], [-14, -BALL + 34], [14, -BALL + 34]], { fill: "white", bare: true });
}

/** The red flag that swings in at the right. */
function warning(pen: Pen): void {
  pen.at(402, 192, 10, () => {
    pen.shape([[-5, -52], [7, -52], [16, 12], [16, 40], [8, 50], [-8, 50], [-16, 40], [-16, 12]],
      { fill: "red", bare: true });
    pen.at(0, 6, 90, () => pen.text("OFF", 0, 0, { size: 15, colour: "black", width: 3 }));
  });
}
