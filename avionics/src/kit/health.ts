/** Which avionics unit works: from its bus and circuit breaker, and from its failure. Buses and breakers are those of
 * the lists in AOM volume 2, PDF pages 288 to 296, and the quick reference handbook, PDF pages 95 to 105. What a screen
 * shows when one of them is gone is in the quick reference handbook, PDF pages 250 to 286.
 *
 * The failures are `L:DO328_FAIL_<NAME>` of systems/core/src/faults.rs. The stall warning reads those of the vanes and
 * the stick shakers too, our flight guidance those of its sensors (systems/core/src/guidance/sensors.rs, which has the
 * same supplies), and a dead radio is dead in the simulator too, by the same buses and breakers
 * (systems/core/src/radios.rs). The simulator's autopilot misses nothing.
 * A screen takes the units that it needs with
 * `units("adc", ...)` into its `sources`, and asks with `works(now, "adc", 1)`. */
import type { Source } from "./display.ts";
import { failed } from "./limiter.ts";

export type Two = 1 | 2;
type Pair = readonly [string, string];
/** The supply of each unit and its failures, unit 1 first. */
const FEEDS = {
  /** Air data computers. */
  adc: ["ESS:A15", "BUS_2:B28"],
  /** Attitude and heading units: each has two supplies and lives on either. */
  ahrsMain: ["NON_ESS_1:WALL_L_F1", "BUS_2:C28"], ahrsAux: ["ESS:A25", "NON_ESS_1:WALL_L_F2"],
  /** The avionics computers: each has a symbol generator, a fault warning computer and a bus controller. */
  iac: ["ESS:A14", "BUS_2:B27"],
  /** The channels A and B of the data acquisition units. */
  dauA: ["ESS:A09", "ESS:A10"], dauB: ["BUS_1:A08", "BUS_2:C27"],
  /** The display controllers: the guidance and display panel's half of each pilot. */
  control: ["ESS:A16", "NON_ESS_2:WALL_R_N3"],
  /** The first radio altimeter has two breakers. */
  radar: ["ESS:B18 NON_ESS_1:WALL_L_G9", "NON_ESS_2:WALL_R_P5"],
  nav: ["ESS:B20", "NON_ESS_2:WALL_R_P1"], dme: ["ESS:B21", "NON_ESS_2:WALL_R_P2"],
  adf: ["BUS_1:B02", "NON_ESS_2:WALL_R_P3"], atc: ["ESS:B22", "NON_ESS_2:WALL_R_O2"],
  /** COM 1 also by the button COM 1 HOT: PDF page 188. */
  com: ["ESS:B23 COM1_HOT", "BUS_1:B01"], tone: ["ESS:A17", "NON_ESS_2:WALL_R_N2"],
  rmu: ["BUS_1:A07 ESS:A23", "BUS_2:REAR_U1 ESS:A24"], vane: ["ESS:A19", "NON_ESS_2:WALL_R_N5"],
} as const satisfies Readonly<Record<string, Pair>>;
const FAULTS = {
  adc: ["ADC_1", "ADC_2"], ahrs: ["AHRS_1", "AHRS_2"], iac: ["IAC_1", "IAC_2"], sg: ["SG_1", "SG_2"],
  fwc: ["FWC_1", "FWC_2"], dauA: ["DAU_1A", "DAU_2A"], dauB: ["DAU_1B", "DAU_2B"],
  control: ["DISP_CTRL_1", "DISP_CTRL_2"], radar: ["RAD_ALT_1", "RAD_ALT_2"],
  /** The vanes for the angle of attack, and the stick shakers. */
  vane: ["AOA_LH", "AOA_RH"], shaker: ["SHAKER_LH", "SHAKER_RH"],
  com: ["COM_1", "COM_2"], nav: ["NAV_1", "NAV_2"], dme: ["DME_1", "DME_2"], adf: ["ADF_1", "ADF_2"],
  atc: ["ATC_1", "ATC_2"], rmu: ["RMU_1", "RMU_2"],
  /** These still answer, but wrongly. */
  adcWrong: ["ADC_WRONG_1", "ADC_WRONG_2"], ahrsWrong: ["AHRS_WRONG_1", "AHRS_WRONG_2"],
  radarWrong: ["RAD_ALT_WRONG_1", "RAD_ALT_WRONG_2"], navWrong: ["NAV_WRONG_1", "NAV_WRONG_2"],
  /** The two sensors of the air temperature probe, one for each air data computer. */
  probe: ["TAT_PROBE_1", "TAT_PROBE_2"],
  /** The channels of a data acquisition unit disagree: on an engine, on its fuel. */
  engineApart: ["DAU_DIFF_ENG_LH", "DAU_DIFF_ENG_RH"], fuelApart: ["DAU_DIFF_FUEL_LH", "DAU_DIFF_FUEL_RH"],
} as const satisfies Readonly<Record<string, Pair>>;
export type Feed = keyof typeof FEEDS;
export type Fault = keyof typeof FAULTS;
export type Unit = Feed | Fault;

type Keys<U extends Unit> = `${Extract<U, Feed>}Fed${Two}` | `${Extract<U, Fault>}Fail${Two}`;
/** The sources of some units: adcFed1 is its supply, adcFail1 its failure. */
export function units<U extends Unit>(...names: readonly U[]):
  { readonly [K in Keys<U>]: readonly [string, "number"] } {
  const found: Record<string, Source> = {};
  for (const name of names) {
    for (const i of [0, 1]) {
      if (name in FEEDS) found[`${name}Fed${i + 1}`] = [FEEDS[name as Feed][i], "supply"];
      if (name in FAULTS) found[`${name}Fail${i + 1}`] = [`L:DO328_FAIL_${FAULTS[name as Fault][i]}`, "number"];
    }
  }
  return found as { readonly [K in Keys<U>]: readonly [string, "number"] };
}
/** Made-up values: all of these units work. */
export function working<U extends Unit>(...names: readonly U[]): Readonly<Record<Keys<U>, number>> {
  const found: Record<string, number> = {};
  for (const key of Object.keys(units(...names))) found[key] = key.includes("Fed") ? 1 : 0;
  return found as Record<Keys<U>, number>;
}

/** The reversionary control panel: its knobs, 0 for unit 1, 1 for NORM and 2 for unit 2, and its failure. */
export const REVERSION = {
  sourceAtt: ["L:DO328_SOURCE_ATT_HDG", "number"], sourceAdc: ["L:DO328_SOURCE_ADC", "number"],
  sourceSg: ["L:DO328_SOURCE_SG", "number"], sourceDau: ["L:DO328_SOURCE_DAU", "number"],
  reversionFail: ["L:DO328_FAIL_REV_CTRL", "number"],
} as const satisfies Readonly<Record<string, Source>>;
export const NORMAL = { sourceAtt: 1, sourceAdc: 1, sourceSg: 1, sourceDau: 1, reversionFail: 0 } as const;
type Knob = "sourceAtt" | "sourceAdc" | "sourceSg" | "sourceDau";

/** The values of a screen. */
type Now = object;
const value = (now: Now, key: string): number => Number((now as Readonly<Record<string, unknown>>)[key] ?? NaN);

/** Whether a unit has power and has not failed. A part that a screen does not read counts as whole. */
export const works = (now: Now, unit: Unit, n: Two): boolean =>
  !(value(now, `${unit}Fed${n}`) < 0.5) && !failed(value(now, `${unit}Fail${n}`));
/** An attitude and heading unit. */
export const attitude = (now: Now, n: Two): boolean =>
  (works(now, "ahrsMain", n) || works(now, "ahrsAux", n)) && works(now, "ahrs", n);
/** A symbol generator and a fault warning computer live in the avionics computer of their side. */
export const generator = (now: Now, n: Two): boolean => works(now, "iac", n) && works(now, "sg", n);
export const warner = (now: Now, n: Two): boolean => works(now, "iac", n) && works(now, "fwc", n);

/** Whether any sensor still gives the air temperature. */
export const tempered = (now: Now): boolean => works(now, "probe", 1) || works(now, "probe", 2);

/** Where a knob of the reversionary panel stands. A panel that has failed leaves all on NORM (handbook, page 269). */
export const turned = (now: Now, knob: Knob): 0 | 1 | 2 => {
  const at = value(now, knob);
  return failed(value(now, "reversionFail")) ? 1 : at < 0.5 ? 0 : at > 1.5 ? 2 : 1;
};
/** Which of two units a source knob gives this side: 0 is unit 1, 2 is unit 2, between them each side has its own. */
export const unit = (knob: number, side: number): Two => knob < 0.5 ? 1 : knob > 1.5 ? 2 : side === 2 ? 2 : 1;

/** The channel that data acquisition unit n gives its data by: A, but B where the knob asks for it. 1B moves only the
 * first unit, 2B only the second: AOM volume 2, PDF page 510. */
export const channel = (now: Now, n: Two): "dauA" | "dauB" =>
  turned(now, "sourceDau") === (n === 1 ? 0 : 2) ? "dauB" : "dauA";
/** Whether the data of unit n arrive: 1 has the left engine, 2 the right one, both together all the rest. */
export const acquired = (now: Now, n: Two): boolean => works(now, channel(now, n), n);
