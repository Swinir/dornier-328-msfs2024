/** What a page of the flight management unit is made of: nine rows of twenty-four letters. Row 1 is the title, row 9
 * the scratch pad; a line key belongs to rows 3, 5, 7 and 8, or to the four rows of an index. */
import type { Colour } from "../kit/colours.ts";
import type { Orders } from "../kit/display.ts";
import type { Message } from "./fms_base.ts";
import type { LineKey } from "./fms_sources.ts";

export const COLUMNS = 24;
export interface Piece {
  row: number;
  /** The column of the first letter, from 0. */
  at: number;
  words: string;
  colour: Colour;
  small: boolean;
  inverse: boolean;
}
type How = Partial<Pick<Piece, "colour" | "small" | "inverse">>;

export type PageName = "plan" | "direct" | "progress" | "perf" | "index" | "summary" | "air" | "sensors" | "tune"
  | "ident" | "weights" | "cruise" | "fuel" | "procedure" | "change"
  | "list" | "select" | "patterns" | "hold";
/** What an entry in the plan ends with: the words that the unit says about it, "asks" when it wants a yes first,
 * "left" when the pilot went away from a question, "hold" when the page of a holding pattern is next. */
export type Said = Promise<Message | "asks" | "left" | "hold" | undefined>;
/** What a line key does: opens a page, copies words to the empty scratch pad, or takes an entry; `take` gives nothing
 * for an entry that it does not understand. `enter` takes one that has to be looked up, `erase` the word of the key
 * DEL. `run` does something whatever the pad holds, and opens `go` when that went well. */
export interface Action {
  go?: PageName;
  sheet?: number;
  copy?: string;
  take?: (entry: string) => Orders | undefined;
  /** What the key does with nothing in the pad, then the plan is shown: a line of the page of the key DIR. */
  bare?: () => Said;
  enter?: (entry: string) => Said | void;
  erase?: () => Said | void;
  run?: () => Said | void;
}

export class Page {
  readonly pieces: Piece[] = [];
  readonly keys: Partial<Record<LineKey, Action>> = {};
  readonly title: string;
  readonly sheet: number;
  readonly sheets: number;
  /** An index: its line keys are by rows 2, 4, 6 and 8. */
  index = false;

  constructor(title: string, sheet = 1, sheets = 1) {
    this.title = title;
    this.sheet = sheet;
    this.sheets = sheets;
    const count = `${sheet}/${sheets}`;
    this.put(1, Math.max(0, Math.floor((COLUMNS - 4 - title.length) / 2)), title);
    this.put(1, COLUMNS - count.length, count, { small: true });
  }

  put(row: number, at: number, words: string, { colour = "white", small = false, inverse = false }: How = {}): this {
    this.pieces.push({ row, at, words, colour, small, inverse });
    return this;
  }

  /** Words that end at the right edge. */
  right(row: number, words: string, how: How = {}): this {
    return this.put(row, COLUMNS - words.length, words, how);
  }

  /** The name of a value, small, over it. */
  label(row: number, left: string, right = ""): this {
    this.put(row, 1, left, { small: true });
    return this.right(row, right, { small: true });
  }

  /** Words with an arrow to their line key. */
  prompt(row: number, key: LineKey, words: string, action: Action): this {
    this.keys[key] = action;
    return key[5] === "L" ? this.put(row, 0, "\u25c0" + words) : this.right(row, words + "\u25b6");
  }
}
