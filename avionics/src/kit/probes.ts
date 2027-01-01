/** Blocked pitot probes and static ports: what systems/sim/src/probes.rs writes about each. The first probe is air data
 * computer 1's, the second 2's, the third the standby instrument's. */
import type { Source } from "./display.ts";

export type Which = 1 | 2 | 3;
type Keys = `probe${"Blocked" | "Ias" | "Mach" | "Off"}${Which}`;
const SIDES = ["LH", "RH", "STBY"] as const, WHAT = [["Blocked", "BLOCKED"], ["Ias", "IAS"], ["Mach", "MACH"],
  ["Off", "OFF"]] as const;

const sources = {} as Record<Keys, Source>, open = {} as Record<Keys, number>;
for (let i = 0; i < SIDES.length; i++) {
  for (const [key, name] of WHAT) {
    const at = `probe${key}${(i + 1) as Which}` as const;
    sources[at] = [`L:DO328_ADS_${SIDES[i]}_${name}`, "number"];
    open[at] = 0;
  }
}
/** For a screen's `sources`. */
export const PROBES = sources as Readonly<Record<Keys, readonly [string, "number"]>>;
/** Made-up values: all of them are open. */
export const OPEN: Readonly<Record<Keys, number>> = open;

/** What a blocked one shows: knots, Mach, and the feet to add to the altitude. `still`: its static port is the
 * blocked one, so its vertical speed shows nothing. Undefined while it is open. */
export function probed(now: Readonly<Record<Keys, number>>, which: Which):
  { ias: number; mach: number; off: number; still: boolean } | undefined {
  const blocked = now[`probeBlocked${which}`];
  if (!(blocked > 0.5)) return undefined;
  return { ias: now[`probeIas${which}`], mach: now[`probeMach${which}`], off: now[`probeOff${which}`],
    still: blocked > 1.5 };
}
