/** How the flight management unit writes: twenty-four letters in nine rows, with block letters and crossed noughts as
 * in photos of it. */
import type { Pen } from "../kit/pen.ts";
import { COLUMNS, type Page, type Piece } from "./fms_page.ts";

const LEFT = 34, WIDE = (800 - 2 * LEFT) / COLUMNS, TOP = 40, HIGH = 56;
const middle = (column: number) => LEFT + (column + 0.5) * WIDE, height = (row: number) => TOP + (row - 1) * HIGH;

export function drawFms(pen: Pen, { page, pad, alert }: { page: Page; pad: string; alert: boolean }): void {
  for (const piece of page.pieces) write(pen, piece);
  // The brackets show where the scratch pad is: an estimate.
  const y = height(9);
  pen.line([[LEFT + 14, y - 18], [LEFT + 6, y - 18], [LEFT + 6, y + 18], [LEFT + 14, y + 18]]);
  pen.line([[786 - LEFT, y - 18], [794 - LEFT, y - 18], [794 - LEFT, y + 18], [786 - LEFT, y + 18]]);
  write(pen, { row: 9, at: 1, words: pad, colour: alert ? "amber" : "white", small: false, inverse: false });
}

function write(pen: Pen, { row, at, words, colour, small, inverse }: Piece): void {
  const y = height(row) + (small ? 4 : 0), size = small ? 24 : 32;
  if (inverse) pen.box(LEFT + at * WIDE - 2, y - 22, words.length * WIDE + 4, 44, { fill: colour, bare: true });
  const ink = inverse ? "black" : colour, width = small ? 3.4 : 4.4, narrow = small ? 1.3 : 1.25;
  [...words].forEach((letter, i) => {
    const x = middle(at + i);
    if (letter === "\u25c0" || letter === "\u25b6") {
      const way = letter === "\u25c0" ? -1 : 1;
      pen.shape([[x + way * 9, y], [x - way * 7, y - 12], [x - way * 7, y + 12]], { fill: ink, bare: true });
    } else if (letter !== " ") {
      pen.text(letter, x, y, { size, narrow, width, colour: ink });
      const [aside, up] = [size * 0.15, size * 0.2];
      if (letter === "0") pen.line([[x - aside, y + up], [x + aside, y - up]], { colour: ink, width: width * 0.8 });
    }
  });
}
