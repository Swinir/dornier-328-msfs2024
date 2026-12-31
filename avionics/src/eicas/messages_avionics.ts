/** The messages of the avionics, and what they read; see cautions.ts. Which unit works is worked out in kit/health.ts.
 * AOM volume 2 names them on PDF pages 655, 656 and 671 to 673 and has no table of the phases that hold them back: 2
 * and 3 for those is an estimate, but for the radios (page 190). A unit that has no power because its bus is dead
 * is not told: holds.ts. */
import type { Source } from "../kit/display.ts";
import { attitude, generator, NORMAL, REVERSION, type Two, type Unit, units, warner, working, works }
  from "../kit/health.ts";
import { failed } from "../kit/limiter.ts";
import { FAILS } from "../kit/traffic.ts";
import { on, type Message } from "./message.ts";
import { altimetersApart } from "../kit/apart.ts";

const NEEDED = ["adc", "ahrsMain", "ahrsAux", "ahrs", "iac", "sg", "fwc", "dauA", "dauB", "control", "radar", "nav",
  "dme", "adf", "atc", "com", "tone", "rmu", "radarWrong", "engineApart", "fuelApart", "probe"] as const satisfies
  readonly Unit[];
const own = (name: string): Source => [`L:DO328_${name}`, "number"], feed = (name: string): Source => [name, "supply"];
export const AVIONICS = {
  ...units(...NEEDED), ...REVERSION, trimApart: own("FAIL_DAU_DIFF_TRIM"),
  airApart: own("FAIL_DAU_DIFF_AIR"), warningsApart: own("FAIL_FWC_DIFF"),
  // the big screens from left to right; without the supply a screen does not answer the avionics computers
  glass1: feed("ESS:A11 DISPLAY:A11"), glass2: feed("ESS:A12 DISPLAY:A12"), glass3: feed("ESS:A13 DISPLAY:A13"),
  glass4: feed("BUS_2:A28 DISPLAY:A28"), glass5: feed("BUS_2:A27 DISPLAY:A27"),
  managerFed: feed("BUS_1:B04"), recorderFed: feed("INV_BUS_2:REAR_T5"),
  trafficState: own("TCAS_STATE"),
  staticTest1: own("TEST_MADC_1"), staticTest2: own("TEST_MADC_2"),                     // 0 SSEC DISABLE, 1 NORM
} as const satisfies Readonly<Record<string, Source>>;
/** Made-up values: all of it works. */
export const WHOLE: Readonly<Record<keyof typeof AVIONICS, number>> = {
  ...working(...NEEDED), ...NORMAL, trimApart: 0, airApart: 0, warningsApart: 0, glass1: 1, glass2: 1, glass3: 1, glass4: 1,
  glass5: 1, managerFed: 1, recorderFed: 1, trafficState: 2, staticTest1: 1, staticTest2: 1,
};

type When = Message["when"];
const nth = (i: 0 | 1): Two => i ? 2 : 1;
/** A numbered message while its unit does not work. */
const without = (unit: Unit): When => (plane, _one, _other, i) => !works(plane, unit, nth(i));
const glass = (n: 1 | 2 | 3 | 4 | 5): Message =>
  ({ words: `CHECK DU ${n}`, held: "23", page: 648, when: plane => !on(plane[`glass${n}`]) });

export const AVIONICS_CAUTIONS: readonly Message[] = [
  { words: "ADC # FAIL", each: "12", held: "23", page: 655, when: without("adc") },
  { words: "AHRS # FAIL", each: "12", held: "23", page: 655,
    when: (plane, _one, _other, i) => !attitude(plane, nth(i)) },
  // on one supply alone: quick reference handbook, PDF page 277
  { words: "AHRS # ON AUX", each: "12", held: "23", page: 655,
    when: (plane, _one, _other, i) => attitude(plane, nth(i)) && !works(plane, "ahrsMain", nth(i)) },
  { words: "AHRS # NO AUX", each: "12", held: "23", page: 655,
    when: (plane, _one, _other, i) => attitude(plane, nth(i)) && !works(plane, "ahrsAux", nth(i)) },
  { words: "BUS CTRL # FAIL", each: "12", held: "23", page: 648, when: without("iac") },
  { words: "FWC # FAIL", each: "12", held: "23", page: 656, when: (plane, _one, _other, i) => !warner(plane, nth(i)) },
  { words: "SG # FAIL", each: "12", held: "23", page: 656,
    when: (plane, _one, _other, i) => !generator(plane, nth(i)) },
  glass(1), glass(2), glass(3), glass(4), glass(5),
  { words: "DAU #A FAIL", each: "12", held: "23", page: 656, when: without("dauA") },
  { words: "DAU #B FAIL", each: "12", held: "23", page: 656, when: without("dauB") },
  { words: "RAD ALT 1-2 FAIL", held: "23", page: 656,
    when: plane => !works(plane, "radar", 1) && !works(plane, "radar", 2) },
  { words: "REV CTRL FAIL", held: "23", page: 656, when: plane => failed(plane.reversionFail) },
  { words: "RMU # FAIL", each: "12", held: "23", page: 190, when: without("rmu") },
  { words: "FDR FAIL", held: "23", page: 656, when: plane => !on(plane.recorderFed) },
  { words: "TCAS FAIL", held: "23", page: 656, when: plane => Math.round(plane.trafficState) === FAILS },
  { words: "# AOA FAIL", each: "LR", held: "23", page: 656, when: without("vane") },
  // the switches count on the ground only: page 821
  { words: "SSEC # DISABLED", each: "12", held: "23", page: 656,
    when: (plane, _one, _other, i) => on(plane.ground) && !on(plane[`staticTest${nth(i)}`]) },
  // two sources disagree: monitor.ts and kit/apart.ts
  { words: "MISCMP-RAD ALT", held: "23", page: 656, wait: 1, when: plane => altimetersApart(plane, plane.height) },
  { words: "MISCMP-ENGINE", held: "", page: 648, wait: 1, when: ({ differs }) => differs.some(one => one.engine) },
  { words: "MISCMP-FUEL", held: "23", page: 376, wait: 1, when: ({ differs }) => differs.some(one => one.fuel) },
  { words: "MISCMP-TRIM", held: "23", page: 328, wait: 1, when: plane => plane.trimDiffers },
  // with one channel gone nothing is compared
  { words: "MISCMP-CPCS/OXY", held: "23", page: 933, wait: 1,
    when: plane => failed(plane.airApart)
      && ([1, 2] as const).every(n => works(plane, "dauA", n) && works(plane, "dauB", n)) },
  { words: "TAT PROBE # FAIL", each: "12", held: "12", page: 431, when: without("probe") },
];

export const AVIONICS_ADVISORIES: readonly Message[] = [
  { words: "ADF # INOP", each: "12", held: "23", page: 671, when: without("adf") },
  { words: "AHRS # BASIC", each: "12", held: "23", page: 671,              // no true airspeed from its own computer
    when: (plane, _one, _other, i) => attitude(plane, nth(i)) && !works(plane, "adc", nth(i)) },
  { words: "ATC # INOP", each: "12", held: "23", page: 671, when: without("atc") },
  { words: "CAT 2 RAD ALT", held: "23", page: 671,
    when: plane => !works(plane, "radar", 1) && !works(plane, "radar", 2) },
  { words: "DISP CTRL # INOP", each: "12", held: "23", page: 671, when: without("control") },
  { words: "DME # INOP", each: "12", held: "23", page: 671, when: without("dme") },
  { words: "FMS CDU INOP", held: "23", page: 672, when: plane => !on(plane.managerFed) },
  // it hangs on the first avionics computer: quick reference handbook, PDF page 255
  { words: "FMS INOP", held: "23", page: 672, when: plane => !works(plane, "iac", 1) },
  // with both gone the amber one takes its place
  { words: "RAD ALT # INOP", each: "12", held: "23", page: 672,
    when: (plane, _one, _other, i) => !works(plane, "radar", nth(i)) && works(plane, "radar", nth(i ? 0 : 1)) },
  { words: "TONE GEN # INOP", each: "12", held: "23", page: 672, when: without("tone") },
  { words: "VHF COM # INOP", each: "12", held: "123", page: 190, when: without("com") },
  { words: "VOR/LOC # INOP", each: "12", held: "23", page: 672, when: without("nav") },
];
