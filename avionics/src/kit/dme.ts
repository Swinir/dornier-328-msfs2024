/** The distance of each DME. It follows the active frequency of its NAV receiver, until the key DME of a radio management
 * unit holds it on a channel of its own (DME HOLD: AOM volume 2, PDF pages 186, 218, 525 and 572).
 *
 * The simulator measures distances by its NAV receivers alone, so a held channel has one more of them: NAV 3 for DME 1
 * and NAV 4 for DME 2, `[RADIOS]` in systems.cfg. L:DO328_DME_HOLD_1 and _2 are the held frequencies in MHz, 0 for none.
 * Every screen reads them, so a hold outlives the unit that asked for it. */
import type { Source, Values } from "./display.ts";
import { type Two, works } from "./health.ts";

const each = (n: Two) => ({
  [`hold${n}`]: [`L:DO328_DME_HOLD_${n}`, "number"], [`heldThere${n}`]: [`NAV HAS DME:${n + 2}`, "bool"],
  [`heldDme${n}`]: [`NAV DME:${n + 2}`, "nautical miles"],
});
export const HOLD = { ...each(1), ...each(2) } as unknown as
  { readonly [K in `${"hold" | "heldThere" | "heldDme"}${Two}`]: readonly [Source[0], "number"] };
export const FREE: Values<typeof HOLD> = { hold1: 0, hold2: 0, heldThere1: 0, heldThere2: 0, heldDme1: 0, heldDme2: 0 };

type Read = Values<typeof HOLD> & { readonly [K in `${"hasDme" | "dme"}${Two}`]: number };

/** Whether DME n is held on a channel. */
export const held = (now: Values<typeof HOLD>, n: Two): boolean => now[`hold${n}`] > 0;
/** Nautical miles that DME n measures, undefined without an answer. `tuned`: its NAV receiver works, whose frequency
 * it follows while it is not held. */
export function measured(now: Read, n: Two, tuned: boolean): number | undefined {
  if (!works(now, "dme", n)) return undefined;
  if (held(now, n)) return now[`heldThere${n}`] > 0.5 ? now[`heldDme${n}`] : undefined;
  return tuned && now[`hasDme${n}`] > 0.5 ? now[`dme${n}`] : undefined;
}

/** The TACAN channel that belongs to a VOR's frequency, as "084X": 17 to 59 up to 112.25 MHz and 70 to 126 from 112.3
 * MHz, Y for the odd half tenths. */
export function channel(mhz: number): string {
  const steps = Math.round((mhz - 108) * 20), tenth = Math.floor(steps / 2);
  return String(tenth + (tenth < 43 ? 17 : 27)).padStart(3, "0") + (steps % 2 ? "Y" : "X");
}
/** The orders that hold DME n on a frequency, or let it go with 0. */
export const holding = (n: Two, mhz: number): [string, string, number][] => [
  [`L:DO328_DME_HOLD_${n}`, "number", mhz],
  ...mhz > 0 ? [[`K:NAV${n + 2}_RADIO_SET_HZ`, "Hz", Math.round(mhz * 1e6)] as [string, string, number]] : [],
];
