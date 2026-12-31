/** Draws the left side: eight round gauges, oil, fuel. Places are measured from the picture on PDF page 624 of AOM
 * volume 2 and from photos: estimates. */
import type { Colour } from "../kit/colours.ts";
import { type Pen, polar } from "../kit/pen.ts";
import { type Band, type Engine, type Engines, type Flat, OIL_HEAT, OIL_PRESS } from "./engine.ts";
import type { Gauge } from "./gauges.ts";

const ACROSS = [122, 354], DOWN = [109, 256, 403, 550], RADIUS = 63, MIDDLE = 238;

function gauge(pen: Pen, x: number, y: number, seen: Gauge): void {
  for (const { from, to, colour, thick } of seen.ranges) {
    pen.arc(x, y, RADIUS, from, to, { colour });
    if (thick) pen.arc(x, y, RADIUS - 5, from, to, { colour, width: 5 });   // a second line, close enough to touch
  }
  for (const { at, colour, through } of seen.marks) {
    pen.line([polar(x, y, at, RADIUS - (through ? 8 : 0)), polar(x, y, at, RADIUS + 8)], { colour });
  }
  for (const { at, colour, filled } of seen.syncs ?? []) {
    pen.shape([polar(x, y, at, RADIUS - 3), polar(x, y, at - 6, RADIUS - 15), polar(x, y, at + 6, RADIUS - 15)],
      { colour, width: 2, fill: filled ? colour : undefined });
  }
  if (seen.bug !== undefined) {
    pen.shape([polar(x, y, seen.bug, RADIUS + 3), polar(x, y, seen.bug - 6, RADIUS + 14),
      polar(x, y, seen.bug + 6, RADIUS + 14)], { colour: "green", fill: "green", width: 1 });
  }
  if (seen.pointer !== undefined) {
    pen.line([[x, y], polar(x, y, seen.pointer, RADIUS - 5)], { colour: seen.colour, width: 4 });
  }
  pen.box(x - 80, y - RADIUS - 14, 75, 27, { colour: "cyan", fill: "black", width: 2.5 });
  pen.text(seen.figure, x - 11, y - RADIUS - 0.5, { size: 17, align: "right", colour: seen.colour });
}

/** A word in a frame; `full` turns it over: dark letters on the colour. */
export function framed(pen: Pen, words: string, x: number, y: number, wide: number, colour: Colour,
  full = false): void {
  pen.box(x - wide / 2, y - 13, wide, 26, { colour, width: 2.5, fill: full ? colour : "black" });
  pen.text(words, x, y, { size: 16, colour: full ? "black" : colour });
}

/** The triangle under a flat scale. */
const under = (pen: Pen, x: number, y: number, colour: Colour) =>
  pen.shape([[x, y + 4], [x - 8, y + 17], [x + 8, y + 17]], { colour, fill: colour, width: 1 });

const LONG = 132;
type Ends = { low: number; high: number };
const along = (x: number, value: number, { low, high }: Ends) => x + (value - low) / (high - low) * LONG;

const thick = (pen: Pen, x: number, y: number, ends: Ends, { from, to, colour }: Band) =>
  pen.box(along(x, from, ends), y - 9, along(x, to, ends) - along(x, from, ends), 9, { colour, fill: colour });

function oilHeat(pen: Pen, x: number, y: number, { at, colour, band }: Flat): void {
  const { cold, warm, hot } = OIL_HEAT, place = (value: number) => along(x, value, OIL_HEAT);
  pen.line([[x, y - 11], [x, y], [place(cold), y]], { colour: "amber" });
  pen.line([[place(warm), y], [place(hot), y]], { colour: "amber" });
  pen.line([[place(hot), y], [x + LONG, y], [x + LONG, y - 11]], { colour: "red" });
  pen.box(place(cold), y - 10, place(warm) - place(cold), 10);
  if (band) thick(pen, x, y, OIL_HEAT, band);
  if (at !== undefined) under(pen, x + at * LONG, y, colour);
}
function oilPress(pen: Pen, x: number, y: number, { at, colour, band }: Flat): void {
  const { least, good, much } = OIL_PRESS, place = (value: number) => along(x, value, OIL_PRESS);
  pen.line([[x, y], [place(least), y]], { colour: "red" });
  pen.line([[place(least), y], [x + LONG, y], [x + LONG, y - 11]]);
  pen.box(place(good), y - 10, place(much) - place(good), 10);
  if (band) thick(pen, x, y, OIL_PRESS, band);
  if (at !== undefined) under(pen, x + at * LONG, y, colour);
}

/** The amber ? of the comparison monitor: over the pointer's middle, on the inner side of a flat scale, and at the left
 * of the fuel (page 626). */
function doubts(pen: Pen, x: number, inward: number, box: number, { doubts: found }: Engine): void {
  const ask = (at: number, y: number, size: number) => pen.text("?", at, y, { size, colour: "amber" });
  ["tq", "np", "itt", "nh"].forEach((key, i) => {
    if (found.some(one => one === key)) ask(x, DOWN[i], 34);
  });
  if (found.includes("oilHeat")) ask(MIDDLE - inward * 41, 638, 20);
  if (found.includes("oilPress")) ask(MIDDLE - inward * 41, 676, 20);
  if (found.includes("fuel")) ask(box - 31, 746.5, 17);
}

function engine(pen: Pen, x: number, inward: number, seen: Engine): void {
  seen.gauges.forEach((one, i) => gauge(pen, x, DOWN[i], one));
  const near = MIDDLE - inward * 25;
  if (seen.beta) framed(pen, "B", near, DOWN[1] + 30, 24, "cyan");
  if (seen.igniting) framed(pen, "IGN", MIDDLE - inward * 26, DOWN[2] + 30, 46, "cyan");
  if (seen.low) framed(pen, "NL", near, DOWN[3] + 34, 38, seen.low, true);
  const left = x - 66;
  oilHeat(pen, left, 642, seen.oilHeat);
  oilPress(pen, left, 680, seen.oilPress);
  const box = MIDDLE - inward * 98;
  pen.box(box - 40, 706, 80, 27, { colour: "cyan", width: 2.5 });
  pen.box(box - 40, 733, 80, 27, { colour: "cyan", width: 2.5 });
  pen.text(seen.flow, box + 32, 719.5, { size: 17, align: "right", colour: seen.flowColour });
  pen.text(seen.fuel, box + 32, 746.5, { size: 17, align: "right", colour: seen.fuelColour });
  doubts(pen, x, inward, box, seen);
}

export function drawEngines(pen: Pen, { sides, sync }: Engines, rating?: string): void {
  engine(pen, ACROSS[0], 1, sides[0]);
  engine(pen, ACROSS[1], -1, sides[1]);
  ["TQ", "NP", "ITT", "NH"].forEach((word, i) => pen.text(word, MIDDLE, DOWN[i] + (i ? 0 : 6), { size: 18 }));
  if (rating) framed(pen, rating, MIDDLE, DOWN[0] - 25, 58, "cyan");
  if (sync) framed(pen, "SYNC", MIDDLE, DOWN[1] - 30, 66, "cyan");
  pen.text("OIL\nTEMP", MIDDLE, 629, { size: 13.5 });
  pen.text("OIL\nPRSS", MIDDLE, 670, { size: 13.5 });
  pen.text("FF KG/HR", MIDDLE, 719.5, { size: 16 });
  pen.text("FQ   KG", MIDDLE, 746.5, { size: 16 });
}
