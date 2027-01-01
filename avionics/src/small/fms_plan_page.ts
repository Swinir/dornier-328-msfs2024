/** The pages of the flight plan, where it is also entered (AOM volume 2, PDF pages 813, 917 and 923; the empty plan
 * from photos). Heights are blue, the rest of the way green, the place behind us yellow and the one ahead magenta: PDF
 * page 918. How the open end of a plan looks, with VIA.TO on the left and the destination on the right, is told by
 * Honeywell's manual for a later unit of the same family; that it looked so here is an estimate, as are the lines of a
 * gap and of the alternate. */
import type { Colour } from "../kit/colours.ts";
import { course, type Spot } from "../kit/geo.ts";
import { clamp, heading } from "../kit/numbers.ts";
import type { Brain } from "./fms_brain.ts";
import type { Chooser } from "./fms_choose.ts";
import { written } from "./fms_entry.ts";
import { HOLD } from "./fms_hold.ts";
import { type Action, COLUMNS, Page } from "./fms_page.ts";
import { clockOf, letterOf, levelOf, milesOf, type Place, placesOf } from "./fms_plan.ts";
import { MOST } from "./fms_perf.ts";
import type { LineKey, Now } from "./fms_sources.ts";

type Line = { readonly place: Place; readonly n: number } | { readonly gap: number } | { readonly open: number }
  | { readonly alternate: true };
const SQUARES = "\u25a1\u25a1\u25a1\u25a1", DASHES = "-----";
const after = (seconds: number | undefined, now: Now) => seconds === undefined ? undefined : now.time + seconds;

/** Everything that has a line of its own, from the place behind us on. */
function linesOf(places: readonly Place[], { plan, openEnd }: Brain): Line[] {
  const lines: Line[] = [];
  places.forEach((place, n) => {
    if (place.gap && n > 0 && place.leg !== undefined) {
      let gap = place.leg;
      while (gap > 0 && !plan.legs[gap].gap) gap--;
      lines.push({ gap });
    }
    lines.push({ place, n });
  });
  if (!plan.legs.length) return lines;
  lines.push(openEnd === undefined ? { alternate: true } : { open: openEnd });
  return lines;
}

/** The limits of a place as they are written and typed: 120/7000A. */
const limitsOf = ({ speed, height, limit }: Place, transition?: number): string =>
  `${speed ?? "---"}/${levelOf(height, transition)}${height === undefined ? "" : letterOf(limit)}`;
/** The course, length, time and limits of one leg, over and on its line; for the review of a procedure too, which has
 * no time yet: null. */
export function placeLine(page: Page, i: number, place: Place, colour: Colour, time?: number | null,
  transition?: number): void {
  const row = 3 + i * 2;
  page.put(row, 0, place.ident, { colour });
  if (place.course !== undefined) {
    if (!place.gap) {                                       // no leg leads over a gap
      page.put(row - 1, 1, heading(place.course) + "\u00b0", { small: true, colour: "green" });
      page.put(row - 1, 8, `${milesOf(place.miles)} NM`, { small: true, colour: "green" });
    }
    page.right(row, limitsOf(place, transition), { colour: "blue" });
  }
  if (time !== null) page.put(row, 9, clockOf(time) + "Z", { small: true, colour: "green" });
}

/** Three lines to a page. `passed` is when we flew over the place behind us. */
export function planPage(now: Now, brain: Brain, chooser: Chooser, asked: number, direct: boolean,
  passed: number | undefined): Page {
  const { plan, perf } = brain, { transition } = perf.set, flown = placesOf(now), first = plan.legs[0];
  const places = flown.length || !first?.at ? flown : [{ ident: first.ident, leg: 0 }];
  const ahead = perf.ahead(now, places), lines = linesOf(places, brain), sheets = Math.max(1, Math.ceil(lines.length / 3));
  const sheet = clamp(asked, 1, sheets);
  const page = new Page(direct ? "ACTIVE FLIGHT PLAN" : "ACTIVE FLT PLAN", sheet, sheets);
  if (!places.length) return emptyPlan(page, brain);
  lines.slice(sheet * 3 - 3, sheet * 3).forEach((line, i) => {
    const row = 3 + i * 2, [left, right] = [`LINE_L${i + 1}`, `LINE_R${i + 1}`] as [LineKey, LineKey];
    if ("open" in line) openLine(page, row, left, right, line.open, brain);
    else if ("alternate" in line) alternateLine(page, row, left, right, brain);
    else if ("gap" in line) {
      page.put(row - 1, 1, "DISCONTINUITY", { small: true }).put(row, 0, DASHES, { colour: "amber" });
      page.keys[left] = entries(brain, line.gap);
    } else {
      const { place, n } = line, { leg } = place, start = n === 0 && leg === 0 && plan.takeoff;
      const colour: Colour = n === 0 ? "yellow" : n === 1 ? "magenta" : "green";
      // the runway stands before the airport, where the time is on other lines: PDF page 923
      placeLine(page, i, start ? { ...place, ident: `${start.name} ${place.ident}` } : place, colour,
        start ? null : n === 0 ? passed : after(now.ground > 0.5 ? place.wait : ahead[n]?.seconds, now), transition);
      if (n === 0 && leg === 0) page.put(row - 1, 1, "ORIGIN", { small: true });
      page.keys[left] = leg === undefined ? { copy: place.ident } : { ...entries(brain, leg), copy: place.ident,
        ...(leg === 0 && { enter: (entry: string) => brain.origin(entry) }) };
      // after DIR a line ahead is flown to straight from here: estimate of how the unit takes it
      if (direct && n > 0 && leg !== undefined) page.keys[left]!.bare = () => brain.direct(leg);
      if (leg !== undefined && plan.legs[leg]?.hold) page.put(row, 7, "H", { inverse: true });
      if (n > 0 && leg !== undefined) {
        page.keys[right] = { ...(place.speed || place.height ? { copy: limitsOf(place, transition).replace("---/", "") } : {}),
          enter: entry => brain.limits(leg, entry), erase: () => brain.limits(leg, undefined) };
      }
    }
  });
  if (direct) {
    page.put(2, 8, "DIRECT", { inverse: true }).right(2, "DEST ", { small: true });
    const end = plan.destination?.ident ?? places[places.length - 1].ident;
    page.right(3, end, { colour: "green" });
    page.keys.LINE_R1 = { copy: end, enter: entry => brain.destination(entry) };
    return page.prompt(8, "LINE_L4", "PATTERN", { go: "patterns" }).prompt(8, "LINE_R4", "INTERCEPT", {});
  }
  if (sheet === 1) {
    const asked = perf.asks(now, places), typed = perf.typed !== undefined;
    page.right(2, typed ? "SPD INTV" : "SPD CMD", { small: true });
    page.right(3, asked === undefined ? "---" : String(asked), { colour: "blue" });
    page.keys.LINE_R1 = { copy: asked === undefined ? "---" : String(asked), erase: () => { perf.typed = undefined; },
      enter: entry => {
        const speed = /^\d{2,3}$/.test(entry) ? Number(entry) : 0;
        if (speed < 80 || speed > MOST.cas) return Promise.resolve("INVALID ENTRY" as const);
        perf.typed = speed;
      } };
  }
  const way = sheet === sheets && sheets > 1 ? "arrival" : "departure";
  page.prompt(8, "LINE_L4", way.toUpperCase(), chooser.prompt(way));
  const exit = brain.holds.exit(plan, brain.found);
  if (exit) {
    return page.prompt(8, "LINE_R4", exit, { run: () => brain.holds.press() ? brain.held(plan.active, undefined)
      : undefined });
  }
  return page.prompt(8, "LINE_R4", "PERF INIT", { go: "weights" });
}

const entries = (brain: Brain, leg: number): Action =>
  ({ enter: entry => entry === HOLD ? brain.hold(leg) : brain.enter(leg, entry),
    // the first DEL takes the pattern, the second one the place
    erase: () => brain.plan.legs[leg].hold ? brain.held(leg, undefined) : brain.erase(leg) });

function openLine(page: Page, row: number, left: LineKey, right: LineKey, index: number, brain: Brain): void {
  const goal = brain.plan.destination?.ident;
  page.label(row - 1, "VIA.TO", "DEST").put(row, 0, DASHES, { colour: "amber" });
  page.right(row, goal ?? SQUARES, { colour: "green" });
  page.keys[left] = { enter: entry => brain.enter(index, entry) };
  page.keys[right] = { ...(goal && { copy: goal }), enter: entry => brain.destination(entry) };
}

function alternateLine(page: Page, row: number, left: LineKey, right: LineKey, brain: Brain): void {
  const goal = brain.plan.alternate?.ident;
  page.label(row - 1, "ALTERNATE").put(row, 0, goal ?? DASHES, { colour: goal ? "green" : "amber" });
  page.keys[left] = { ...(goal && { copy: goal }), enter: entry => brain.alternate(entry),
    ...(goal && { erase: () => brain.alternate(undefined) }) };
  if (brain.diverts) page.prompt(row, right, "ALTERNATE", { run: () => brain.toAlternate(), go: "plan" });
  else if (brain.stores) {
    page.right(row - 1, "SAVE FPL AS", { small: true }).right(row, "----------", { colour: "orange" });
    page.keys[right] = { enter: entry => brain.store(entry) };
  }
}

function emptyPlan(page: Page, brain: Brain): Page {
  page.label(2, "ORIGIN/ETD", "DEST").put(3, 0, SQUARES, { colour: "green" });
  page.right(3, brain.plan.destination?.ident ?? SQUARES, { colour: "green" });
  page.label(4, "RECALL OR CREATE").label(5, "FPL NAMED").put(6, 0, "----------", { colour: "amber" });
  page.keys.LINE_L1 = { enter: entry => brain.origin(entry) };
  page.keys.LINE_R1 = { enter: entry => brain.destination(entry) };
  page.keys.LINE_L2 = page.keys.LINE_L3 = { enter: entry => brain.recall(entry) };
  return page.prompt(8, "LINE_L4", "FPL LIST", { go: "list" }).prompt(8, "LINE_R4", "PERF INIT", { go: "weights" });
}

/** Several places of one name, the nearest first: Honeywell's manual of the same family, PDF page 6-20. */
export function choicePage(brain: Brain, near: Spot): Page {
  const { found, answer } = brain.choice!, page = new Page("WAYPOINT SELECT");
  const kinds: Record<string, string> = { A: "AIRPORT", V: "VOR", N: "NDB", W: "INTERSECTION", U: "PILOT" };
  found.slice(0, 3).forEach((one, i) => {
    const { type, region, ident } = one.icaoStruct, { bearing, distance } = course(near, one);
    page.label(2 + i * 2, `${kinds[type] ?? ""} ${region}`.trim(), `${Math.round(distance)}NM ${heading(bearing)}T`);
    page.put(3 + i * 2, 0, ident.trim(), { colour: "green" }).right(3 + i * 2, written(one), { colour: "green" });
    page.keys[`LINE_L${i + 1}` as LineKey] = { run: () => answer(one) };
  });
  return page.prompt(8, "LINE_R4", "RETURN", { run: () => answer() });
}

/** The question before the leg that is flown changes: AOM volume 2, PDF page 924, names the message. The two answers
 * and their keys are an estimate. */
export function changePage(brain: Brain): Page {
  const answer = (yes: boolean) => ({ run: () => brain.confirm(yes), go: "plan" as const });
  return new Page("ACTIVE FLT PLAN").put(4, (COLUMNS - brain.question.length) >> 1, brain.question, { colour: "amber" })
    .prompt(8, "LINE_L4", "NO", answer(false)).prompt(8, "LINE_R4", "YES", answer(true));
}
