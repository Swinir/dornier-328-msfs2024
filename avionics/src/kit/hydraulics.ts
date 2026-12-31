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
  hydProxi: own("HYD_PROXI_FAILED"),                             // how many of all the switches
  uplockFail: own("GEAR_UPLOCK_FAIL"), skidFail: own("ANTI_SKID_FAIL"), skidInop: own("ANTI_SKID_INOP"),
  levelSwitch: own("PROXI_LEV_FAIL"), lockSwitch: own("PROXI_LOCK_FAIL"), weightSwitch: own("PROXI_WOW_FAIL"),
  bypassSwitch: own("PROXI_BYPASS_FAIL"), switchUnit: own("PROXI_SYS_FAIL"),
  weightWrong: own("WOW_WRONG"), weightLost1: own("WOW_1_INOP"), weightLost2: own("WOW_2_INOP"),
  bypassFail: own("NWS_BYPASS_FAIL"), steeringStart: own("NWS_PWR_UP_FAIL"),
  // left outer, left inner, right inner, right outer: degrees Celsius, degrees more in a minute, and a dead probe
  brakeHeat1: own("BRAKE_HEAT_1"), brakeHeat2: own("BRAKE_HEAT_2"), brakeHeat3: own("BRAKE_HEAT_3"),
  brakeHeat4: own("BRAKE_HEAT_4"), brakeTrend1: own("BRAKE_TREND_1"), brakeTrend2: own("BRAKE_TREND_2"),
  brakeTrend3: own("BRAKE_TREND_3"), brakeTrend4: own("BRAKE_TREND_4"), brakeDead1: own("BRAKE_PROBE_FAIL_1"),
  brakeDead2: own("BRAKE_PROBE_FAIL_2"), brakeDead3: own("BRAKE_PROBE_FAIL_3"), brakeDead4: own("BRAKE_PROBE_FAIL_4"),
  steeringFail: own("NWS_FAIL"), flapFail: own("FLAP_CTRL_FAIL"), flapApart: own("FLAP_ASYM"),
  spoiler1: own("SPOILER_L"), spoiler2: own("SPOILER_R"),        // percent of the way
} as const satisfies Readonly<Record<string, Source>>;

type Told = Readonly<Record<keyof typeof HYDRAULICS, number>>;
const silent: Record<string, number> = {};
for (const key of Object.keys(HYDRAULICS)) silent[key] = 0;
/** Made-up values: the module does not run. */
export const SILENT = silent as Told;
/** Made-up values: it runs and all is well. */
export const HEALTHY: Told = { ...SILENT, systems: 100, hydPsi: 3000, hydBrakePsi: 3000, hydHeat: 60, hydMainRuns: 1,
  brakeHeat1: 20, brakeHeat2: 20, brakeHeat3: 20, brakeHeat4: 20 };

/** Whether the module runs. */
export const told = (now: Pick<Told, "systems">): boolean => now.systems > 0;
/** Whether the aircraft is told that it stands: the switches at the wheels may be wrong. */
export const stands = (now: Pick<Told, "systems" | "weightWrong"> & { readonly ground: number }): boolean =>
  now.ground > 0.5 !== (told(now) && now.weightWrong > 0.5);
/** Degrees Celsius from which a brake is hot and from which it needs a mechanic: AOM volume 2, PDF pages 707 and 714. */
export const HOT = 135, BURNT = 400;
/** A brake as its probe tells it: degrees Celsius, and how many more they would be in a minute (PDF page 714). */
export interface Brake { readonly heat: number; readonly trend: number; readonly dead: boolean }
/** The four: left outer, left inner, right inner, right outer. Where our systems do not run, estimates from the two of
 * the simulator: the inner ones get a little less air and are warmer. */
export function brakes(now: Told & { readonly brake1: number; readonly brake2: number }): readonly Brake[] {
  if (!told(now)) {
    return [now.brake1, now.brake1 * 1.06, now.brake2 * 1.06, now.brake2].map(heat => ({ heat, trend: 0, dead: false }));
  }
  return ([1, 2, 3, 4] as const).map(i => ({ heat: now[`brakeHeat${i}`], trend: now[`brakeTrend${i}`],
    dead: now[`brakeDead${i}`] > 0.5 }));
}
/** Whether a brake is hot, or will be within a minute: PDF pages 707 and 714. */
export const hot = ({ heat, trend, dead }: Brake): boolean => !dead && Math.max(heat, heat + trend) >= HOT;
/** Degrees between the left and the right flaps from which they are locked: PDF page 652 and the quick reference
 * handbook, page 121. PDF page 327 has 3. */
const APART = 3.5;
/** Whether the flaps are locked for that: FLAP ASYM. */
export const flapsApart = (now: Pick<Told, "flapApart">, left: number, right: number): boolean =>
  now.flapApart > 0.5 || Math.abs(left - right) > APART;
