/** The pages of the flight plan and of the progress of the flight (AOM volume 2, PDF pages 813, 917 and 923; the empty
 * plan and the flight summary from photos). Heights are blue, the rest of the way green, the place behind us yellow
 * and the one ahead magenta: PDF page 918. */
import type { Colour } from "../kit/colours.ts";
import { clamp, heading } from "../kit/numbers.ts";
import type { Flight } from "./fms_flight.ts";
import { Page } from "./fms_page.ts";
import { activeOf, clockOf, letterOf, levelOf, milesOf, type Place, placesOf, spanOf } from "./fms_plan.ts";
import type { LineKey, Now } from "./fms_sources.ts";

export const kilos = (value: number): string => String(Math.round(clamp(value, 0, 99999)));
const after = (seconds: number | undefined, now: Now) => seconds === undefined ? undefined : now.time + seconds;

/** Three places to a page. `passed` is when we flew over the place behind us. */
export function planPage(now: Now, asked: number, direct: boolean, passed: number | undefined): Page {
  const places = placesOf(now), sheets = Math.max(1, Math.ceil(places.length / 3)), sheet = clamp(asked, 1, sheets);
  const page = new Page(direct ? "ACTIVE FLIGHT PLAN" : "ACTIVE FLT PLAN", sheet, sheets);
  if (!places.length) return emptyPlan(page);
  places.slice(sheet * 3 - 3, sheet * 3).forEach((place, i) => {
    const at = sheet * 3 - 3 + i, row = 3 + i * 2, left = `LINE_L${i + 1}` as LineKey;
    const colour: Colour = at === 0 ? "yellow" : at === 1 ? "magenta" : "green";
    const time = at === 0 ? passed : after(place.wait, now);
    page.put(row, 0, place.ident, { colour }).put(row, 9, clockOf(time) + "Z", { small: true, colour: "green" });
    page.keys[left] = { copy: place.ident };
    if (at === 0) return;
    page.put(row - 1, 1, heading(place.course ?? 0) + "\u00b0", { small: true, colour: "green" });
    page.put(row - 1, 8, `${milesOf(place.miles)} NM`, { small: true, colour: "green" });
    page.right(row, `---/${levelOf(place.height)}${letterOf(place.limit)}`, { colour: "blue" });
  });
  if (direct) {
    page.put(2, 8, "DIRECT", { inverse: true }).right(2, "DEST ", { small: true });
    page.right(3, places[places.length - 1].ident, { colour: "green" });
    page.keys.LINE_R1 = { copy: places[places.length - 1].ident };
    return page.prompt(8, "LINE_L4", "PATTERN", {}).prompt(8, "LINE_R4", "INTERCEPT", {});
  }
  if (sheet === 1) {
    page.right(2, "SPD CMD", { small: true });
    const { wantedSpeed } = now;
    page.right(3, wantedSpeed > 0 && wantedSpeed < 1000 ? String(Math.round(wantedSpeed)) : "---", { colour: "blue" });
  }
  if (sheet === sheets && sheets > 1) page.prompt(8, "LINE_L4", "ARRIVAL", {});
  else page.prompt(8, "LINE_L4", "DEPARTURE", {});
  return page.prompt(8, "LINE_R4", "PERF INIT", { go: "weights" });
}

function emptyPlan(page: Page): Page {
  page.label(2, "ORIGIN/ETD", "DEST").put(3, 0, "\u25a1\u25a1\u25a1\u25a1", { colour: "green" });
  page.right(3, "\u25a1\u25a1\u25a1\u25a1", { colour: "green" });
  page.label(4, "RECALL OR CREATE").label(5, "FPL NAMED").put(6, 0, "----------", { colour: "amber" });
  page.keys.LINE_L1 = page.keys.LINE_R1 = page.keys.LINE_L2 = page.keys.LINE_L3 = {};
  return page.prompt(8, "LINE_L4", "FPL LIST", {}).prompt(8, "LINE_R4", "PERF INIT", { go: "weights" });
}

/** The frequencies that this unit has tuned itself, in MHz. */
export type Tuned = readonly [number?, number?];

/** The first page: the next place and the last one, what tunes the position, the radios. */
function progress1(now: Now, tuned: Tuned): Page {
  const page = new Page("PROGRESS", 1, 3), places = placesOf(now), burn = now.flow1 + now.flow2;
  page.put(2, 1, "TO", { small: true }).put(2, 7, "DIST", { small: true }).put(2, 13, "ETE", { small: true })
    .right(2, "FUEL", { small: true }).put(4, 1, "DEST", { small: true });
  const line = (row: number, place: Place | undefined, colour: Colour) => {
    page.put(row, 0, place?.ident ?? "-----", { colour });
    page.put(row, 7, milesOf(place?.far), { colour: "green" }).put(row, 13, spanOf(place?.wait), { colour: "green" });
    const left = place?.wait === undefined ? undefined : now.fuel - burn * place.wait / 3600;
    const short = left !== undefined && left < 0;
    page.right(row, left === undefined ? "----" : kilos(left), { colour: short ? "amber" : "green" });
  };
  line(3, places[1], "magenta");
  line(5, places.length > 2 ? places[places.length - 1] : places[1], "green");
  page.put(6, 1, "GPS", { small: true, colour: "green" }).right(6, "1 LRN USED", { small: true, colour: "green" });
  // the letter says who tunes: M by hand here, R on a radio management unit (issue #41); by itself it tunes none
  const radio = (there: number, ident: string, mhz: number, mine?: number) => {
    if (!(there > 0.5 && mhz > 100 && mhz < 1000)) return "---.--";
    const name = ident.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
    return `${name && name.length < 4 ? name + " " : name}${mhz.toFixed(2)}${mine === undefined
      || Math.abs(mine - mhz) > 0.005 ? "R" : "M"}`;
  };
  page.put(7, 0, radio(now.navThere1, now.ident1, now.nav1, tuned[0]), { colour: "green" });
  page.right(7, radio(now.navThere2, now.ident2, now.nav2, tuned[1]), { colour: "green" });
  page.put(8, 7, "<-SELECT->", { small: true });
  return page.prompt(8, "LINE_L4", "NAV 1", { go: "tune" }).prompt(8, "LINE_R4", "NAV 2", { go: "tune" });
}

/** The second page: what is selected, the ends of the climb and of the descent, fuel and weight. */
function progress2(now: Now): Page {
  const page = new Page("PROGRESS", 2, 3), places = placesOf(now), far = places[places.length - 1]?.far;
  const { altitude, climb, speed, wanted, wantedSpeed, landing } = now;
  const both = (miles: number | undefined) => miles === undefined || !(miles >= 0) || speed < 40 ? "---NM/--+--"
    : `${milesOf(miles)}NM/${spanOf(miles / speed * 3600)}`;
  const top = climb > 200 && wanted > altitude + 100 ? (wanted - altitude) / climb / 60 * speed : undefined;
  // Three degrees down to the landing elevation of the pressure panel, 318 ft a mile: our own reckoning, an estimate.
  const highest = climb > 200 ? Math.max(altitude, wanted) : altitude;
  const start = far === undefined ? undefined : far - (highest - landing) / 318;
  const order = (value: number, most: number) => value > 0 && value < most ? String(Math.round(value)) : "---";
  page.label(2, "SPD/ALT CMD", "VS AT TOD");
  page.put(3, 0, `${order(wantedSpeed, 1000)}/${order(wanted, 60000)}`, { colour: "blue" });
  const sink = start === undefined || speed < 40 ? "----" : `${Math.round(speed * 5.3 / 100) * 100}\u2193`;
  page.right(3, sink, { colour: "blue" });
  page.label(4, "TOC", "FUEL QTY").put(5, 0, both(top), { colour: "green" });
  page.right(5, kilos(now.fuel), { colour: "green" });
  page.label(6, "TOD", "GROSS WT").put(7, 0, both(start), { colour: "green" });
  page.right(7, kilos(now.weight), { colour: "green" });
  return page.prompt(8, "LINE_L4", "AIR DATA", { go: "air" }).prompt(8, "LINE_R4", "FLT SUM", { go: "summary" });
}

/** The third page: how far we are beside the leg, and the offset that the pilot may enter at the first right key (issue
 * #41). The simulator's GPS flies no offset, so none is taken. The words are an estimate. */
function progress3(now: Now): Page {
  const page = new Page("PROGRESS", 3, 3), aside = activeOf(now)?.aside;
  page.label(2, "CROSS TRACK", "LAT OFFSET");
  const side = aside === undefined || Math.abs(aside) < 0.05 ? "" : aside > 0 ? "R" : "L";
  page.put(3, 0, aside === undefined ? "---" : `${side}${Math.abs(clamp(aside, -99, 99)).toFixed(1)}NM`,
    { colour: "green" });
  page.right(3, "---", { colour: "green" });
  page.keys.LINE_R1 = {};
  return page.prompt(8, "LINE_L4", "POS SENSORS", { go: "sensors" })
    .prompt(8, "LINE_R4", "FLT SUM", { go: "summary" });
}

export const windOf = (now: Now): string =>
  `${heading(now.wind - now.magvar)}\u00b0/${Math.round(clamp(now.windSpeed, 0, 999))}`;

/** A position in degrees and minutes. */
export function placeOf(now: Now): string {
  const write = (value: number, wide: number, letters: string) => {
    const tenths = Math.round(Math.abs(clamp(value, -180, 180)) * 600), whole = Math.floor(tenths / 600);
    return letters[value < 0 ? 1 : 0] + String(whole).padStart(wide, "0") + "\u00b0"
      + ((tenths - whole * 600) / 10).toFixed(1).padStart(4, "0");
  };
  return `${write(now.lat, 2, "NS")} ${write(now.lon, 3, "EW")}`;
}

export const progressPage = (now: Now, sheet: number, tuned: Tuned = []): Page =>
  [progress1, progress2, progress3][clamp(sheet, 1, 3) - 1](now, tuned);

/** What the flight took. The averages are over the time in the air. */
export function summaryPage(flight: Flight): Page {
  const page = new Page("FLIGHT SUMMARY"), hours = flight.gone / 3600, started = flight.off !== undefined;
  const mean = (miles: number) => hours > 0.02 ? String(Math.round(miles / hours)) : "---";
  page.label(2, "T/O", "LAND ").put(2, 8, "ENROUTE", { small: true });
  page.put(3, 0, clockOf(flight.off) + "Z", { colour: "green" });
  page.right(3, clockOf(flight.on) + "Z", { colour: "green" });
  page.put(3, 9, spanOf(started ? flight.gone : undefined), { colour: "green" });
  page.put(4, 0, "FUEL USED", { small: true }).right(4, "AVG TAS/GS", { small: true });
  page.put(5, 0, kilos(flight.burnt), { colour: "blue" });
  page.right(5, `${mean(flight.air)}/${mean(flight.ground)}`, { colour: "blue" });
  page.put(6, 1, "AIR", { small: true }).put(6, 6, "<--DIST-->", { small: true }).right(6, "GROUND", { small: true });
  page.put(7, 0, `${Math.round(flight.air)}NM`, { colour: "green" });
  page.right(7, `${Math.round(flight.ground)}NM`, { colour: "green" });
  return page.prompt(8, "LINE_R4", "PROGRESS 3", { go: "progress", sheet: 3 });
}
