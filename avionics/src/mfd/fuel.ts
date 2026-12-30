/** Fuel sums that the menu and the fuel page share, in kilograms. */
import { clamp } from "../kit/numbers.ts";
import { on, type Now } from "./sources.ts";

/** What fits into each tank of one wing: outermost, then towards the fuselage. data/do328-110.json has the total. The
 * split is an estimate from the figures of the page, AOM volume 2, PDF page 593. */
export const TANKS = { feeder: 85, outer: 633, inner: 990 } as const;

/** Burnt since the engine's start or since RESET USED. */
export function used(now: Now, which: 1 | 2): number {
  const burnt = now[`used${which}`], from = now[`usedFrom${which}`];
  return Math.max(0, from <= burnt ? burnt - from : burnt);  // a new start counts from zero again
}

/** What is left of the figure set with LMAN or RMAN. The variable holds the figure plus what was burnt by then. */
export function left(now: Now, which: 1 | 2): number | undefined {
  const counted = now[`counted${which}`];
  return counted > 0 ? Math.round(clamp(counted - now[`used${which}`], 0, 9999)) : undefined;
}

/** The fuel of one side as the pages show it: measured, or counted down after ACTUAL CALC. */
export const quantity = (now: Now, which: 1 | 2): number | undefined =>
  on(now.calculated) ? left(now, which) : now[`fuel${which}`];

/** Fuel runs from the inner tank to the outer one and on to the feeder, so the feeder is the last to empty. */
export function split(kilograms: number) {
  const feeder = clamp(kilograms, 0, TANKS.feeder), outer = clamp(kilograms - feeder, 0, TANKS.outer);
  return { feeder, outer, inner: Math.max(0, kilograms - feeder - outer) };
}
