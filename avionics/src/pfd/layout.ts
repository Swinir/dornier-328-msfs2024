/** Where things stand on the screen, 730 x 895. Measured in the figures of AOM volume 2, PDF pages 516 to 545, and
 * checked against photos of the lit cockpit. */
import { type Places, polar } from "../kit/pen.ts";

/** The attitude ball: a circle with flat sides, cut where the marks of 60 degrees of bank are. */
export const BALL = { x: 350, y: 290, r: 178, degree: 6.8 } as const;
/** Half of the ball's width between its flat sides. */
export const FLAT = BALL.r * Math.sin(Math.PI / 3);
/** The two tapes: their edges, and the height of the line at which they are read. */
export const TAPE = { top: 98, bottom: 482, middle: 290, half: 192 } as const;
export const SPEED = { left: 34, right: 117, knot: 4.85 } as const;
/** The lower half of the altitude tape is 550 ft, PDF page 520. */
export const ALTITUDE = { left: 590, right: 704, foot: TAPE.half / 550 } as const;
/** The compass, and how far one dot of deviation is from the next. */
export const ROSE = { x: 350, y: 738, r: 180, dot: 48 } as const;
export const VERTICAL = { left: 614, right: 706, middle: 714, half: 118 } as const;

function outline(): Places {
  const places: (readonly [number, number])[] = [];
  for (let angle = -60; angle <= 60; angle += 5) places.push(polar(BALL.x, BALL.y, angle, BALL.r));
  for (let angle = 120; angle <= 240; angle += 5) places.push(polar(BALL.x, BALL.y, angle, BALL.r));
  return places;
}
export const OUTLINE = outline();
