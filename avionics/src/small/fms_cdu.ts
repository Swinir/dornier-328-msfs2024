/** The unit's page for a CDU on the desk, as MobiFlight takes a screen: 14 rows of 24 cells, each empty or a letter
 * with a colour letter, small and inverse. Its page "Developer instructions" for flight computers; that an instrument
 * of the simulator may open the socket itself, the MIT plugin tracernz/wt21-mobiflight shows. Not tried with ours. */
import type { Colour } from "../kit/colours.ts";
import { COLUMNS, type Page, type Piece } from "./fms_page.ts";

export const CDU = "ws://localhost:8320/winwing/cdu-captain";
const ROWS = 14;
/** Where the unit's rows 1 to 8 go: its line keys are by rows 3, 5, 7 and 8, those of an index by 2, 4, 6 and 8, and
 * the CDU's are beside its rows 3, 5, 7 and 9. Row 9, the scratch pad, is the CDU's last. */
const PAGE = [1, 2, 3, 4, 5, 6, 7, 9], INDEX = [1, 3, 4, 5, 6, 7, 8, 9];
const INKS: Partial<Record<Colour, string>> = { white: "w", green: "g", amber: "a", orange: "a", cyan: "c",
  magenta: "m", red: "r", yellow: "y", blue: "o", grey: "e" };
const GLYPHS: Readonly<Record<string, string>> = { "\u25c0": "\u2190", "\u25b6": "\u2192", "\u25a1": "\u2610" };

type Cell = [] | [string, string, 0 | 1, 0 | 1];

export function screen(page: Page | undefined, pad: string, alert: boolean): string {
  const cells: Cell[] = Array.from({ length: ROWS * COLUMNS }, () => []);
  const write = (row: number, { at, words, colour, small, inverse }: Omit<Piece, "row">): void => {
    [...words].forEach((letter, i) => {
      const column = at + i;
      if (column < 0 || column >= COLUMNS || (letter === " " && !inverse)) return;
      cells[(row - 1) * COLUMNS + column] = [GLYPHS[letter] ?? letter, INKS[colour] ?? "w", small ? 1 : 0,
        inverse ? 1 : 0];
    });
  };
  if (page) {
    const down = page.index ? INDEX : PAGE;
    for (const piece of page.pieces) write(down[piece.row - 1], piece);
    const plain = { small: false, inverse: false };
    write(ROWS, { ...plain, at: 0, words: "[", colour: "white" });
    write(ROWS, { ...plain, at: COLUMNS - 1, words: "]", colour: "white" });
    write(ROWS, { ...plain, at: 1, words: pad, colour: alert ? "amber" : "white" });
  }
  return JSON.stringify({ Target: "Display", Data: cells });
}

/** What a dark unit shows. */
export const DARK = screen(undefined, "", false);
