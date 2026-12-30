/** The radio page and the pages of lines of a radio management unit. Places measured in AOM volume 2, PDF pages 790 to
 * 793; colours by eye from photos, so they are estimates. */
import type { Colour } from "../kit/colours.ts";
import { Pen, type Words } from "../kit/pen.ts";
import { drawEngines } from "./rmu_engine.ts";
import type { Field } from "./rmu_memory.ts";
import { drawNavigation } from "./rmu_navigation.ts";
import type { Item, Picture, Radios } from "./rmu_picture.ts";

export function drawRmu(pen: Pen, picture: Picture & { light: number }): void {
  pen.cover(504, 688, "tube");
  if (picture.page === "radios") drawRadios(pen, picture);
  else if (picture.page === "navigation") drawNavigation(pen, picture);
  else if (picture.page === "engine") drawEngines(pen, picture);
  else drawList(pen, picture);
  if (picture.light < 1) pen.cover(504, 688, "black", 1 - picture.light);
}

/** The frame: its left, middle and right line, and the rows of boxes. */
const LEFT = 20, MIDDLE = 252, RIGHT = 484, TOP = 30, SECOND = 284, THIRD = 474, FOOT = 654;
const COM = (LEFT + MIDDLE) / 2, NAV = (MIDDLE + RIGHT) / 2;
/** Where each field stands: its middle, and the half width and height of the cursor. */
const PLACES: Readonly<Record<Exclude<Field, "course">, readonly [number, number, number, number]>> = {
  com: [COM, 176, 104, 33], comName: [COM, 230, 104, 18], nav: [NAV, 176, 104, 33], navName: [NAV, 230, 104, 18],
  code: [COM, 338, 80, 33], mode: [COM, 394, 104, 20], altitude: [COM, 522, 104, 23], view: [COM, 592, 104, 23],
  adf: [NAV, 338, 104, 33], adfMode: [NAV, 394, 70, 20],
};

function drawRadios(pen: Pen, picture: Radios): void {
  const { com, nav, atc, adf, tcas, test, cursor } = picture;
  pen.box(LEFT, TOP, RIGHT - LEFT, FOOT - TOP, { width: 4 });
  pen.line([[MIDDLE, TOP], [MIDDLE, FOOT]], { width: 4 });
  for (const y of [SECOND, THIRD]) pen.line([[LEFT, y], [RIGHT, y]], { width: 4 });
  title(pen, LEFT, TOP, com.title, com.cross);
  title(pen, MIDDLE, TOP, nav.title, nav.cross);
  title(pen, LEFT, SECOND, "ATC/TCAS", atc.cross);
  title(pen, MIDDLE, SECOND, adf.title, adf.cross);
  if (tcas) title(pen, LEFT, THIRD, "TCAS DSPY 1", false);
  pen.box(222, SECOND - 13, 16, 26, { fill: atc.ident ? "yellow" : "tube", width: 3 });

  for (const [x, box, name] of [[COM, com, "com"], [NAV, nav, "nav"]] as const) {
    if (test?.box === name) tested(pen, x, 100, test.done);
    else big(pen, x, 100, box.active, box.cross ? "amber" : "white");
    big(pen, x, 176, box.preset, box.cross ? "amber" : "cyan");
    pen.text(box.name, "squelch" in box && box.squelch ? x + 26 : x, 230, { size: 18, narrow: 0.9 });
    if (box.squelch) pen.text("SQ", x - 98, 230, { size: 18, align: "left", colour: "green" });
  }
  if (test?.box === "code") tested(pen, COM, 338, test.done);
  else big(pen, COM, 338, atc.code, atc.cross ? "amber" : "white");
  pen.text(atc.mode, COM, 394, { size: 24, narrow: 0.88, colour: "green" });
  pen.text(atc.ident ? "ID" : atc.flight, COM, 440, { size: 18, narrow: 0.9, colour: atc.ident ? "yellow" : "white" });
  if (test?.box === "adf") tested(pen, NAV, 338, test.done);
  else big(pen, NAV, 338, adf.active, adf.cross ? "amber" : "white");
  pen.text(adf.mode, NAV, 394, { size: 24, narrow: 0.88, colour: "green" });
  if (tcas) {
    const how: Words = { size: 26, narrow: 0.88, align: "left" };
    pen.text("ALT:", 42, 522, how);
    pen.text(tcas.altitude, 126, 522, { ...how, colour: "green" });
    pen.text(tcas.view, 42, 592, { ...how, colour: "green" });
  }
  if (cursor === "course") return;
  const [x, y, wide, high] = PLACES[cursor];
  pen.box(x - wide, y - high, wide * 2, high * 2, { colour: "yellow", width: 5 });
}

/** A name that breaks the line at the top of its box. */
function title(pen: Pen, x: number, y: number, words: string, cross: boolean): void {
  const how = { size: 20, narrow: 0.88 }, long = Pen.long(words, how.size, how.narrow);
  pen.box(x + 12, y - 12, long + 14, 24, { fill: "tube", bare: true });
  pen.text(words, x + 19, y, { ...how, align: "left", colour: cross ? "magenta" : "white" });
}

function big(pen: Pen, x: number, y: number, words: string, colour: Colour): void {
  const colourNow = words.includes("-") ? "amber" : colour;
  pen.text(words, x, y, { size: 42, narrow: words.length > 6 ? 0.76 : 0.88, width: 5, colour: colourNow });
}

const tested = (pen: Pen, x: number, y: number, done: boolean): void =>
  pen.text(done ? "PASS" : "TEST", x, y, { size: 34, width: 4, colour: done ? "green" : "amber" });

interface List { title: string; items: readonly Item[]; line: string }

function drawList(pen: Pen, { title: name, items, line }: List): void {
  const size = 25, long = Pen.long(name, size, 0.9);
  pen.text(name, 252, 42, { size, narrow: 0.9 });
  pen.line([[252 - long / 2 - 8, 64], [252 + long / 2 + 8, 64]]);
  if (line) {
    pen.line([[20, 172], [484, 172]]);
    pen.box(252 - 84, 158, 168, 28, { fill: "tube", bare: true });
    pen.text(line, 252, 172, { size: 20, narrow: 0.9 });
  }
  for (const { key, words, value, colour = "white", size: high = 22, boxed } of items) {
    const right = key[0] === "R", y = 128 + (Number(key[1]) - 1) * 96, how = { size: 22, narrow: 0.88 };
    const rows = words.split("\n"), first = y - (rows.length - 1) * 16.5;
    if (value === undefined) {
      pen.text(words, right ? 484 : 20, first, { ...how, align: right ? "right" : "left" });
      continue;
    }
    const left = right ? 276 : 20, from = words ? left + Pen.long(words, 22, 0.88) + 12 : left;
    pen.text(words, left, y, { ...how, align: "left" });
    pen.text(value, high > 22 ? left + 38 : from, y, { size: high, narrow: 0.84, align: "left", colour });
    if (boxed) pen.box(left + 30, y - 26, 178, 52, { colour: "yellow", width: 4 });
  }
}
