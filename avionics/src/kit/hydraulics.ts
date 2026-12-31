/** What the hydraulics tell: systems/sim/src/hydraulics/results.rs. While that module does not run, `systems` is 0 and
 * the screens estimate from the switches. */
import type { Source } from "./display.ts";

const own = (name: string): Source => [`L:DO328_${name}`, "number"];

export const HYDRAULICS = {
  systems: own("SYSTEMS_STEPS"),
  hydPsi: own("HYD_PSI"), hydBrakePsi: own("HYD_BRAKE_PSI"), hydHeat: own("HYD_HEAT"),
  hydMainRuns: own("HYD_MAIN_RUNS"),
  hydStandbyRuns: own("HYD_STBY_RUNS"),                          // 0 no, 1 on demand, 2 by hand or ROLL, 3 low level
  hydRollOnly: own("HYD_ROLL_ONLY"), hydAccuLow: own("HYD_ACCU_LOW"), hydCover: own("HYD_COVER_OPEN"),
  hydAuxFail: own("HYD_AUX_QTY_FAIL"), hydAuxLow: own("HYD_AUX_QTY_LOW"), hydQtyFail: own("HYD_MAIN_QTY_FAIL"),
  hydQtyLow: own("HYD_MAIN_QTY_LOW"), hydPumpFail: own("HYD_MAIN_PMP_FAIL"), hydPumpInop: own("HYD_MAIN_PMP_INOP"),
  hydHigh: own("HYD_PRSS_HIGH"), hydLow: own("HYD_PRSS_LOW"), hydStandbyFail: own("HYD_STBY_FAIL"),
  hydStandbyOff: own("HYD_STBY_OFF"), hydBrakesLow: own("HYD_BRAKES_LOW"),
  hydProxi: own("HYD_PROXI_FAILED"),                             // how many of the switches A, B and C
  uplockFail: own("GEAR_UPLOCK_FAIL"), skidFail: own("ANTI_SKID_FAIL"), skidInop: own("ANTI_SKID_INOP"),
  steeringFail: own("NWS_FAIL"), flapFail: own("FLAP_CTRL_FAIL"), flapApart: own("FLAP_ASYM"),
  spoiler1: own("SPOILER_L"), spoiler2: own("SPOILER_R"),        // percent of the way
} as const satisfies Readonly<Record<string, Source>>;

type Told = Readonly<Record<keyof typeof HYDRAULICS, number>>;
const silent: Record<string, number> = {};
for (const key of Object.keys(HYDRAULICS)) silent[key] = 0;
/** Made-up values: the module does not run. */
export const SILENT = silent as Told;
/** Made-up values: it runs and all is well. */
export const HEALTHY: Told = { ...SILENT, systems: 100, hydPsi: 3000, hydBrakePsi: 3000, hydHeat: 60, hydMainRuns: 1 };

/** Whether the module runs. */
export const told = (now: Pick<Told, "systems">): boolean => now.systems > 0;
/** Degrees Celsius from which a brake is hot and from which it needs a mechanic: AOM volume 2, PDF pages 707 and 725. */
export const HOT = 135, BURNT = 400;
/** Degrees between the left and the right flaps from which they are locked: PDF page 652 and the quick reference
 * handbook, page 121. PDF page 327 has 3. */
const APART = 3.5;
/** Whether the flaps are locked for that: FLAP ASYM. */
export const flapsApart = (now: Pick<Told, "flapApart">, left: number, right: number): boolean =>
  now.flapApart > 0.5 || Math.abs(left - right) > APART;
