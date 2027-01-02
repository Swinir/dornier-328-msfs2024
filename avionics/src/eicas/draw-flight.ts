/** Draws the lower right: cabin box, trims, flaps, and the lines that part the screen. Places as in draw-engines.ts. */
import { type Pen, polar, type Places } from "../kit/pen.ts";
import { DETENTS, type Flight, PITCH } from "./flight.ts";

const LEFT = 440, RIGHT = 722, FOOT = 770;

function cabin(pen: Pen, { altitude, climbs, rate, heat, colour, heights, rates }: Flight["cabin"]): void {
  const box = { colour: "cyan", width: 2.5 } as const, right = { size: 17, align: "right", colour } as const;
  pen.text("CABIN", 452, 441, { size: 17, align: "left" });
  pen.box(462, 456, 44, 26, box);
  pen.text(heat, 499, 469, right);
  pen.text("\u00b0C", 511, 469, { size: 17, align: "left" });
  pen.box(570, 428, 92, 27, box);
  pen.box(570, 455, 92, 27, box);
  pen.text(altitude, 654, 441.5, { ...right, colour: heights });
  if (colour === "white") pen.text(climbs ? "\u2191" : "\u2193", 576, 468.5, { size: 17, align: "left", colour: rates });
  pen.text(rate, 654, 468.5, { ...right, colour: rates });
  pen.text("FT", 670, 441.5, { size: 17, align: "left" });
  pen.text("FPM", 670, 468.5, { size: 17, align: "left" });
}

const ARC = { x: 530, y: 616, far: 86, near: 76, half: 60 }, FLAT = { half: 82, y: 634, high: 10 };
const UP = { x: 652, wide: 11, top: 512, foot: 660 };

function trims(pen: Pen, { aileron, rudder, elevator, band, colour, doubt, right, arrow }: Flight["trims"]): void {
  const thin = { width: 2.5 }, { x, y, far, near, half } = ARC;
  const spoke = (at: number, more: number) =>
    pen.line([polar(x, y, at, near - more), polar(x, y, at, far + more)], thin);
  pen.arc(x, y, far, -half, half, thin);
  pen.arc(x, y, near, -half, half, thin);
  for (let part = -4; part <= 4; part++) {
    const long = part % 4 === 0;
    spoke(part * half / 4, long ? 4 : 0);
    const across = x + part * FLAT.half / 4, more = long ? 5 : 0;
    pen.line([[across, FLAT.y - FLAT.high - more], [across, FLAT.y + more]], thin);
  }
  if (aileron !== undefined) {
    const at = aileron * half;
    pen.shape([polar(x, y, at, near - 3), polar(x, y, at - 9, near - 22), polar(x, y, at + 9, near - 22)],
      { fill: "white", width: 1 });
  }
  if (arrow !== undefined) {
    const at = (degrees: number, far: number) => polar(x, y, arrow * degrees, far);
    pen.line([at(8, near - 30), at(21, near - 31), at(34, near - 30)], { colour: "green", width: 3 });
    pen.shape([at(44, near - 31), at(32, near - 22), at(32, near - 38)], { fill: "green", colour: "green", width: 1 });
  }
  for (const row of [FLAT.y, FLAT.y - FLAT.high]) pen.line([[x - FLAT.half, row], [x + FLAT.half, row]], thin);
  if (rudder !== undefined) {
    const under = x + rudder * FLAT.half;
    pen.shape([[under, FLAT.y + 3], [under - 10, FLAT.y + 20], [under + 10, FLAT.y + 20]], { fill: "white", width: 1 });
  }

  const height = (value: number) => UP.foot - (value - PITCH.low) / (PITCH.high - PITCH.low) * (UP.foot - UP.top);
  if (band) {
    pen.box(UP.x, height(PITCH.to), UP.wide, height(PITCH.from) - height(PITCH.to), { fill: "green", bare: true });
  }
  pen.box(UP.x, UP.top, UP.wide, UP.foot - UP.top, thin);
  for (const mark of [-3.75, 0, 3.75, 7.5, 11.25]) {
    const more = mark ? 0 : 6;
    pen.line([[UP.x - more, height(mark)], [UP.x + UP.wide + more, height(mark)]], thin);
  }
  for (const end of [UP.top, UP.foot]) pen.line([[UP.x - 5, end], [UP.x + UP.wide + 5, end]], thin);
  if (elevator !== undefined) {
    const here = height(elevator);
    pen.shape([[UP.x - 3, here], [UP.x - 20, here - 9], [UP.x - 20, here + 9]], { fill: colour, colour, width: 1 });
    if (doubt) pen.text("?", UP.x - 32, here, { size: 20, colour: "amber" });
  }
  if (right !== undefined) {
    const [at, here] = [UP.x + UP.wide, height(right)];
    pen.shape([[at + 3, here], [at + 20, here - 9], [at + 20, here + 9]], { fill: colour, colour, width: 1 });
  }
  pen.text("NU", 697, UP.top + 8, { size: 17 });
  pen.text("ND", 697, UP.foot - 8, { size: 17 });
}

const ZERO = 698, DEEP = 1.75, CENTRE = 581;

function flaps(pen: Pen, { angles, colours, asked }: Flight["flaps"]): void {
  [0, 1].forEach(i => {
    const angle = angles[i];
    const way = i ? 1 : -1, inner = CENTRE + way * 17, outer = CENTRE + way * 47, deep = ZERO + (angle ?? 0) * DEEP;
    const place: Places = [[inner, ZERO], [outer, ZERO], [outer, deep], [inner, deep]];
    if (angle !== undefined && angle > 0.3) pen.shape(place, { colour: colours[i], fill: colours[i], width: 1 });
    const box = CENTRE + way * 100;
    pen.box(box - 23, 737, 46, 26, { colour: "cyan", width: 2.5 });
    const colour = colours[i] === "amber" ? "amber" : "white";
    pen.text(angle === undefined ? "--" : Math.round(angle), box + 16, 750, { size: 17, align: "right", colour });
    pen.text("\u00b0", box + 28, 750, { size: 17, align: "left" });
  });
  for (const mark of DETENTS.slice(1)) {
    pen.line([[CENTRE - 9, ZERO + mark * DEEP], [CENTRE + 9, ZERO + mark * DEEP]]);
  }
  pen.line([[454, ZERO], [708, ZERO]], { width: 5 });
  if (asked !== undefined) {
    pen.line([[CENTRE - 52, ZERO + asked * DEEP], [CENTRE + 52, ZERO + asked * DEEP]], { colour: "amber", width: 4 });
  }
}

export function drawFlight(pen: Pen, seen: Flight): void {
  const line = { colour: "cyan", width: 3 } as const;
  pen.line([[LEFT, 26], [LEFT, FOOT]], line);
  pen.line([[36, FOOT], [RIGHT, FOOT]], line);
  pen.line([[LEFT, 420], [RIGHT, 420]], line);
  pen.line([[LEFT, 490], [RIGHT, 490]], line);
  cabin(pen, seen.cabin);
  trims(pen, seen.trims);
  flaps(pen, seen.flaps);
}
