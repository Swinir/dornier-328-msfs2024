/** The plan of our flight management unit on its way to the other screens: simple numbers in variables of ours, written
 * by small/fms_send.ts and read here.
 *
 * L:DO328_FMS_PLAN counts up with every change of the plan and is 0 while the unit has none: then the simulator's own
 * plan counts, as before. L:DO328_FMS_LEADS is 1 while the unit follows the legs itself: then the values of LED take
 * the place of the simulator's GPS. It is 0 while the simulator's GPS flies the very plan that the unit shows. */
import { unpackHold } from "./holds.ts";
import type { Fix, Limit } from "./route.ts";

export const PLAN = "L:DO328_FMS_PLAN", LEADS = "L:DO328_FMS_LEADS", COUNT = "L:DO328_FMS_COUNT";
export const ACTIVE = "L:DO328_FMS_ACTIVE";
/** Miles along the plan to the end of the climb and to the start of the descent, 0 for none. */
export const TOP = "L:DO328_FMS_TOC", START = "L:DO328_FMS_TOD";
/** The other way: the place of a display's cursor, which the unit takes when the count changes. */
export const CURSOR = { count: "L:DO328_FMS_CURSOR", lat: "L:DO328_FMS_CURSOR_LAT", lon: "L:DO328_FMS_CURSOR_LON" } as const;
/** For our flight guidance, whoever follows the legs (systems/sim/src/guidance/reads.rs): 1 while there is a line to
 * fly, its magnetic course, and the miles to the right of it. */
export const STEER = "L:DO328_FMS_STEER", COURSE = "L:DO328_FMS_STEER_TRK", ASIDE = "L:DO328_FMS_STEER_XTK";
/** For VNAV of our flight guidance (the same file): 1 while there is a profile, then feet to climb to, feet that the
 * descent goes down to, feet of its path where we are, feet a minute that the path asks for, and knots. */
export const VNAV = {
  on: "L:DO328_FMS_VNAV", climb: "L:DO328_FMS_VNAV_CLIMB", fall: "L:DO328_FMS_VNAV_FALL",
  path: "L:DO328_FMS_VNAV_PATH", sink: "L:DO328_FMS_VNAV_SINK", speed: "L:DO328_FMS_VNAV_SPEED",
} as const;
/** As many places as the map shows, from the one behind us on: AOM volume 2, PDF page 490. */
export const PLACES = 16;
export const LIMITS: readonly (Limit | undefined)[] = [undefined, "at", "above", "below"];
/** One value of one place, 0 to 15. */
export const placeName = (what: "NAME" | "LAT" | "LON" | "FEET" | "LIMIT" | "GAP" | "HOLD", n: number): string =>
  `L:DO328_FMS_${what}_${n}`;

/** What the unit says of the active leg instead of the simulator's GPS. */
export const LED: Readonly<Record<string, string>> = {
  "GPS IS ACTIVE FLIGHT PLAN": LEADS, "GPS FLIGHT PLAN WP INDEX": ACTIVE,
  "GPS WP NEXT ID": "L:DO328_FMS_NEXT", "GPS WP PREV ID": "L:DO328_FMS_PREV",
  "GPS WP NEXT LAT": "L:DO328_FMS_NEXT_LAT", "GPS WP NEXT LON": "L:DO328_FMS_NEXT_LON",
  "GPS WP NEXT ALT": "L:DO328_FMS_NEXT_FEET", "GPS WP DISTANCE": "L:DO328_FMS_DIST",
  "GPS WP ETE": "L:DO328_FMS_ETE", "GPS WP DESIRED TRACK": "L:DO328_FMS_DTK", "GPS WP BEARING": "L:DO328_FMS_BRG",
  "GPS WP CROSS TRK": "L:DO328_FMS_XTK", "GPS CDI NEEDLE": "L:DO328_FMS_CDI",
  // the unit has no glide path yet: the simulator's would be that of another plan
  "GPS IS APPROACH ACTIVE": "L:DO328_FMS_GLIDES", "GPS GSI NEEDLE": "L:DO328_FMS_GSI",
};

/** The letters that a name may have, the first one for none. A variable holds nine of them exactly. */
const LETTERS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789*-.", LONGEST = 9;
export function pack(name: string): number {
  return [...name.toUpperCase().slice(0, LONGEST)].reduce((sum, one) =>
    sum * LETTERS.length + Math.max(0, LETTERS.indexOf(one)), 0);
}
export function unpack(value: number): string {
  let name = "", rest = Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
  for (; rest > 0 && name.length < LONGEST; rest = Math.floor(rest / LETTERS.length)) {
    name = LETTERS[rest % LETTERS.length] + name;
  }
  return name.trim();
}

type Ask = (name: string, unit: string) => number;
export const leads = (ask: Ask): boolean => ask(LEADS, "number") > 0.5;

/** Reads the list again only when the unit has changed it. */
export class Flown {
  private serial = 0;
  private fixes: readonly Fix[] = [];

  /** The places from the one behind us on; undefined while the unit has no plan. */
  read(ask: Ask): readonly Fix[] | undefined {
    const serial = ask(PLAN, "number");
    if (!(serial > 0)) {
      this.serial = 0;                                      // the unit counts from one again when its page starts anew
      return undefined;
    }
    if (serial !== this.serial) {
      const fixes: Fix[] = [], count = Math.min(PLACES, ask(COUNT, "number"));
      for (let n = 0; n < count; n++) {
        const [name, lat, lon, feet, limit, gap, round] = (["NAME", "LAT", "LON", "FEET", "LIMIT", "GAP",
          "HOLD"] as const)
          .map(what => ask(placeName(what, n), "number"));
        const kind = LIMITS[limit], hold = unpackHold(round);
        fixes.push({ ident: unpack(name), lat, lon, ...(kind && { feet, limit: kind }), ...(gap > 0.5
          && { gap: true }), ...(hold && { hold }) });
      }
      // the unit may write while we read: then it is read again the next time
      if (ask(PLAN, "number") === serial) [this.serial, this.fixes] = [serial, fixes];
    }
    return this.fixes;
  }
}
