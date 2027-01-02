/** The pages PERF INIT and PERF DATA. What is on which of them: issue #41, sections 4 to 6, after Honeywell's manual of
 * the same family (PDF pages 5-9 to 5-31), whose layout is not in our sources: the lines are an estimate. */
import { course } from "../kit/geo.ts";
import { heading } from "../kit/numbers.ts";
import type { Message } from "./fms_base.ts";
import type { Brain } from "./fms_brain.ts";
import type { Chooser } from "./fms_choose.ts";
import { type Action, Page } from "./fms_page.ts";
import { kilos } from "./fms_pages.ts";
import { clockOf, levelOf, milesOf, placesOf, spanOf } from "./fms_plan.ts";
import { MOST, type Perf, RESERVE, type Settings, type Speed } from "./fms_perf.ts";
import type { Now } from "./fms_sources.ts";

const OPEN = "\u25a1\u25a1\u25a1\u25a1\u25a1";
const BLUE = { colour: "blue" } as const, GREEN = { colour: "green" } as const;

const whole = (words: string, least: number, most: number): number | undefined => {
  const value = /^\d{1,5}$/.test(words) ? Number(words) : NaN;
  return value >= least && value <= most ? value : undefined;
};
/** 200, .40, 200/.40, and for the descent the angle behind them or alone: 265/.57/3.0. */
export function speeds(entry: string, angled = false): (Speed & { angle?: number }) | undefined {
  const found: { cas?: number; mach?: number; angle?: number } = {};
  for (const part of entry.replace(/^\/(?=\.)/, "").split("/")) {
    const value = Number(part);
    if (/^\d{2,3}$/.test(part) && value >= 80 && value <= MOST.cas && found.cas === undefined) found.cas = value;
    else if (/^\.\d{1,3}$/.test(part) && value >= 0.1 && value <= MOST.mach && found.mach === undefined) {
      found.mach = value;
    } else if (angled && /^\d(\.\d)?$/.test(part) && value >= 1 && value <= 6 && found.angle === undefined) {
      found.angle = value;
    } else return undefined;
  }
  return found;
}
/** FL250 or 25000. */
export function height(entry: string): number | undefined {
  const parts = /^(FL)?(\d{3,5})$/.exec(entry), feet = parts ? Number(parts[2]) * (parts[1] ? 100 : 1) : NaN;
  return feet >= 1000 && feet <= MOST.feet && !(parts![1] && parts![2].length > 3) ? feet : undefined;
}

const speedOf = ({ cas, mach }: Speed): string =>
  [cas, mach?.toFixed(2).replace(/^0/, "")].filter(one => one !== undefined).join("/");

/** Takes an entry when `set` can use it, and gives the first value again for DEL. `set` may name a message. */
function line(perf: Perf, names: (keyof Settings)[], set: (entry: string) => boolean | Message, copy?: string): Action {
  return {
    copy, erase: () => perf.restore(...names),
    enter: entry => {
      const said = set(entry);
      return said === true ? undefined : Promise.resolve(said || "INVALID ENTRY");
    },
  };
}

export function initPage(now: Now, { perf }: Brain, asked: number): Page {
  const sheet = Math.min(Math.max(asked, 1), 4), page = new Page("PERF INIT", sheet, 4), { set } = perf;
  // the last page shares its foot with CONFIRM INIT: the long name would run into it on the 24 cells of a line
  page.prompt(8, "LINE_L4", sheet < 4 ? "PERF INDEX" : "INDEX", { go: "perf" });
  if (sheet < 4) page.prompt(8, "LINE_R4", "NEXT PAGE", { go: "weights", sheet: sheet + 1 });
  /** Takes a value, or refuses. */
  const keep = <K extends keyof Settings>(name: K, value: Settings[K] | undefined): boolean => {
    if (value !== undefined) set[name] = value;
    return value !== undefined;
  };
  if (sheet === 1) {
    page.label(2, "ACFT TYPE", "TAIL #").put(3, 0, "DO328-110", GREEN).right(3, now.tail.slice(0, 8) || "-----", GREEN);
    page.label(4, "PERF MODE").put(5, 0, perf.current ? "CURRENT GS/FF" : "PILOT SPD/FF", GREEN);
    page.keys.LINE_L1 = page.keys.LINE_R1 = { copy: now.tail };
    return page.prompt(5, "LINE_R2", "OR", { run: () => { perf.current = !perf.current; } });
  }
  if (sheet === 2) {
    const down = `${speedOf(set.descent)}/${set.angle.toFixed(1)}`, flow = kilos(perf.flow(now));
    const [climb, cruise] = [speedOf(set.climb), set.cruise ? speedOf(set.cruise) : "300 TAS"];
    page.label(2, "CLIMB").put(3, 0, climb, BLUE).label(4, "CRUISE", "CRZ FF").put(5, 0, cruise, BLUE);
    page.right(5, flow, { ...GREEN, small: set.flow === undefined }).label(6, "DESCENT").put(7, 0, down, BLUE);
    page.keys.LINE_L1 = line(perf, ["climb"], entry => keep("climb", speeds(entry)), climb);
    page.keys.LINE_L2 = line(perf, ["cruise"], entry => keep("cruise", speeds(entry)), set.cruise && cruise);
    page.keys.LINE_R2 = line(perf, ["flow"], entry => keep("flow", whole(entry, 100, 2000)), flow);
    page.keys.LINE_L3 = line(perf, ["descent", "angle"], entry => {
      const found = speeds(entry, true);
      if (!found) return false;
      const { angle, ...speed } = found;
      if (angle !== undefined) set.angle = angle;
      if (speedOf(speed)) set.descent = speed;
      return true;
    }, down);
    return page;
  }
  if (sheet === 3) {
    const { limit, level, warmer, wind } = set, bound = limit ? `${limit.cas}/${limit.feet}` : "---/-----";
    const blows = wind ? `${heading(wind.from)}/${wind.knots}` : "---/---";
    page.label(2, "TRANS ALT", "SPD/ALT LIM").put(3, 0, String(set.transition), BLUE).right(3, bound, BLUE);
    page.label(4, "INIT CRZ ALT", "ISA DEV").put(5, 0, level === undefined ? OPEN : levelOf(level, set.transition), BLUE);
    page.right(5, `${warmer < 0 ? "-" : "+"}${Math.abs(warmer)}\u00b0`, BLUE).label(6, "CRZ WIND").put(7, 0, blows, BLUE);
    page.keys.LINE_L1 = line(perf, ["transition"], entry => keep("transition", whole(entry, 3000, 20000)),
      String(set.transition));
    page.keys.LINE_R1 = line(perf, ["limit"], entry => {
      const [cas, feet, more] = entry.split("/"), [slow, low] = [whole(cas, 100, MOST.cas), height(feet ?? "")];
      return more === undefined && slow !== undefined && low !== undefined && keep("limit", { cas: slow, feet: low });
    }, bound);
    page.keys.LINE_L2 = line(perf, ["level"], entry => {
      const feet = height(entry);
      if (feet !== undefined && now.wanted > feet && now.wanted < 60000) return "RESET ALT SEL?";
      return keep("level", feet);
    }, level === undefined ? undefined : levelOf(level, set.transition));
    page.keys.LINE_R2 = line(perf, ["warmer"], entry =>
      keep("warmer", /^[+-]?\d{1,2}$/.test(entry) && Math.abs(Number(entry)) <= 50 ? Number(entry) : undefined));
    page.keys.LINE_L3 = line(perf, ["wind"], entry => {
      const parts = /^(\d{1,3})\/(\d{1,3})$/.exec(entry);
      return !!parts && Number(parts[1]) <= 360 && Number(parts[2]) <= 250
        && keep("wind", { from: Number(parts[1]), knots: Number(parts[2]) });
    }, blows);
    return page;
  }
  const { fuel, gross } = perf.weights(now), { people, cargo } = set;
  const seats = people ? `${people.count}/${people.each}` : "--/--", hold = cargo === undefined ? "----" : kilos(cargo);
  page.label(2, "BOW", "PASS/WT").put(3, 0, kilos(set.empty), GREEN).right(3, seats, GREEN);
  page.label(4, "FUEL", "CARGO").put(5, 0, kilos(fuel), { ...GREEN, small: set.fuel === undefined }).right(5, hold, GREEN);
  page.label(6, "WEIGHTS IN KG", "GROSS WT").right(7, kilos(gross), GREEN);
  page.keys.LINE_L1 = line(perf, ["empty"], entry => keep("empty", whole(entry, 8000, 12000)), kilos(set.empty));
  page.keys.LINE_R1 = line(perf, ["people"], entry => {
    const [count, each = String(people?.each ?? 84), more] = entry.split("/");
    const [heads, one] = [whole(count, 0, 40), whole(each, 30, 150)];
    return more === undefined && heads !== undefined && one !== undefined && keep("people", { count: heads, each: one });
  }, people && seats);
  page.keys.LINE_L2 = line(perf, ["fuel"], entry => keep("fuel", whole(entry, 0, 4000)), kilos(fuel));
  page.keys.LINE_R2 = line(perf, ["cargo"], entry => keep("cargo", whole(entry, 0, 4000)), cargo === undefined
    ? undefined : hold);
  // the last step is offered once all is there: only the cruise altitude has no value of its own
  if (perf.ready || set.level === undefined) return page.prompt(8, "LINE_R4", "PERF DATA", { go: "cruise" });
  return page.prompt(8, "LINE_R4", "CONFIRM INIT", { run: () => { perf.ready = true; }, go: "cruise" });
}

export function dataPage(now: Now, brain: Brain, chooser: Chooser, asked: number): Page {
  const { perf } = brain, sheet = Math.min(Math.max(asked, 1), 2), page = new Page("PERF DATA", sheet, 2);
  page.prompt(8, "LINE_L4", "PERF INIT", { go: "weights" }).prompt(8, "LINE_R4", "DEPARTURE", chooser.prompt("departure"));
  if (!perf.ready || perf.current) return page.put(4, 3, "PERF INIT REQUIRED", { colour: "amber" });
  const places = placesOf(now), last = perf.ahead(now, places)[places.length - 1], { set } = perf;
  const { fuel, gross } = perf.weights(now), spare = perf.flow(now) * RESERVE / 60;
  // with an alternate the reserve is to be left there, as Honeywell's manual of the same family has it (PDF page 5-28)
  const { alternateAt, legs } = brain.plan, goal = [...legs].reverse().find(leg => leg.at && leg.part !== "missed")?.at;
  const miles = alternateAt && goal && course(goal, alternateAt).distance;
  const away = last && miles !== undefined ? perf.diversion(now, miles, gross - last.fuel) : 0;
  if (sheet === 1) {
    page.label(2, "CRZ ALT", "DIST TO GO").put(3, 0, levelOf(set.level, set.transition), BLUE);
    page.right(3, `${milesOf(places[places.length - 1]?.far)}NM`, GREEN);
    page.label(4, "ETE", "FUEL REQ").put(5, 0, spanOf(last?.seconds), GREEN);
    page.right(5, last ? kilos(last.fuel + away + spare) : "----", GREEN);
    const left = last && fuel - last.fuel;
    page.label(6, "RESERVE", "FUEL AT DEST").put(7, 0, kilos(spare), GREEN);
    return page.right(7, left === undefined ? "----" : left < 0 ? `-${kilos(-left)}` : kilos(left),
      { colour: left !== undefined && left < spare + away ? "amber" : "green" });
  }
  const air = !(now.ground > 0.5), cruise = perf.cruising(set.level!);
  page.label(2, "CRZ CAS/TAS", "CRZ FF").put(3, 0, `${Math.round(cruise.cas)}/${Math.round(cruise.true)}`, BLUE);
  page.right(3, kilos(perf.flow(now)), GREEN).label(4, "ETA", "WT AT DEST");
  page.put(5, 0, `${clockOf(air && last ? now.time + last.seconds : undefined)}Z`, GREEN);
  page.right(5, last ? kilos(gross - last.fuel) : "-----", GREEN);
  if (!last || miles === undefined) return page;
  const left = fuel - last.fuel - away;
  page.label(6, "ALTN DIST", "FUEL AT ALTN").put(7, 0, `${milesOf(miles)}NM`, GREEN);
  return page.right(7, left < 0 ? `-${kilos(-left)}` : kilos(left), { colour: left < spare ? "amber" : "green" });
}
