/** The arc and the north-up plan. AOM volume 2, PDF pages 555 to 567. */
import type { Colour } from "../kit/colours.ts";
import { circle, marks } from "../kit/numbers.ts";
import { type Pen, polar, type Places } from "../kit/pen.ts";
import { testPattern } from "../kit/test_pattern.ts";
import { ARC, PLAN } from "./layout.ts";
import type { MapPicture } from "./map.ts";
import type { NavPicture } from "./nav.ts";
import { drawOthers } from "./others.ts";

const NAMES: Readonly<Record<number, string>> = { 0: "N", 90: "E", 180: "S", 270: "W" };
/** The words of the card, each 30 degrees: N 3 6 E. */
export const named = (angle: number): string => NAMES[circle(angle)] ?? String(circle(angle) / 10);

/** The marks and names of a compass card between two angles from the top. */
export function card(pen: Pen, x: number, y: number, radius: number, up: number, open: number): void {
  for (const mark of marks(up - open, up + open, 5)) {
    const angle = mark - up, long = mark % 10 ? 12 : 22;
    if (open === 180 && angle === -180) continue;
    pen.line([polar(x, y, angle, radius), polar(x, y, angle, radius - long)]);
    if (mark % 30) continue;
    pen.at(...polar(x, y, angle, radius - 40), angle, () => pen.text(named(mark), 0, 0, { size: 20 }));
  }
}

/** The aircraft from above, its middle at the origin. */
const AIRCRAFT: Places = [[0, -24], [4, -17], [4, -7], [25, 6], [25, 11], [4, 5], [3, 16], [11, 22], [11, 26], [0, 23],
  [-11, 26], [-11, 22], [-3, 16], [-4, 5], [-25, 11], [-25, 6], [-4, -7], [-4, -17]];
export function aircraft(pen: Pen, x: number, y: number, turn: number): void {
  pen.at(x, y, turn, () => pen.shape(AIRCRAFT, { width: 2.5 }));
}

/** A star with four points: a waypoint. */
export function star(pen: Pen, x: number, y: number, colour: Colour, size = 11): void {
  const near = size * 0.28;
  pen.shape([[x, y - size], [x + near, y - near], [x + size, y], [x + near, y + near], [x, y + size],
    [x - near, y + near], [x - size, y], [x - near, y - near]], { colour, fill: "black", width: 2 });
}

/** The legs in magenta, as all that comes from the flight management, PDF pages 556 and 569; the waypoints white but
 * for the active one, page 558. */
export function plan(pen: Pen, { line, gaps, points, holds = [], ends = [] }: Pick<MapPicture, "line" | "gaps" | "points">
  & Partial<Pick<MapPicture, "holds" | "ends">>): void {
  const cuts = [0, ...gaps, line.length];
  cuts.slice(1).forEach((end, i) => {
    if (end - cuts[i] > 1) pen.line(line.slice(cuts[i], end), { width: 2, colour: "magenta" });
  });
  for (const way of holds) pen.line(way, { width: 2, colour: "magenta" });
  // named in the list of the plan's symbols, PDF page 566; how they look is an estimate
  for (const { x, y, name } of ends) {
    pen.arc(x, y, 6, 0, 360, { colour: "magenta", fill: "black", width: 2 });
    pen.text(name, x - 14, y - 3, { size: 17, align: "right", colour: "magenta", narrow: 0.95 });
  }
  for (const { x, y, ident, colour } of points) {
    star(pen, x, y, colour);
    pen.text(ident, x + 16, y - 3, { size: 17, align: "left", colour, narrow: 0.95 });
  }
}
function cursor(pen: Pen, { cursor, aircraft }: MapPicture): void {
  if (!cursor) return;
  const [x, y] = cursor;
  pen.line([[aircraft.x, aircraft.y], cursor], { colour: "cyan", width: 2, dash: [8, 8] });
  pen.box(x - 8, y - 8, 16, 16, { colour: "cyan", fill: "black", width: 2 });
}

/** The free part of the glass, so that the plan does not run through the figures at its sides. */
const BELOW: Places = [[640, 496], [576, 496], [576, 556], [120, 556], [120, 510], [90, 510]];
const RIM: Places = [-60, -50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50, 60].map(angle =>
  polar(ARC.x, ARC.y, angle, ARC.full - 1));
const HOLE: Places = [...RIM, ...BELOW];
const FIELD: Places = [[96, 92], [640, 92], ...BELOW.slice(0, -2), [120, 510], [96, 510]];

export function drawArc(pen: Pen, { map, up, bug, drift, tested }: NavPicture): void {
  const { x, y, half, full, open } = ARC;
  if (tested) testPattern(pen, x, y, full, tested);
  pen.arc(x, y, full, -open, open);
  card(pen, x, y, full, up ?? 0, open);
  pen.arc(x, y, half, -84, 84, { width: 2 });
  for (const side of [-1, 1]) pen.text(map.labels, x + side * half, y + 6, { size: 18 });
  if (map.traffic) {
    for (let angle = 0; angle < 360; angle += 30) {
      pen.arc(...polar(x, y, angle, map.traffic), 2, 0, 360, { fill: "white", width: 1 });
    }
  }
  pen.inside(HOLE, () => {
    plan(pen, map);
    if (map.level) pen.arc(x, y, map.level, -14, 14, { colour: "green", dash: [9, 7] });
    cursor(pen, map);
    drawOthers(pen, map.others);
  });
  if (bug) {
    pen.at(x, y, bug.angle, () => {
      if (bug.off) {
        // beyond the card: an arrow at its end shows the shorter way
        const way = bug.off * 26;
        pen.shape([[way, -full - 12], [0, -full - 3], [0, -full - 21]], { colour: "cyan", fill: "cyan" });
      } else {
        pen.shape([[-17, -full], [-17, -full - 11], [-6, -full - 11], [0, -full - 2], [6, -full - 11], [17, -full - 11],
          [17, -full]], { colour: "cyan", fill: "cyan", width: 1 });
      }
    });
  }
  if (drift !== undefined && Math.abs(drift) < open) {
    pen.at(x, y, drift, () => pen.text("T", 0, -full - 10, { size: 16, colour: "magenta", width: 3 }));
  }
  if (up === undefined) pen.text("HDG\nFAIL", x, 190, { colour: "red", size: 22 });
  aircraft(pen, x, y, 0);
}

export function drawPlan(pen: Pen, { map, up }: NavPicture): void {
  const { x, y, radius } = PLAN;
  pen.arc(x, y, radius, -84, 84, { width: 2 });
  pen.arc(x, y, radius, 96, 264, { width: 2 });
  for (const side of [-1, 1]) pen.text(map.labels, x + side * radius, y, { size: 18 });
  pen.inside(FIELD, () => {
    plan(pen, map);
    if (up !== undefined) aircraft(pen, map.aircraft.x, map.aircraft.y, map.aircraft.turn);
    cursor(pen, map);
  });
  if (up === undefined) pen.text("HDG FAIL", x, y - radius + 24, { colour: "red", size: 22 });
}
