/** The two index pages (AOM volume 2, PDF pages 811 and 812) and the pages behind them that the simulator has values
 * for. The layout of those is not in the manual: estimates in the unit's own manner. */
import { tempered } from "../kit/health.ts";
import { clamp } from "../kit/numbers.ts";
import type { Chooser } from "./fms_choose.ts";
import { kilos, placeOf, windOf } from "./fms_pages.ts";
import { Page, type PageName } from "./fms_page.ts";
import type { Now } from "./fms_sources.ts";
import { milesOf, spanOf } from "./fms_plan.ts";
import { active, free, preset } from "./rmu_send.ts";
import type { Now as Radios } from "./rmu_sources.ts";
import { NAV, tuned } from "./rmu_tuning.ts";

type Entry = readonly [words: string, page?: PageName];
/** Left and right prompts of each row; those without a page answer that they are not available. */
const PERF: readonly (readonly (readonly [Entry, Entry])[])[] = [
  [[["PERF INIT", "weights"], ["PERF DATA", "cruise"]], [["PERF PLAN"], ["TAKEOFF"]], [["CLIMB"], ["CRUISE"]],
    [["DESCENT"], ["LANDING"]]],
  [[["INIT"], ["DATA"]], [["INIT"], ["DATA"]], [["FUEL MGT", "cruise"], ["S.E. RANGE"]], [["THRUST MGT"], [""]]],
];
const INDEX: typeof PERF = [
  [[["FPL LIST"], ["FPL SEL"]], [["WPT LIST"], ["DATA BASE"]], [["DEPARTURE"], ["ARRIVAL"]],
    [["POS SENSORS", "sensors"], ["TUNE", "tune"]]],
  [[["NOTAM"], ["PATTERNS"]], [["IDENT", "ident"], ["MAINTENANCE"]], [["POS INIT", "sensors"], ["CROSS PTS"]],
    [["DATA LOAD"], ["FLT SUM", "summary"]]],
];

export function indexPage(kind: "perf" | "index", asked: number, chooser: Chooser): Page {
  const sheet = clamp(asked, 1, 2), page = new Page(kind === "perf" ? "PERF INDEX" : "NAV INDEX", sheet, 2);
  (kind === "perf" ? PERF : INDEX)[sheet - 1].forEach(([left, right], i) => {
    const row = 2 + i * 2, n = (i + 1) as 1 | 2 | 3 | 4;
    const action = ([words, go]: Entry) => words === "DEPARTURE" ? chooser.prompt("departure")
      : words === "ARRIVAL" ? chooser.prompt("arrival") : { go };
    page.prompt(row, `LINE_L${n}`, left[0], action(left));
    if (right[0]) page.prompt(row, `LINE_R${n}`, right[0], action(right));
  });
  if (kind === "perf" && sheet === 2) {
    page.put(2, 6, "<-WHAT-IF->", { small: true }).put(4, 5, "<-STORED FPL->", { small: true });
  }
  return page;
}

export function weightsPage(now: Now): Page {
  const page = new Page("PERF INIT").label(2, "ZERO FUEL WT", "FUEL").label(4, "GROSS WT", "CRZ ALT");
  page.put(3, 0, kilos(now.weight - now.fuel), { colour: "green" }).right(3, kilos(now.fuel), { colour: "green" });
  page.put(5, 0, kilos(now.weight), { colour: "green" });
  page.right(5, now.wanted > 0 && now.wanted < 60000 ? String(Math.round(now.wanted)) : "-----", { colour: "blue" });
  page.label(6, "WEIGHTS IN KG");
  page.keys.LINE_L1 = page.keys.LINE_L2 = page.keys.LINE_R1 = page.keys.LINE_R2 = {};
  return page.prompt(8, "LINE_L4", "PERF INDEX", { go: "perf" }).prompt(8, "LINE_R4", "PERF DATA", { go: "cruise" });
}

export function cruisePage(now: Now): Page {
  const page = new Page("PERF DATA"), burn = Math.max(0, now.flow1 + now.flow2);
  const hours = burn > 20 ? now.fuel / burn : undefined;
  page.label(2, "FUEL QTY", "FUEL FLOW").put(3, 0, kilos(now.fuel), { colour: "green" });
  page.right(3, kilos(burn), { colour: "green" }).label(4, "ENDURANCE", "RANGE");
  page.put(5, 0, spanOf(hours === undefined ? undefined : hours * 3600), { colour: "green" });
  const range = hours === undefined || now.speed < 40 ? undefined : hours * now.speed;
  page.right(5, `${milesOf(range)}NM`, { colour: "green" });
  page.label(6, "KG/NM", "GS");
  page.put(7, 0, burn > 20 && now.speed > 40 ? clamp(burn / now.speed, 0, 99).toFixed(2) : "-.--", { colour: "green" });
  page.right(7, String(Math.round(clamp(now.speed, 0, 999))), { colour: "green" });
  return page.prompt(8, "LINE_L4", "PERF INDEX", { go: "perf" }).prompt(8, "LINE_R4", "PROGRESS", { go: "progress" });
}

export function airPage(now: Now): Page {
  const page = new Page("AIR DATA"), off = Math.round(clamp(now.sat - now.standard, -99, 99));
  const sign = (value: number) => value < 0 ? `-${-value}` : `+${value}`;
  const warm = tempered(now), mach = warm ? clamp(now.mach, 0, 9).toFixed(2) : "-.--";
  const speeds = `${Math.round(clamp(now.cas, 0, 999))}/${mach}M`;
  page.label(2, "CAS/MACH", "ALT").put(3, 0, speeds, { colour: "blue" });
  page.right(3, String(Math.round(clamp(now.altitude, -9990, 99990) / 10) * 10), { colour: "blue" });
  page.label(4, "SAT/ISA DEV", "TAS");
  const heat = warm ? `${sign(Math.round(clamp(now.sat, -99, 99)))}\u00b0/${sign(off)}\u00b0` : "---\u00b0/---\u00b0";
  page.put(5, 0, heat, { colour: "blue" });
  page.right(5, warm ? String(Math.round(clamp(now.tas, 0, 999))) : "---", { colour: "blue" });
  page.label(6, "WIND").put(7, 0, windOf(now), { colour: "blue" });
  return page.prompt(8, "LINE_L4", "PROGRESS", { go: "progress", sheet: 2 })
    .prompt(8, "LINE_R4", "FLT SUM", { go: "summary" });
}

export function sensorsPage(now: Now): Page {
  const page = new Page("POS SENSORS").label(2, "GPS", "USED").put(3, 0, placeOf(now), { colour: "green" });
  page.label(4, "VOR/DME", "NOT USED");
  page.keys.LINE_L1 = { copy: placeOf(now) };
  return page.prompt(8, "LINE_L4", "NAV INDEX", { go: "index" })
    .prompt(8, "LINE_R4", "PROGRESS", { go: "progress", sheet: 3 });
}

export function identPage(): Page {
  const page = new Page("NAV IDENT").label(2, "AIRCRAFT", "UNITS").put(3, 0, "DO 328-110", { colour: "green" });
  page.right(3, "KG NM FT", { colour: "green" }).label(4, "NAV DATA BASE").put(5, 0, "SIMULATOR", { colour: "green" });
  return page.prompt(8, "LINE_L4", "NAV INDEX", { go: "index" }).prompt(8, "LINE_R4", "POS SENSORS", { go: "sensors" });
}

/** An entry of a NAV frequency in MHz, or nothing if there is no such channel. */
export function navEntry(entry: string): number | undefined {
  if (!/^1[01][0-9](\.[0-9]{0,2})?$/.test(entry)) return undefined;
  const mhz = Number(entry);
  return mhz >= NAV.low && Math.abs(tuned(NAV, mhz, 0, 0) - mhz) < 0.0005 ? mhz : undefined;
}

/** The NAV radios can be tuned from here with an entry of the scratch pad. */
export function tunePage(now: Now): Page {
  const page = new Page("TUNE").label(2, "NAV 1", "PRESET").label(4, "NAV 2", "PRESET");
  // The clearance head and the radio units have the same rules for who may tune.
  const radios = now as unknown as Radios;
  for (const n of [1, 2] as const) {
    const there = now[`navThere${n}`] > 0.5, [mhz, next] = [now[`nav${n}`], now[`navNext${n}`]];
    const write = (value: number) => there && value >= 100 && value < 1000 ? value.toFixed(2) : "---.--";
    page.put(1 + n * 2, 0, write(mhz), { colour: "green" }).right(1 + n * 2, write(next), { colour: "green" });
    if (!there) continue;
    const take = (set: typeof active) => (entry: string) => {
      const wanted = navEntry(entry);
      return wanted === undefined || !free(radios, "nav", n) ? undefined : set(radios, "nav", n, wanted);
    };
    page.keys[`LINE_L${n}`] = { copy: write(mhz), take: take(active) };
    page.keys[`LINE_R${n}`] = { copy: write(next), take: take(preset) };
  }
  return page.prompt(8, "LINE_L4", "NAV INDEX", { go: "index" }).prompt(8, "LINE_R4", "PROGRESS", { go: "progress" });
}
