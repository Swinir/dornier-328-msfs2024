/** The message window: which messages there are, in which order, which flash, and what of the list is seen. The rules
 * are those of AOM volume 2, PDF pages 83 to 89 (inhibits) and 645 to 648 (window). Red warnings are not written
 * here: the aircraft has a red warning panel for them. */
import { clamp } from "../kit/numbers.ts";
import { ADVISORIES } from "./advisories.ts";
import { CAUTIONS } from "./cautions.ts";
import { holding } from "./holds.ts";
import type { Level, Message } from "./message.ts";
import type { Plane } from "./plane.ts";

export const ROWS = 14;
/** A new cyan message flashes for so many seconds. */
const FLASHES = 5;
export interface Row { readonly text: string; readonly colour: Level | "white" }
export interface Window {
  readonly rows: readonly Row[];
  /** How many messages are scrolled away above and below. */
  readonly above: number;
  readonly below: number;
  /** No warning computer fills it: an amber X, page 639. */
  readonly crossed?: boolean;
}
export const CROSSED: Window = { rows: [], above: 0, below: 0, crossed: true };
interface Seen { sides: number; born: number; new: boolean; since: number; until: number }
interface Line { readonly message: Message; readonly level: Level; readonly part?: 0 | 1 }
/** `kept`: whether a stopped engine or a dead bus keeps the message of a side away. */
interface Entry extends Line { readonly kept: readonly ((plane: Plane) => boolean)[] }

/** Each line that can show: a numbered message is two of them. */
const LINES: readonly Line[] = ([["amber", CAUTIONS], ["cyan", ADVISORIES]] as const).reduce<Line[]>(
  (all, [level, table]) => all.concat(...table.map((message): Line[] => message.each === "12"
    ? [{ message, level, part: 0 }, { message, level, part: 1 }] : [{ message, level }])), []);

const wording = ({ message, part }: Line, sides: number) =>
  message.words.replace("#", part !== undefined ? String(part + 1) : ["", "L", "R", "L-R"][sides]);
const ENTRIES = LINES.map((line): Entry => ({ ...line, kept: [1, 2].map(sides => holding(wording(line, sides))) }));

/** 0 when the message has no cause; else 1 for the left or only one, 2 for the right one, 3 for both. */
function cause({ message, part }: Line, plane: Plane): number {
  const [left, right] = plane.sides, one = (i: 0 | 1) => message.when(plane, i ? right : left, i ? left : right, i);
  if (part !== undefined) return one(part) ? 1 : 0;
  return (one(0) ? 1 : 0) + (message.each && one(1) ? 2 : 0);
}
const away = ({ kept }: Entry, plane: Plane) => (kept[0](plane) ? 1 : 0) + (kept[1](plane) ? 2 : 0);

export class Alerts {
  private readonly found = ENTRIES.map((): Seen => ({ sides: 0, born: 0, new: false, since: Infinity, until: -1 }));
  private clock = 0;
  private from = 0;

  /** `acknowledged`: the master caution button was pressed; `clicks`: the knob was turned. `fresh` in the answer: an
   * amber message has come, `amber`: there is one. */
  step(plane: Plane, acknowledged: boolean, clicks: number, seconds: number) {
    const now = this.clock += seconds;
    let fresh = false, news = false;
    ENTRIES.forEach((entry, i) => {
      const seen = this.found[i], { wait = 0, stay = 0, held } = entry.message;
      const kept = away(entry, plane);
      let sides = cause(entry, plane) & ~kept;
      seen.since = sides ? Math.min(seen.since, now) : Infinity;
      if (sides && now - seen.since < wait) sides = seen.sides;
      if (sides) seen.until = now + stay;
      else if (seen.sides && now < seen.until) sides = seen.sides & ~kept;
      const added = sides & ~seen.sides;
      // a phase holds back what is new and leaves what is there
      if (added && plane.phases.some((on, phase) => on && held.includes(String(phase + 1)))) sides &= seen.sides;
      else if (added) {
        Object.assign(seen, { born: now, new: true });
        news = true;
        if (entry.level === "amber") fresh = true;
      }
      seen.sides = sides;
      if (!sides || acknowledged || entry.level === "cyan" && now - seen.born > FLASHES) seen.new = false;
    });
    const shown = this.list(), amber = shown.some(one => one.entry.level === "amber");
    const locked = shown.some(one => one.seen.new && one.entry.level === "amber");
    this.from = news || locked ? 0 : clamp(this.from + clicks, 0, Math.max(0, shown.length + 1 - ROWS));
    return { fresh, amber, window: this.window(shown) };
  }

  /** Amber over cyan, the newest of each on top. */
  private list() {
    return ENTRIES.map((entry, i) => ({ entry, seen: this.found[i], i })).filter(one => one.seen.sides)
      .sort((a, b) => Number(a.entry.level === "cyan") - Number(b.entry.level === "cyan") || b.seen.born - a.seen.born
        || a.i - b.i);
  }

  private window(shown: ReturnType<Alerts["list"]>): Window {
    const dark = this.clock % 1.5 < 0.5;                         // one second lit, half a second dark (page 625)
    const rows: Row[] = shown.map(({ entry, seen }) =>
      ({ text: seen.new && dark ? "" : wording(entry, seen.sides), colour: entry.level }));
    rows.push({ text: "END", colour: "white" });
    return {
      rows: rows.slice(this.from, this.from + ROWS), above: this.from,
      below: Math.max(0, shown.length - this.from - ROWS),
    };
  }
}
