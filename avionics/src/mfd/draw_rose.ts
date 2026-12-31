/** The full compass rose. AOM volume 2, PDF pages 569 to 574. */
import { type Pen, polar, type Places } from "../kit/pen.ts";
import { aircraft, card, plan } from "./draw_map.ts";
import { ROSE } from "./layout.ts";
import type { NavPicture, RosePicture } from "./nav.ts";

/** From the middle to the first dot, to the ends of the deviation bar and to the ends of the course pointer. */
const DOT = 44, BAR = 88, END = 196;

function pointers(pen: Pen, { pointers }: RosePicture): void {
  const { x, y } = ROSE;
  pointers.forEach((one, i) => {
    if (!one) return;
    const colour = i ? "white" as const : "cyan" as const, low = 486 + i * 26;
    if (i) pen.shape([[42, low - 9], [51, low], [42, low + 9], [33, low]], { colour, width: 2 });
    else pen.arc(42, low, 8, 0, 360, { colour, width: 2 });
    pen.text(one.word, 58, low, { size: 18, align: "left", colour });
    if (one.bearing === undefined) return;
    // a thin line across the card, broken in the middle, its head at the station's end
    pen.at(x, y, one.bearing, () => {
      pen.line([[0, -END + 16], [0, -BAR - 12]], { colour, width: 2 });
      pen.line([[0, BAR + 12], [0, END]], { colour, width: 2 });
      const head = { colour, fill: "black", width: 2 } as const;
      if (i) pen.shape([[0, -END], [8, -END + 13], [0, -END + 26], [-8, -END + 13]], head);
      else pen.arc(0, -END + 12, 9, 0, 360, head);
    });
  });
}

function course(pen: Pen, { course, colour }: RosePicture): void {
  if (!course) return;
  const { angle, lateral, to } = course;
  pen.at(ROSE.x, ROSE.y, angle, () => {
    for (const dot of [-2, -1, 1, 2]) pen.arc(dot * DOT, 0, 6, 0, 360, { width: 2 });
    pen.line([[0, -END + 18], [0, -BAR]], { colour, width: 5 });
    pen.shape([[0, -END], [11, -END + 24], [-11, -END + 24]], { colour, fill: colour, width: 1 });
    pen.line([[0, BAR], [0, END]], { colour, width: 5 });
    if (Number.isFinite(lateral)) {
      pen.line([[lateral * DOT, -BAR + 8], [lateral * DOT, BAR - 8]], { colour, width: 5 });
    }
    if (to) pen.shape([[0, -to * 62], [13, -to * 38], [-13, -to * 38]], { fill: "white", width: 1 });
  });
}

/** The vertical deviation at the right: four circles and a square for the middle. */
function slope(pen: Pen, { slope, colour }: RosePicture): void {
  if (slope === undefined) return;
  const x = 648, { y } = ROSE;
  for (const dot of [-2, -1, 1, 2]) pen.arc(x, y + dot * DOT, 6, 0, 360, { width: 2 });
  pen.box(x - 8, y - 8, 16, 16, { width: 2 });
  const at = y + slope * DOT;
  pen.shape([[x + 11, at], [x + 29, at - 12], [x + 29, at + 12]], { colour, fill: colour, width: 1 });
}

/** The inner edge of the card's names: the legs and waypoints stay inside, so that both can be read. */
const INNER = ROSE.radius - 52;
const INSIDE: Places = Array.from({ length: 72 }, (_, i) => polar(ROSE.x, ROSE.y, i * 5, INNER));

export function drawRose(pen: Pen, { rose, map, up, bug, drift }: NavPicture): void {
  const { x, y, radius } = ROSE;
  if (map.line.length) {
    pen.inside(INSIDE, () => plan(pen, { line: map.line, gaps: map.gaps, points: [] }));
    plan(pen, { line: [], gaps: [], points: map.points.filter(one => Math.hypot(one.x - x, one.y - y) < INNER) });
    // how far the edge of the card is: our own label, as there is no plan on the manual's rose
    pen.text(map.labels + "NM", x + 176, y + 166, { size: 17, align: "left" });
  }
  card(pen, x, y, radius, up ?? 0, 180);
  pen.shape([[x, y - radius - 4], [x - 13, y - radius - 25], [x + 13, y - radius - 25]], { width: 2.5 });
  for (const side of [-1, 1]) pen.line([[x + side * (radius + 5), y], [x + side * (radius + 25), y]]);
  if (rose) {
    pointers(pen, rose);
    course(pen, rose);
    slope(pen, rose);
  }
  if (bug) {
    pen.at(x, y, bug.angle, () => pen.shape([[-15, -radius - 2], [-15, -radius - 12], [-5, -radius - 12],
      [0, -radius - 4], [5, -radius - 12], [15, -radius - 12], [15, -radius - 2]],
    { colour: "cyan", fill: "cyan", width: 1 }));
  }
  if (drift !== undefined) {
    pen.at(x, y, drift, () => pen.text("T", 0, -radius - 10, { size: 16, colour: "magenta", width: 3 }));
  }
  if (up === undefined) pen.text("HDG\nFAIL", x, y - 110, { colour: "red", size: 22 });
  aircraft(pen, x, y, 0);
}
