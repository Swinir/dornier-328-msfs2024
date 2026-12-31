/** Plans that the pilot keeps between flights. Rules and pages after Honeywell's manual of the same family (PDF pages
 * 6-3 to 6-8, 7-10 to 7-12 and 7-19); the layout of the lines is an estimate. A stored plan has no procedures, no
 * limits and none of the pilot's own places. The real unit can also write one without flying it: that is missing. */
import type { Icao } from "../kit/facilities.ts";
import { course } from "../kit/geo.ts";
import { EMPTY, type Leg, type Plan, Refused } from "./fms_base.ts";
import type { Brain } from "./fms_brain.ts";
import { Page } from "./fms_page.ts";
import type { LineKey } from "./fms_sources.ts";

/** Where the words are kept. */
export interface Shelf { read(): string | null; write(words: string): void }
/** Forgets them with the page, for tests and pictures. */
export const paperShelf = (words: string | null = null): Shelf => ({ read: () => words, write: more => { words = more; } });

/** AOM volume 2, PDF page 916. */
const MOST = 255;
/** From six to ten letters. */
const NAME = /^[A-Z0-9-]{6,10}$/;
/** Names on one page. */
const ROWS = 6;
interface Stored { readonly name: string; readonly legs: readonly Leg[] }

/** The list that was kept; one that cannot be read is an empty one. */
function parse(words: string | null): Stored[] {
  try {
    const all = JSON.parse(words || "[]");
    return Array.isArray(all) ? all.filter(one => NAME.test(one?.name) && one.legs?.length > 1
      && one.legs.every((leg: Leg) => leg.ident && leg.icao && Number.isFinite(leg.at?.lat)
        && Number.isFinite(leg.at?.lon))) : [];
  } catch { return []; }
}

export class Library {
  private readonly shelf: Shelf;
  private all: Stored[] | undefined;

  constructor(shelf: Shelf) {
    this.shelf = shelf;
  }

  private get plans(): Stored[] {
    return this.all ??= parse(this.shelf.read());
  }

  get names(): string[] {
    return this.plans.map(one => one.name).sort();
  }

  private keep(all: Stored[]): void {
    this.all = all;
    this.shelf.write(JSON.stringify(all));
  }

  store(name: string, plan: Plan): void {
    if (!NAME.test(name) || !plan.origin || !plan.destination) throw new Refused("INVALID ENTRY");
    if (this.names.includes(name)) throw new Refused("DUPLICATE FLT PLN NAME");
    if (this.plans.length >= MOST) throw new Refused("NOT AVAILABLE");
    const kept = plan.legs.filter(({ part, at, icao }) => at && icao && icao.type !== "U" && ["origin", "enroute",
      "destination"].includes(part)).map(({ part, ident, at, icao, via }): Leg => ({ part, ident, at, icao,
      ...(via && { via }) }));
    if (kept[0]?.part !== "origin") throw new Refused("INVALID ENTRY");
    // a plan with an approach ends at the runway: the airport takes its place, and gets its position when it is recalled
    if (kept[kept.length - 1].part !== "destination") {
      const end = [...plan.legs].reverse().find(leg => leg.at && leg.part !== "missed")!;
      kept.push({ part: "destination", ident: plan.destination.ident, at: end.at, icao: plan.destination });
    }
    this.keep([...this.plans, { name, legs: kept }]);
  }

  drop(name: string): void {
    if (!this.names.includes(name)) throw new Refused("NOT IN DATA BASE");
    this.keep(this.plans.filter(one => one.name !== name));
  }

  /** `back`: the other way round. */
  plan(name: string, back = false): Plan | undefined {
    const found = this.plans.find(one => one.name === name);
    if (!found) return undefined;
    const { length } = found.legs, legs = back ? [...found.legs].reverse().map((leg, i, all): Leg => {
      // the airway belongs to the leg, which ends at its other place now
      const { via: _, ...rest } = leg, via = all[i - 1]?.via;
      return { ...rest, part: i === 0 ? "origin" : i === length - 1 ? "destination" : "enroute", ...(via && { via }) };
    }) : found.legs;
    return { ...EMPTY, origin: legs[0].icao as Icao, destination: legs[length - 1].icao as Icao, legs, active: 1 };
  }

  /** Miles from end to end. */
  miles(name: string): number {
    const legs = this.plan(name)?.legs ?? [];
    return legs.slice(1).reduce((sum, leg, i) => sum + course(legs[i].at!, leg.at!).distance, 0);
  }
}

export function listPage(brain: Brain, asked: number): Page {
  const { names } = brain.stored, sheets = Math.max(1, Math.ceil(names.length / ROWS));
  const sheet = Math.min(Math.max(asked, 1), sheets), page = new Page("FLIGHT PLAN LIST", sheet, sheets);
  names.slice((sheet - 1) * ROWS, sheet * ROWS).forEach((name, i) => {
    const row = 3 + (i >> 1) * 2, key = `LINE_${i % 2 ? "R" : "L"}${(i >> 1) + 1}` as LineKey;
    if (i % 2) page.right(row, name, { colour: "orange" });
    else page.put(row, 0, name, { colour: "orange" });
    page.keys[key] = { copy: name, erase: () => brain.forget(name) };
  });
  return page.prompt(8, "LINE_L4", "NAV INDEX", { go: "index" }).prompt(8, "LINE_R4", "FPL SEL", { go: "select" });
}

export function selectPage(brain: Brain): Page {
  const { stored, wanted } = brain, page = new Page("FLT PLAN SELECT");
  page.label(2, "FLT PLAN").put(3, 0, wanted || "----------", { colour: "orange" });
  page.keys.LINE_L1 = { ...(wanted && { copy: wanted }), erase: () => { brain.wanted = ""; }, enter: name => {
    if (!stored.names.includes(name)) return Promise.resolve("NOT IN DATA BASE" as const);
    brain.wanted = name;
  } };
  if (wanted) {
    page.label(4, "DIST").put(5, 0, `${Math.round(stored.miles(wanted))}NM`, { colour: "green" });
    page.prompt(3, "LINE_R1", "ACTIVATE", { run: () => brain.recall(wanted), go: "plan" });
    page.prompt(5, "LINE_R2", "INVERT/ACTIVATE", { run: () => brain.recall(wanted, true), go: "plan" });
  }
  return page.prompt(8, "LINE_L4", "FPL LIST", { go: "list" }).prompt(8, "LINE_R4", "NAV INDEX", { go: "index" });
}
