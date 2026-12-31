/** What the navigation formats have in common: the words round the map and the lower box. AOM volume 2, PDF pages 555
 * to 574. Places by the photos of the lit screens. */
import { Pen, type Places } from "../kit/pen.ts";
import { boxed } from "../pfd/draw_words.ts";
import { drawArc, drawPlan, star } from "./draw_map.ts";
import { drawRose } from "./draw_rose.ts";
import { ARC, FOOT, LEFT, LINE, PROFILE, RIGHT, WALLS } from "./layout.ts";
import type { NavPicture, Said } from "./nav.ts";

const left = { align: "left" } as const, right = { align: "right" } as const;
const say = (pen: Pen, { text, colour }: Said, x: number, y: number, how: object = {}) =>
  pen.text(text, x, y, { size: 21, colour, ...how });

function top(pen: Pen, shown: NavPicture): void {
  const { format, heading, selected, flight, source, preview, shared, screens } = shown;
  if (format === "plan") {
    pen.text("TRU", LEFT, 48, { ...left, size: 21 });
    pen.line([[LEFT + 20, 122], [LEFT + 20, 78]]);
    pen.shape([[LEFT + 20, 68], [LEFT + 13, 82], [LEFT + 27, 82]], { fill: "white", width: 1 });
    pen.box(LEFT + 10, 91, 20, 20, { fill: "black", bare: true });
    pen.text("N", LEFT + 20, 101, { size: 16 });
  } else {
    pen.text("HDG", LEFT, 48, { ...left, size: 21, colour: "cyan" });
    say(pen, selected, LEFT, 76, left);
    if (flight) {
      const long = Pen.long(flight, 18);
      pen.text("FLT ID", 104, 46, { ...left, size: 17 });
      pen.box(100, 62, long + 14, 28, { width: 2 });
      pen.text(flight, 107, 76, { ...left, size: 18 });
    }
  }
  if (format === "arc") {
    pen.line([[ARC.x, 66], [ARC.x, ARC.y - ARC.full]]);
    pen.box(ARC.x - 38, 32, 76, 34, { width: 2.5 });
    say(pen, heading, ARC.x, 49, { size: 24 });
    if (shared) pen.text(shared, ARC.x + 50, 49, { ...left, colour: "amber", size: 18 });
    if (screens) boxed(pen, screens, ARC.x + 132, 49, "amber");
  }
  say(pen, source, RIGHT, 48, { ...right, size: 22 });
  pen.text(preview, RIGHT, 76, { ...right, size: 20 });
}

/** The figures at both sides of the map. */
function sides(pen: Pen, shown: NavPicture): void {
  const { course, aside, held, goal: [distance, ident, label, time], wind, traffic, format, map } = shown;
  const { colour } = distance;
  if (wind) {
    const y = format === "arc" ? 388 : format === "plan" ? 176 : 132;
    pen.at(LEFT + 20, y, wind.angle, () => {
      pen.line([[0, 17], [0, -10]], { colour: "magenta" });
      pen.shape([[0, -18], [6, -6], [-6, -6]], { colour: "magenta", fill: "magenta", width: 1 });
    });
    pen.text(wind.text, LEFT + 42, y, { ...left, colour: "magenta", size: 19 });
  }
  if (traffic) pen.text(`TCAS\n${traffic.text}`, RIGHT, 420, { ...right, size: 17, colour: traffic.colour });
  say(pen, distance, RIGHT, 518, right);
  if (held) pen.text("H", RIGHT - Pen.long(distance.text, 21) - 8, 518, { ...right, size: 21, colour: "amber" });
  say(pen, ident, RIGHT, 545, right);
  say(pen, { text: label, colour: colour === "amber" ? time.colour : colour }, 592, 573, left);
  say(pen, time, RIGHT, 573, right);
  pen.text(course.label, LEFT, 545, { ...left, size: 21, colour: course.value.colour });
  say(pen, course.value, LEFT, 573, left);
  pen.text(aside, 176, 573, { ...left, size: 19, colour: "magenta" });
  pen.text(map.cursorText, 566, 573, { ...right, size: 19, colour: "cyan" });
}

/** The aircraft from its side, its nose to the right, its middle at the origin. */
const FLYING: Places = [[-34, -16], [-26, -16], [-14, -3], [18, -3], [34, 5], [18, 8], [-24, 8]];

function box(pen: Pen, { format, radar, air, profile }: NavPicture): void {
  const [west, east] = WALLS, cyan = { colour: "cyan" } as const;
  pen.line(format === "rose" ? [[LEFT, LINE], [west, LINE], [west, FOOT]] : [[LEFT, LINE], [RIGHT, LINE]], cyan);
  if (format === "rose") pen.line([[RIGHT, LINE], [east, LINE], [east, FOOT]], cyan);
  else for (const wall of WALLS) pen.line([[wall, LINE], [wall, FOOT]], cyan);
  radar.forEach((one, i) => say(pen, one, LEFT, 616 + i * 38, { ...left, size: 19 }));
  air.forEach(([label, value], i) => {
    const y = 620 + i * 64;
    pen.text(label, east + 12, y, { ...left, size: 19, colour: value.colour });
    say(pen, value, RIGHT, y, { ...right, size: 20 });
  });
  if (!profile) return;
  const { x, y } = PROFILE, { selected, climb, points } = profile;
  pen.window(west + 2, LINE + 2, east - west - 4, FOOT - LINE - 4, () => {
    if (selected !== undefined) pen.line([[x + 44, selected], [east, selected]], { ...cyan, width: 2, dash: [8, 8] });
    if (climb) pen.line([[x + 38, y + (climb[1] - y) * 38 / (climb[0] - x)], climb], { width: 2 });
    for (const point of [...points].reverse()) {           // the next one on top of the others
      star(pen, point.x, point.y, point.colour);
      const over = point.y > LINE + 50 ? -1 : 1, half = Pen.long(point.ident, 16) / 2 + 4;
      const low = point.y + (point.y > FOOT - 40 ? -48 : over > 0 ? 48 : 26), wide = Pen.long(point.feet, 16) / 2;
      pen.box(point.x - half, point.y + over * 24 - 11, half * 2, 22, { fill: "black", bare: true });
      pen.text(point.ident, point.x, point.y + over * 24, { size: 16, colour: point.colour });
      pen.text(point.feet, point.x, low, { size: 16, colour: point.colour });
      // PDF page 558: a bar over the height is its most, one under it its least
      for (const [side, not] of [[-11, "above"], [11, "below"]] as const) {
        const bar: Places = [[point.x - wide, low + side], [point.x + wide, low + side]];
        if (point.limit !== not) pen.line(bar, { width: 2, colour: point.colour });
      }
    }
    pen.at(x, y, 0, () => pen.shape(FLYING, { width: 2.5, fill: "black" }));
  });
}

export function drawNavigation(pen: Pen, shown: NavPicture): void {
  if (shown.format === "arc") drawArc(pen, shown);
  else if (shown.format === "plan") drawPlan(pen, shown);
  else drawRose(pen, shown);
  top(pen, shown);
  sides(pen, shown);
  box(pen, shown);
  if (shown.note) {
    pen.box(WALLS[0] + 4, LINE + 4, WALLS[1] - WALLS[0] - 8, FOOT - LINE - 8, { fill: "black", width: 2 });
    pen.text(shown.note, (WALLS[0] + WALLS[1]) / 2, PROFILE.y - 15, { size: 20 });
  }
}
