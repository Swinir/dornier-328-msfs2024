/** What a radio management unit reads, and the values it is drawn with outside the simulator. Unit 1 has COM 1, NAV 1
 * and ADF 1, unit 2 the second ones; the 1/2 key shows those of the other side, so each unit reads both. */
import { CABIN } from "../kit/air.ts";
import type { Source, Values } from "../kit/display.ts";
import { FREE, HOLD } from "../kit/dme.ts";
import { NORMAL, REVERSION, units, working, works } from "../kit/health.ts";
import { LIMITER, LIMITING } from "../kit/limiter.ts";
import { ours } from "../kit/supply.ts";
import { burn, quantity, result } from "../kit/fuel.ts";

const number = (name: string): Source => [name, "number"];
/** What systems/sim/src/engines/results.rs works out for each engine. */
const engine = (name: string, otherwise: string, unit: string, n: number): Source =>
  ours(`ENG_${name}_${n === 1 ? "LH" : "RH"}`, `${otherwise}:${n}`, unit);

/** What there is once for each radio or engine; the key gets a 1 or a 2 behind it. */
const EACH = {
  com: (n: number) => [`COM ACTIVE FREQUENCY:${n}`, "MHz"],
  comNext: (n: number) => [`COM STANDBY FREQUENCY:${n}`, "MHz"],
  comThere: (n: number) => [`COM AVAILABLE:${n}`, "bool"], spacing: (n: number) => [`COM SPACING MODE:${n}`, "enum"],
  squelch: (n: number) => number(`L:DO328_COM${n}_SQUELCH`),
  nav: (n: number) => [`NAV ACTIVE FREQUENCY:${n}`, "MHz"],
  navNext: (n: number) => [`NAV STANDBY FREQUENCY:${n}`, "MHz"],
  navThere: (n: number) => [`NAV AVAILABLE:${n}`, "bool"],
  hasNav: (n: number) => [`NAV HAS NAV:${n}`, "bool"], hasDme: (n: number) => [`NAV HAS DME:${n}`, "bool"],
  localizer: (n: number) => [`NAV HAS LOCALIZER:${n}`, "bool"],
  slope: (n: number) => [`NAV HAS GLIDE SLOPE:${n}`, "bool"],
  dme: (n: number) => [`NAV DME:${n}`, "nautical miles"], radial: (n: number) => [`NAV RADIAL:${n}`, "degrees"],
  course: (n: number) => [`NAV OBS:${n}`, "degrees"], toFrom: (n: number) => [`NAV TOFROM:${n}`, "enum"],
  cdi: (n: number) => number(`NAV CDI:${n}`), gsi: (n: number) => number(`NAV GSI:${n}`),
  adf: (n: number) => [`ADF ACTIVE FREQUENCY:${n}`, "kHz"], adfThere: (n: number) => [`ADF AVAILABLE:${n}`, "bool"],
  adfSignal: (n: number) => number(`ADF SIGNAL:${n}`), beacon: (n: number) => [`ADF RADIAL MAG:${n}`, "degrees"],
  tq: (n: number) => engine("TORQUE", "TURB ENG MAX TORQUE PERCENT", "percent", n),
  np: (n: number) => [`PROP MAX RPM PERCENT:${n}`, "percent"],
  itt: (n: number) => engine("ITT", "TURB ENG ITT", "celsius", n),
  // The gas generator of the model is this engine's NH.
  nh: (n: number) => engine("NH", "TURB ENG N1", "percent", n), fuel: (n: number) => quantity(n as Two, "kilograms"),
  fuelShown: (n: number) => result("QTY_#_SHOWN", n as Two),                       // 0 gauged, 1 calculated, 2 none
  igniting: (n: number) => [`TURB ENG IS IGNITING:${n}`, "bool"],
  flow: (n: number) => burn(n as Two, "kilograms per hour"),
  oilHeat: (n: number) => engine("OIL_HEAT", "GENERAL ENG OIL TEMPERATURE", "celsius", n),
  oilPress: (n: number) => engine("OIL_PRESS", "GENERAL ENG OIL PRESSURE", "psi", n),
  batteryFail: (n: number) => [`L:DO328_ELEC_BAT_${n}_FAIL`, "number"],                   // systems/sim/src/writes.rs
  // the vanes that measure the angle of attack: PDF pages 290 and 295
  vaneFed: (n: number) => [n === 1 ? "ESS:A19" : "NON_ESS_2:WALL_R_N5", "supply"],
  vaneFail: (n: number) => [`L:DO328_FAIL_AOA_${n === 1 ? "LH" : "RH"}`, "number"],
} satisfies Readonly<Record<string, (n: number) => Source>>;

const UNITS = ["ahrsMain", "ahrsAux", "ahrs", "ahrsWrong", "iac", "sg", "dauA", "dauB", "nav", "navWrong", "dme",
  "adf", "com", "atc"] as const;
const ONCE = {
  code: ["TRANSPONDER CODE:1", "number"], state: ["TRANSPONDER STATE:1", "enum"],
  ident: ["TRANSPONDER IDENT:1", "bool"],
  flight: ["ATC ID", "string"], altitude: ["PRESSURE ALTITUDE", "feet"], ground: ["SIM ON GROUND", "bool"],
  heading: ["HEADING INDICATOR", "degrees"], marker: ["MARKER BEACON STATE", "enum"],
  ...CABIN, cabinManual: number("L:DO328_PRESS_AUTO_MAN"), cabinFail: number("L:DO328_CPCS_AUTO_FAIL"),
  standbyPitot: ["PITOT HEAT SWITCH:3", "enum"], standbyPitotFail: number("L:DO328_ICE_PITOT_STBY_FAIL"),
  // the units behind the pages, and the knobs that choose among them
  ...units(...UNITS), ...REVERSION, ...HOLD,
  failHeading: ["PARTIAL PANEL HEADING", "enum"], ias: ["AIRSPEED INDICATED", "knots"], ...LIMITER,
  // the engine screen, and the knobs that let an MFD stand in for it: eicas/eicas.ts, mfd/mfd.ts
  eicasFed: ["ESS:A13 DISPLAY:A13", "supply"],
  standIn1: number("L:DO328_SOURCE_MFD1"), standIn2: number("L:DO328_SOURCE_MFD2"),
  // Ours, shared by both units, the clearance head and whoever shows the traffic.
  emergency: ["L:DO328_CLEARANCE_EMRG", "number"], tcas: ["L:DO328_TCAS_MODE", "number"],
  // Each unit has its own, for the MFD of its side: PDF page 882.
  view: ["L:DO328_TCAS_VIEW_1", "number"], absolute: ["L:DO328_TCAS_ABSOLUTE_1", "number"],
  // the failure of this unit
  broken: ["L:DO328_FAIL_RMU_1", "number"],
} as const satisfies Readonly<Record<string, Source>>;

export const KEYS = ["L1", "L2", "L3", "L4", "L5", "L6", "R1", "R2", "R3", "R4", "R5", "R6", "SQ", "DIM", "1_2", "STO",
  "PGE", "TST", "DME"] as const;
export type Key = typeof KEYS[number];
type Knob = "TUNE_OUTER" | "TUNE";
type Two = 1 | 2;

type Names = `${keyof typeof EACH}${Two}` | Exclude<keyof typeof ONCE, "flight"> | Key | Knob;
export type Now = { readonly [K in Names]: number } & { readonly flight: string };
type Read = { readonly [K in Names]: Source } & { readonly flight: readonly ["ATC ID", "string"] };

export function sourcesOf(side: number): Read {
  const found: Record<string, Source> = { ...ONCE, broken: number(`L:DO328_FAIL_RMU_${side === 2 ? 2 : 1}`) };
  for (const [key, make] of Object.entries(EACH)) for (const n of [1, 2]) found[key + n] = make(n) as Source;
  for (const key of ["view", "absolute"] as const) {
    found[key] = number(`L:DO328_TCAS_${key.toUpperCase()}_${side === 2 ? 2 : 1}`);
  }
  for (const key of [...KEYS, "TUNE_OUTER", "TUNE"]) found[key] = number(`L:DO328_RMU${side === 2 ? 2 : 1}_${key}`);
  return found as unknown as Read;
}

/** A value of radio or engine n. */
export const of = (now: Now, key: keyof typeof EACH, n: Two): number => now[`${key}${n}`];
/** Whether radio n answers: the simulator has it, it has power and it has not failed. */
export const there = (now: Now, kind: "com" | "nav" | "adf", n: Two): boolean =>
  of(now, `${kind}There`, n) > 0.5 && works(now, kind, n);
export type { Two };

function sample(changed: Partial<Now> = {}): Values<Read> {
  const both = (key: string, first: number, second = first) => ({ [`${key}1`]: first, [`${key}2`]: second });
  const quiet: Record<string, number> = { TUNE_OUTER: 0, TUNE: 0 };
  for (const key of KEYS) quiet[key] = 0;
  return {
    ...quiet, ...both("com", 121.7, 119.1), ...both("comNext", 126.35, 135.725), ...both("comThere", 1),
    ...both("spacing", 0), ...both("squelch", 0), ...both("nav", 110.4, 114.3), ...both("navNext", 109.6, 113.5),
    ...both("navThere", 1), ...both("hasNav", 1), ...both("hasDme", 1), ...both("localizer", 0), ...both("slope", 0),
    ...both("dme", 57.2), ...both("radial", 191), ...both("course", 5), ...both("toFrom", 1), ...both("cdi", 25),
    ...both("gsi", 0), ...both("adf", 278, 429.5), ...both("adfThere", 1), ...both("adfSignal", 60),
    ...both("beacon", 330), ...both("tq", 85.2, 84.7), ...both("np", 99.8), ...both("itt", 745, 740),
    ...both("nh", 98, 97.8), ...both("fuel", 1450, 1440), ...both("fuelShown", 0),
    ...both("igniting", 0), ...both("flow", 600, 610),
    ...both("oilHeat", 85, 84), ...both("oilPress", 61), ...both("batteryFail", 0),
    ...both("vaneFed", 1), ...both("vaneFail", 0), failHeading: 0, ias: 210, ...LIMITING,
    ...working(...UNITS), ...NORMAL, ...FREE,
    eicasFed: 1, standIn1: 1, standIn2: 1,
    code: 1200, state: 4, ident: 0, flight: "DO 328", altitude: 1730, ground: 0, heading: 358, marker: 0,
    systems: 0, cabinAltitude: 5000, cabinRate: 0, cabinPressure: 5.5, ownAltitude: 0, ownRate: 0, ownPressure: 0,
    cabinManual: 0, cabinFail: 0, standbyPitot: 1, standbyPitotFail: 0,
    emergency: 0, tcas: 2, view: 0, absolute: 0, broken: 0, ...changed,
  } as Values<Read>;
}

export const SAMPLES = {
  flight: sample(),
  narrow: sample({ spacing1: 1, spacing2: 1, com1: 132.205, comNext1: 121.785, comNext2: 124.055, squelch1: 1,
    ident: 1, state: 4, tcas: 1 }),
  // The simulator's aeroplane may have no second radios: this is how unit 2 then looks.
  alone: sample({ comThere2: 0, navThere2: 0, adfThere2: 0, state: 1, tcas: 0 }),
  // COM 1, NAV 1, ADF 1 and transponder 1 have failed or have no power
  held: sample({ hold1: 113.7, heldThere1: 1, heldDme1: 21.4 }),
  dead: sample({ comFail1: 1, navFed1: 0, adfFail1: 1, atcFed1: 0 }),
  // The page key and a key of the page menu at once: the page behind it.
  menu: sample({ PGE: 1 }), memory: sample({ PGE: 1, L2: 1, R5: 1 }), traffic: sample({ PGE: 1, L4: 1 }),
  navigation: sample({ PGE: 1, R2: 1 }),
  approach: sample({
    PGE: 1, R2: 1, localizer1: 1, slope1: 1, nav1: 110.3, course1: 2, gsi1: 30, marker: 2, dme1: 5.2,
  }),
  astray: sample({ PGE: 1, R2: 1, failHeading: 1 }),
  units: sample({ PGE: 1, R2: 1, ahrsFail1: 1, navFed1: 0, adfFed1: 0 }),
  silent: sample({ PGE: 1, R3: 1, dauAFail1: 1, dauBFed1: 0 }),
  engine: sample({ PGE: 1, R3: 1, igniting1: 1 }),
  engine2: sample({ PGE: 1, R4: 1, batteryFail1: 1, standbyPitot: 0, vaneFed2: 0, tq1: 104, oilPress2: 38,
    itt1: 810 }), setup: sample({ PGE: 1, R6: 1, ground: 1 }),
};
