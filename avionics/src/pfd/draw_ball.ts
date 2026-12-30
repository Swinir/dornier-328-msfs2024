/** Draws the attitude ball, its roll scale, the aircraft symbol and the command bars. */
import { clamp } from "../kit/numbers.ts";
import { type Pen, type Places, polar } from "../kit/pen.ts";
import type { Ball } from "./attitude.ts";
import { BALL, FLAT, OUTLINE } from "./layout.ts";

const { x: X, y: Y, r: R, degree: DEGREE } = BALL;
/** Pitch marks: every 2.5 degrees to 10, every 5 to 30, PDF page 518; every 10 beyond, estimate. */
const PITCH = [2.5, 5, 7.5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90];
/** Red arrows that show the way back: pitch at which they stand, PDF page 518. */
const CHEVRONS = [45, 65, -35, -50, -65];

/** Draws the pitch marks around the horizon. Marks that would run through the radio altitude are left out. */
function ladder(pen: Pen, { pitch, bank, radio }: Ball): void {
  const turn = bank * Math.PI / 180, down = 122 * Math.cos(turn) - pitch * DEGREE, aside = -122 * Math.sin(turn);
  const free = (x: number, y: number, half: number) =>
    !radio || Math.abs(y - down) > 21 || Math.abs(x - aside) > half + 34;
  for (const mark of PITCH) {
    for (const degrees of [mark, -mark]) {
      const y = -degrees * DEGREE;
      if (Math.abs(degrees - pitch) > 27) continue;
      const half = mark % 10 === 0 ? 38 : mark % 5 === 0 ? 20 : 10;
      if (free(0, y, half)) pen.line([[-half, y], [half, y]], { width: 2.5 });
      if (mark % 10) continue;
      for (const x of [-58, 58]) if (free(x, y, 10)) pen.text(mark, x, y, { size: 17, narrow: 0.9 });
    }
  }
  for (const degrees of CHEVRONS) {
    if (Math.abs(degrees - pitch) > 32) continue;
    const y = -degrees * DEGREE, way = degrees > 0 ? 1 : -1;                // the point shows where the nose must go
    pen.line([[-34, y - 14 * way], [0, y + 20 * way], [34, y - 14 * way]], { colour: "red", width: 7 });
  }
}

/** The marks around the ball: 10, 20, a double 30, a triangle at 45, 60. PDF page 515. */
function rollScale(pen: Pen, lowBank: boolean): void {
  for (const mark of [10, 20, 30, 60]) {
    for (const angle of mark === 30 ? [29.2, 30.8, -29.2, -30.8] : [mark, -mark]) {
      pen.line([polar(X, Y, angle, R), polar(X, Y, angle, R + (mark === 30 ? 15 : 9))], { width: 2.5 });
    }
  }
  for (const angle of [45, -45]) {
    pen.at(...polar(X, Y, angle, R + 2), angle, () => pen.shape([[0, 0], [-8, -14], [8, -14]], { width: 2.5 }));
  }
  if (lowBank) pen.arc(X, Y, R + 14, -17, 17, { colour: "green", width: 4 });
  pen.shape([[X, Y - R - 1], [X - 11, Y - R - 18], [X + 11, Y - R - 18]], { width: 2.5, fill: "black" });
}

/** The pointer to the sky, and in it the block that slides with the slip. */
function rollPointer(pen: Pen, bank: number, slip: number): void {
  pen.at(X, Y, -bank, () => {
    pen.shape([[0, -R + 4], [-19, -R + 34], [19, -R + 34]], { fill: "white", width: 1.5 });
    pen.box(-5 + slip * 34, -R + 18, 10, 14, { fill: "black", width: 2 });
  });
}

/** The two command bars of the cross pointer, as in the photos. */
function crossBars(pen: Pen, { up, right, roll }: NonNullable<Ball["bars"]>): void {
  const x = X + clamp(right * 3, -95, 95), y = Y - up * DEGREE;
  if (roll) pen.line([[x, Y - 104], [x, Y + 104]], { colour: "magenta", width: 4 });
  pen.line([[X - 104, y], [X + 104, y]], { colour: "magenta", width: 4 });
}

/** The single cue: two wings over the aircraft symbol that move and bank as one. */
function singleCue(pen: Pen, up: number, right: number): void {
  pen.at(X, Y - up * DEGREE, clamp(right, -30, 30), () => {
    for (const way of [-1, 1]) {
      pen.shape([[8 * way, -1], [122 * way, 20], [122 * way, 34], [44 * way, 15]],
        { fill: "magenta", colour: "black", width: 1 });
    }
  });
}

const WING = (way: number): Places =>
  [[X + 34 * way, Y - 4], [X + 104 * way, Y - 4], [X + 104 * way, Y + 4], [X + 42 * way, Y + 4], [X + 42 * way, Y + 26],
    [X + 34 * way, Y + 26]];
const LEFT = WING(-1), RIGHT = WING(1);

function aircraft(pen: Pen, single: boolean): void {
  if (!single) {
    for (const wing of [LEFT, RIGHT]) pen.shape(wing, { fill: "black", colour: "yellow", width: 2.5 });
    pen.box(X - 4, Y - 4, 8, 8, { fill: "black", colour: "yellow", width: 2 });
    return;
  }
  pen.shape([[X, Y], [X - 78, Y + 20], [X - 26, Y + 17], [X, Y + 10], [X + 26, Y + 17], [X + 78, Y + 20]],
    { fill: "black", colour: "yellow", width: 2.5 });
  for (const way of [-1, 1]) pen.box(X + way * (FLAT - 9) - 9, Y - 5, 18, 10, { fill: "black", width: 2 });
}

export function drawBall(pen: Pen, ball: Ball, lowBank: boolean): void {
  pen.inside(OUTLINE, () => {
    if (ball.fail) pen.box(X - R, Y - R, 2 * R, 2 * R, { fill: "cyan", bare: true });
    else {
      pen.at(X, Y, -ball.bank, () => {
        const horizon = ball.pitch * DEGREE;
        pen.box(-300, -900 + horizon, 600, 900, { fill: "sky", bare: true });
        pen.box(-300, horizon, 600, 900, { fill: "ground", bare: true });
        pen.line([[-300, horizon], [300, horizon]], { width: 2.5 });
        pen.at(0, horizon, 0, () => ladder(pen, ball));
      });
      rollPointer(pen, ball.bank, ball.slip);
    }
  });
  pen.shape(OUTLINE, { width: 3 });
  rollScale(pen, lowBank && !ball.declutter);
  if (ball.bars && ball.single) singleCue(pen, ball.bars.up, ball.bars.right);
  aircraft(pen, ball.single);
  if (ball.bars && !ball.single) crossBars(pen, ball.bars);
}
