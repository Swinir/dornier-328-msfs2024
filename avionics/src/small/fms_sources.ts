/** What the flight management unit reads, and made-up values for its pictures. The simulator's own GPS flies the plan:
 * this unit shows it. */
import type { Source, Values } from "../kit/display.ts";
import { CURSOR } from "../kit/flown.ts";
import { burn } from "../kit/fuel.ts";
import { units, working } from "../kit/health.ts";

export const MORE = ["PERF", "NAV", "PREV", "NEXT", "FPL", "PROG", "DIR", "DEL", "CLR"] as const;
export const LINES = ["LINE_L1", "LINE_L2", "LINE_L3", "LINE_L4", "LINE_R1", "LINE_R2", "LINE_R3", "LINE_R4"] as const;
export type LineKey = typeof LINES[number];
export type PageKey = typeof MORE[number];
/** The keys that write, and what they write. */
export const LETTERS: readonly (readonly [key: string, letter: string])[] = [
  ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".split("").map((one): [string, string] => [one, one]),
  ["POINT", "."], ["SLASH", "/"], ["PLUS_MINUS", "-"],
];
export const ALL: readonly string[] = [...LINES, ...MORE, ...LETTERS.map(one => one[0])];

const VALUES = {
  route: ["FLIGHT PLAN", "route"],
  plan: ["GPS IS ACTIVE FLIGHT PLAN", "bool"], index: ["GPS FLIGHT PLAN WP INDEX", "number"],
  next: ["GPS WP NEXT ID", "string"], previous: ["GPS WP PREV ID", "string"],
  distance: ["GPS WP DISTANCE", "nautical miles"], track: ["GPS WP DESIRED TRACK", "degrees"],
  height: ["GPS WP NEXT ALT", "feet"], aside: ["GPS WP CROSS TRK", "nautical miles"], ete: ["GPS ETE", "seconds"],
  speed: ["GPS GROUND SPEED", "knots"], course: ["GPS GROUND MAGNETIC TRACK", "degrees"],
  lat: ["GPS POSITION LAT", "degrees"], lon: ["GPS POSITION LON", "degrees"], magvar: ["MAGVAR", "degrees"],
  time: ["E:ZULU TIME", "seconds"], ground: ["SIM ON GROUND", "bool"],
  fuel: ["FUEL TOTAL QUANTITY WEIGHT", "kilograms"], weight: ["TOTAL WEIGHT", "kilograms"],
  flow1: burn(1, "kilograms per hour"), flow2: burn(2, "kilograms per hour"),
  cas: ["AIRSPEED INDICATED", "knots"], mach: ["AIRSPEED MACH", "mach"], tas: ["AIRSPEED TRUE", "knots"],
  altitude: ["INDICATED ALTITUDE", "feet"], climb: ["VERTICAL SPEED", "feet per minute"],
  wanted: ["AUTOPILOT ALTITUDE LOCK VAR:1", "feet"], wantedSpeed: ["AUTOPILOT AIRSPEED HOLD VAR", "knots"],
  landing: ["L:DO328_LAND_ELEV", "number"], flaps: ["FLAPS HANDLE INDEX", "number"],
  cursor: [CURSOR.count, "number"], cursorLat: [CURSOR.lat, "number"], cursorLon: [CURSOR.lon, "number"], tail: ["ATC ID", "string"],
  sat: ["AMBIENT TEMPERATURE", "celsius"], standard: ["STANDARD ATM TEMPERATURE", "celsius"],
  wind: ["AMBIENT WIND DIRECTION", "degrees"], windSpeed: ["AMBIENT WIND VELOCITY", "knots"],
  nav1: ["NAV ACTIVE FREQUENCY:1", "MHz"], navNext1: ["NAV STANDBY FREQUENCY:1", "MHz"],
  nav2: ["NAV ACTIVE FREQUENCY:2", "MHz"], navNext2: ["NAV STANDBY FREQUENCY:2", "MHz"],
  navThere1: ["NAV AVAILABLE:1", "bool"], navThere2: ["NAV AVAILABLE:2", "bool"],
  ident1: ["NAV IDENT:1", "string"], ident2: ["NAV IDENT:2", "string"],
  emergency: ["L:DO328_CLEARANCE_EMRG", "number"], ...units("probe"),
} as const satisfies Readonly<Record<string, Source>>;

const SIGNS: Readonly<Record<string, string>> = { ".": "POINT", "/": "SLASH", "-": "PLUS_MINUS" };
/** Words as the keys that write them; the names of other keys stay: "LSZB LINE_L1". */
export const keysOf = (words: string): string[] => words.split(" ").filter(Boolean)
  .reduce<string[]>((keys, word) => [...keys, ...ALL.includes(word) ? [word] : [...word].map(one => SIGNS[one] ?? one)],
    []);

type Keys = LineKey | PageKey;
type Read = typeof VALUES & { readonly [K in Keys]: readonly [string, "number"] };
/** Without the writing keys: `down` reads those. */
export type Now = Values<Read>;

export function fmsSources(): Read {
  const found: Record<string, Source> = { ...VALUES };
  for (const key of ALL) found[key] = [`L:DO328_FMS1_${key}`, "number"];
  return found as unknown as Read;
}
export const down = (now: Now, key: string): number => (now as unknown as Record<string, number>)[key];

const ROUTE: Now["route"] = [
  { ident: "EDMO", lat: 48.08, lon: 11.28 }, { ident: "KPT", lat: 47.75, lon: 10.35 },
  { ident: "TRA", lat: 47.69, lon: 8.44 }, { ident: "WIL", lat: 47.18, lon: 7.91, feet: 12000, limit: "above" },
  { ident: "FRI", lat: 46.78, lon: 7.22 }, { ident: "SPR", lat: 46.47, lon: 6.45, feet: 7000, limit: "at" },
  { ident: "LSGG", lat: 46.24, lon: 6.11 },
];

function sample(changed: Partial<Now> = {}): Now {
  const quiet: Record<string, number> = {};
  for (const key of ALL) quiet[key] = 0;
  return {
    ...quiet, route: ROUTE, plan: 1, index: 2, next: "TRA", previous: "KPT", distance: 39, track: 266, height: 14000,
    aside: 0.1, ete: 2310, speed: 286, course: 266, lat: 47.722, lon: 9.4, magvar: 3, time: 51753, ground: 0,
    fuel: 1840, weight: 12650, flow1: 290, flow2: 292, cas: 230, mach: 0.46, tas: 291, altitude: 14000, climb: 0,
    wanted: 14000, wantedSpeed: 230, landing: 1400, flaps: 0, cursor: 0, cursorLat: 0, cursorLon: 0, tail: "HB-AEE", sat: -12, standard: -12.7, wind: 250, windSpeed: 14,
    nav1: 109.6, navNext1: 110.9, nav2: 114.3, navNext2: 113.9, navThere1: 1, navThere2: 1, ident1: "KPT",
    ident2: "TRA", emergency: 0, ...working("probe"), ...changed,
  } as Now;
}

/** Page keys held down open their page, and a line key at once with them the page behind its prompt. */
export const SAMPLES = {
  plan: sample(), empty: sample({ route: [], plan: 0, next: "", previous: "", ground: 1, speed: 0 }),
  /** The plan is on the flight bag only: the simulator's GPS knows none. */
  bag: sample({ plan: 0, index: 0, next: "", previous: "", distance: 0, track: 0, height: 0, aside: 0 }),
  progress: sample({ PROG: 1 }), direct: sample({ DIR: 1 }), index: sample({ NAV: 1 }), perf: sample({ PERF: 1 }),
  progress2: sample({ PROG: 1, NEXT: 1, altitude: 9000, climb: 1200 }), progress3: sample({ PROG: 1, PREV: 1 }),
  index2: sample({ NAV: 1, NEXT: 1 }), perf2: sample({ PERF: 1, NEXT: 1 }), tune: sample({ NAV: 1, LINE_R4: 1 }),
  sensors: sample({ NAV: 1, LINE_L4: 1 }), ident: sample({ NAV: 1, NEXT: 1, LINE_L2: 1 }),
  summary: sample({ NAV: 1, NEXT: 1, LINE_R4: 1 }), weights: sample({ PERF: 1, LINE_L1: 1 }),
  cruise: sample({ PERF: 1, LINE_R1: 1 }), fuel: sample({ PERF: 1, NEXT: 1, LINE_L3: 1 }), air: sample({ PROG: 1, NEXT: 1, LINE_L4: 1 }),
  refused: sample({ NAV: 1, LINE_L1: 1 }), last: sample({ NEXT: 1 }),
};
