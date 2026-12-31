/** Draws the compass, its pointers and the words around it. */
import type { Colour } from "../kit/colours.ts";
import { type Pen, polar } from "../kit/pen.ts";
import { testPattern } from "../kit/test_pattern.ts";
import type { Rose } from "./compass.ts";
import { boxed } from "./draw_words.ts";
import { ROSE } from "./layout.ts";
import type { Radar } from "./radar.ts";

const { x: X, y: Y, r: R, dot: DOT } = ROSE;
/** The pointers end here, inside the figures of the scale. */
const TIP = R - 50;

function scale(pen: Pen, rose: Rose): void {
  const first = Math.ceil((rose.nose - rose.reach) / 5) * 5;
  for (let mark = first; mark <= rose.nose + rose.reach; mark += 5) {
    const angle = mark - rose.nose;
    pen.line([polar(X, Y, angle, R), polar(X, Y, angle, R - (mark % 10 ? 13 : 20))], { width: 2.5 });
  }
  if (rose.fail) return;
  for (const { angle, text } of rose.labels) {
    pen.at(...polar(X, Y, angle, R - 34), angle, () => pen.text(text, 0, 0, { size: 17 }));
  }
}

/** The heading bug: two blocks with a gap, on the outside of the scale. Out of view, an arrow shows where it is. */
function bug(pen: Pen, at: NonNullable<Rose["bug"]>, reach: number): void {
  if (at.off) {
    offScale(pen, at.off, reach, R + 11, "cyan");
    return;
  }
  pen.at(X, Y, at.angle, () => {
    for (const way of [-1, 1]) {
      pen.shape([[2 * way, -R - 3], [15 * way, -R - 3], [15 * way, -R - 17], [8 * way, -R - 17]],
        { fill: "cyan", bare: true });
    }
  });
}

function offScale(pen: Pen, way: number, reach: number, far: number, colour: Colour): void {
  pen.at(...polar(X, Y, way * (reach + 2), far), way * reach, () => {
    pen.line([[-9 * way, 0], [9 * way, 0]], { colour, width: 3.5 });
    pen.line([[2 * way, -7], [10 * way, 0], [2 * way, 7]], { colour, width: 3.5 });
  });
}

/** The course pointer and the bar of the deviation. A preview is thin and hollow. */
function course(pen: Pen, at: NonNullable<Rose["preview"]>, reach: number, colour: Colour, thin: boolean): void {
  const width = thin ? 2.5 : 8, fill = thin ? undefined : colour;
  if (at.off && reach < 90) offScale(pen, at.off, reach, R - 30, colour);
  pen.at(X, Y, at.angle, () => {
    pen.line([[0, -TIP], [0, -72]], { colour, width });
    pen.shape([[0, -TIP + 10], [-13, -TIP + 34], [13, -TIP + 34]], { colour, fill: fill ?? "black", width: 2.5 });
    pen.line([[0, 72], [0, TIP]], { colour, width });
    if (at.lateral === undefined) return;
    pen.line([[at.lateral * DOT, -58], [at.lateral * DOT, 58]], { colour, width });
  });
}

/** The dots of the deviation and the white arrow to or from the station. */
function deviation(pen: Pen, at: NonNullable<Rose["course"]>): void {
  pen.at(X, Y, at.angle, () => {
    for (const dot of [-2, -1, 1, 2]) pen.arc(dot * DOT, 0, 5, 0, 360, { width: 2.5 });
    if (at.to) pen.shape([[0, -52 * at.to], [-12, -32 * at.to], [12, -32 * at.to]], { fill: "white", bare: true });
  });
}

/** Bearing pointers: 1 a line with a ring, cyan; 2 a double line with a diamond, white. */
function bearings(pen: Pen, rose: Rose): void {
  rose.bearings.forEach((one, i) => {
    if (one?.angle === undefined) return;
    const ring = i === 0, colour: Colour = ring ? "cyan" : "white", how = { colour, width: 2.5 };
    pen.at(X, Y, one.angle, () => {
      pen.line([[0, -TIP], [0, -TIP + 14]], how);
      if (ring) {
        pen.arc(0, -TIP + 25, 11, 0, 360, how);
        pen.line([[0, -TIP + 36], [0, -56]], how);
        pen.line([[0, 56], [0, TIP]], how);
      } else {
        pen.shape([[0, -TIP + 13], [11, -TIP + 27], [0, -TIP + 41], [-11, -TIP + 27]], how);
        for (const x of [-9, 9]) pen.line([[x, -TIP + 31], [x, -52]], how);
        pen.line([[-9, 52], [-9, TIP - 14], [9, TIP - 14], [9, 52]], how);
        pen.line([[0, TIP - 14], [0, TIP]], how);
      }
    });
  });
}

function aircraft(pen: Pen): void {
  pen.line([[X, Y - 19], [X, Y + 20]], { width: 5 });
  pen.line([[X - 22, Y + 4], [X, Y - 7], [X + 22, Y + 4]], { width: 4 });
  pen.line([[X - 9, Y + 20], [X, Y + 15], [X + 9, Y + 20]], { width: 3.5 });
}

function names(pen: Pen, rose: Rose): void {
  pen.text("HDG", 66, 582, { colour: "cyan", size: 19 });
  pen.text(rose.bugText, 66, 610, { colour: rose.bugText[0] === "-" ? "amber" : "cyan", size: 19 });
  if (rose.bearings[0]) {
    pen.arc(48, 706, 10, 0, 360, { colour: "cyan" });
    pen.text(rose.bearings[0].name, 66, 706, { colour: "cyan", size: 17, align: "left" });
  }
  if (rose.bearings[1]) {
    pen.shape([[48, 728], [59, 741], [48, 754], [37, 741]]);
    pen.text(rose.bearings[1].name, 66, 741, { size: 17, align: "left" });
  }
  pen.text(rose.courseLabel, 66, 824, { colour: rose.courseColour, size: 19 });
  pen.text(rose.courseText, 66, 852, { colour: rose.courseColour, size: 19 });
  pen.text(rose.name.text, 186, 552, { colour: rose.name.colour, size: 20 });
  if (rose.previewName) pen.text(rose.previewName.text, 186, 580, { colour: rose.previewName.colour, size: 18 });
  pen.text(rose.distance, 522, 552, { colour: rose.distanceColour, size: 18 });
  if (rose.held) pen.text("H", 578, 552, { colour: "amber", size: 18 });
  pen.text(rose.ident, 522, 578, { colour: rose.distanceColour, size: 18 });
  if (rose.approach) pen.text("APP", 142, 652, { colour: "magenta", size: 17 });
  pen.text(rose.source, 350, 526, { colour: rose.source === "TEST" ? "red" : "amber", size: 15 });
  if (rose.screens) boxed(pen, rose.screens, 262, 526, "amber", 15);
}

/** The radar's part of the arc: its test picture, the ring at half its range, and its words. */
function radar(pen: Pen, { tested, range, words }: Radar): void {
  if (tested) testPattern(pen, X, Y, R, tested);
  if (range !== undefined) {
    pen.arc(X, Y, R / 2, -75, 75, { width: 2 });
    for (const way of [-1, 1]) pen.text(String(range), X + way * (R / 2 + 34), Y - 22, { size: 15 });
  }
  words.forEach(({ text, colour }, i) => pen.text(text, 560, 612 + 26 * i, { colour, size: 17 }));
}

export function drawCompass(pen: Pen, rose: Rose, tested: boolean, sees: Radar): void {
  radar(pen, sees);
  scale(pen, rose);
  if (rose.course) deviation(pen, rose.course);
  bearings(pen, rose);
  if (rose.preview) course(pen, rose.preview, rose.reach, "grey", true);
  if (rose.course) course(pen, rose.course, rose.reach, rose.course.colour, false);
  aircraft(pen);
  if (rose.bug) bug(pen, rose.bug, rose.reach);
  if (rose.track && !rose.track.off) {
    pen.at(X, Y, rose.track.angle, () => pen.text("T", 0, -R - 12, { colour: "magenta", size: 16 }));
  }
  pen.shape([[X, Y - R + 1], [X - 11, Y - R - 17], [X + 11, Y - R - 17]], { width: 2.5 });
  pen.line([[X, Y - R], [X, Y - R + 24]], { width: 2.5 });
  if (rose.fail) boxed(pen, tested ? "HDG\nTEST" : "HDG\nFAIL", X, Y - 84, tested ? "amber" : "red", 21);
  names(pen, rose);
}
