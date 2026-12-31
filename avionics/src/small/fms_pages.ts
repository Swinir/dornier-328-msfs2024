/** The pages of the progress of the flight (AOM volume 2, PDF pages 813 and 923; the flight summary from photos).
 * Colours: PDF page 918. */
import type { Colour } from "../kit/colours.ts";
import { clamp, heading } from "../kit/numbers.ts";
import type { Brain } from "./fms_brain.ts";
import { offsetOf } from "./fms_offset.ts";
import type { Flight } from "./fms_flight.ts";
import { Page } from "./fms_page.ts";
import { activeOf, clockOf, milesOf, type Place, placesOf, spanOf } from "./fms_plan.ts";
import type { Now } from "./fms_sources.ts";

export const kilos = (value: number): string => String(Math.round(clamp(value, 0, 99999)));
/** The frequencies that this unit has tuned itself, in MHz. */
export type Tuned = readonly [number?, number?];

/** The first page: the next place and the last one, what tunes the position, the radios. */
function progress1(now: Now, { perf }: Brain, tuned: Tuned): Page {
  const page = new Page("PROGRESS", 1, 3), places = placesOf(now), ahead = perf.ahead(now, places);
  page.put(2, 1, "TO", { small: true }).put(2, 7, "DIST", { small: true }).put(2, 13, "ETE", { small: true })
    .right(2, "FUEL", { small: true }).put(4, 1, "DEST", { small: true });
  const line = (row: number, n: number, colour: Colour) => {
    const place = places[n] as Place | undefined, then = ahead[n];
    page.put(row, 0, place?.ident ?? "-----", { colour });
    page.put(row, 7, milesOf(place?.far), { colour: "green" }).put(row, 13, spanOf(then?.seconds), { colour: "green" });
    const left = then && perf.weights(now).fuel - then.fuel;
    const short = left !== undefined && left < 0;
    page.right(row, left === undefined ? "----" : kilos(left), { colour: short ? "amber" : "green" });
  };
  line(3, 1, "magenta");
  line(5, Math.max(1, places.length - 1), "green");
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
function progress2(now: Now, { perf, plan }: Brain): Page {
  const page = new Page("PROGRESS", 2, 3), { altitude, climb, speed, wanted, wantedSpeed } = now;
  const both = (miles: number | undefined) => miles === undefined || !(miles >= 0) || speed < 40 ? "---NM/--+--"
    : `${milesOf(miles)}NM/${spanOf(miles / speed * 3600)}`;
  const top = climb > 200 && wanted > altitude + 100 ? (wanted - altitude) / climb / 60 * speed : undefined;
  // down to the landing elevation of the pressure panel at the angle of PERF INIT
  const start = perf.descent(now, placesOf(now), leg => ["arrival", "approach"].includes(plan.legs[leg]?.part));
  const order = (value: number, most: number) => value > 0 && value < most ? String(Math.round(value)) : "---";
  page.label(2, "SPD/ALT CMD", "VS AT TOD");
  page.put(3, 0, `${order(wantedSpeed, 1000)}/${order(wanted, 60000)}`, { colour: "blue" });
  const sink = start === undefined || speed < 40 ? "----" : `${Math.round(speed / 60 * perf.slope / 100) * 100}\u2193`;
  page.right(3, sink, { colour: "blue" });
  page.label(4, "TOC", "FUEL QTY").put(5, 0, both(top), { colour: "green" });
  page.right(5, kilos(now.fuel), { colour: "green" });
  page.label(6, "TOD", "GROSS WT").put(7, 0, both(start), { colour: "green" });
  page.right(7, kilos(now.weight), { colour: "green" });
  return page.prompt(8, "LINE_L4", "AIR DATA", { go: "air" }).prompt(8, "LINE_R4", "FLT SUM", { go: "summary" });
}

/** The third page: how far we are beside the leg, and the offset that the pilot may enter at the first right key (issue
 * #41). The simulator's GPS flies no offset, so none is taken. The words are an estimate. */
function progress3(now: Now, brain: Brain): Page {
  const page = new Page("PROGRESS", 3, 3), aside = activeOf(now)?.aside;
  page.label(2, "CROSS TRACK", "LAT OFFSET");
  const side = aside === undefined || Math.abs(aside) < 0.05 ? "" : aside > 0 ? "R" : "L";
  page.put(3, 0, aside === undefined ? "---" : `${side}${Math.abs(clamp(aside, -99, 99)).toFixed(1)}NM`,
    { colour: "green" });
  const beside = offsetOf(brain.offset.miles);
  page.right(3, beside || "---", { colour: "green" });
  page.keys.LINE_R1 = { ...(beside && { copy: beside, erase: () => { brain.offset.miles = 0; } }),
    enter: entry => brain.offset.enter(entry, brain.plan, brain.found, now) };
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

export const progressPage = (now: Now, sheet: number, brain: Brain, tuned: Tuned = []): Page =>
  sheet <= 1 ? progress1(now, brain, tuned) : sheet === 2 ? progress2(now, brain) : progress3(now, brain);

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
