/** The menu above the keys. AOM volume 2, PDF pages 479 to 500. */
import { Pen } from "../kit/pen.ts";
import { KNOB, type Label, type MenuPicture } from "./controls.ts";
import { FOOT, LEFT, MIDDLE, RIGHT } from "./layout.ts";

const SIZE = 16, NARROW = 0.9, TOP = 830, ROW = 24;
const long = (words: string): number => Pen.long(words, SIZE, NARROW);

/** The words of a key in rows and columns, a frame or a light ground around the marked one or around them all. */
function label(pen: Pen, { x, words, mark, full, colour }: Label, first: number): void {
  const rows = words.split("\n"), wide = Math.max(...rows.map(long)), all = mark === "*";
  const frame = (left: number, top: number, wide: number, high: number) =>
    pen.box(left - 5, top - SIZE / 2 - 4, wide + 10, high + 8, { width: 2, colour, fill: full ? "white" : undefined });
  if (all) frame(x - wide / 2, first, wide, SIZE + (rows.length - 1) * ROW);
  rows.forEach((row, down) => {
    const columns = row.split(" "), gap = 14, y = first + down * ROW;
    // a pair such as SC CP stands apart, because one of the two has the frame
    const pair = columns.length > 1 && !all;
    if (!pair) {
      if (row === mark) frame(x - long(row) / 2, y, long(row), SIZE);
      pen.text(row, x, y, { size: SIZE, narrow: NARROW, colour: all && full ? "black" : "white" });
      return;
    }
    let left = x - (columns.reduce((sum, one) => sum + long(one), 0) + gap * (columns.length - 1)) / 2;
    for (const one of columns) {
      if (one === mark) frame(left, y, long(one), SIZE);
      pen.text(one, left, y, { size: SIZE, narrow: NARROW, align: "left" });
      left += long(one) + gap;
    }
  });
}

export function drawMenu(pen: Pen, { title, heads, knob, labels }: MenuPicture): void {
  pen.line([[LEFT, FOOT], [RIGHT, FOOT]], { colour: "cyan" });
  pen.text(title, MIDDLE - 5, 792, { size: 17, narrow: NARROW });
  for (const { words, from, to } of heads) {
    const middle = (from + to) / 2, half = long(words) / 2 + 8;
    pen.line([[from, 811], [middle - half, 811]], { width: 2 });
    pen.line([[middle + half, 811], [to, 811]], { width: 2 });
    pen.text(words, middle, 811, { size: SIZE, narrow: NARROW });
  }
  // a heading over the keys pushes their words down
  for (const one of labels) label(pen, one, heads.length ? TOP + 10 : TOP);
  pen.text(knob, Math.min(KNOB, RIGHT + 5 - long(knob) / 2), 808, { size: SIZE, narrow: NARROW });
}
