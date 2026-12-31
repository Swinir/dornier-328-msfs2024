/** The comparison monitor: each data acquisition unit has two channels, A and B, and an amber ? stands at a value on
 * which they disagree. AOM volume 2, PDF pages 625, 626 and 648. The simulator has one value of each kind: channel B
 * says the same as A until a failure adds something to it. */
import { channel, type Two, works } from "../kit/health.ts";
import { failed } from "../kit/limiter.ts";
import type { Seen } from "./sources.ts";

/** By how much the channels may differ: percent, degrees, psi, pounds. No manual of ours has ITT and fuel: estimate. */
export const LIMITS = { tq: 10, np: 6, itt: 50, nh: 6, oilHeat: 40, oilPress: 8, fuel: 100, trim: 0.5 } as const;
/** What a failure adds to channel B. Estimates: a little beyond the limits. */
const MORE = { tq: 13, np: 8, itt: 70, nh: 8, oilHeat: 48, oilPress: 11, fuel: 160, trim: 1 } as const;
/** The seconds that they must disagree, how long the ? blinks after them, and its beat: page 625. */
const WAIT = 1, BLINKS = 5, BEAT = 1.5, LIT = 1;
const ENGINE = ["tq", "np", "itt", "nh", "oilHeat", "oilPress"] as const;
export type Compared = typeof ENGINE[number] | "fuel";

type Sums = Readonly<Record<Compared, number>>;
/** Which values of two channels disagree. */
export function compared(a: Sums, b: Sums): readonly Compared[] {
  return ([...ENGINE, "fuel"] as const).filter(key => Math.abs(a[key] - b[key]) > LIMITS[key]);
}
export const trimsApart = (a: number, b: number): boolean => Math.abs(a - b) > LIMITS.trim;

function channelA(seen: Seen, n: Two): Sums {
  const found: Partial<Record<Compared, number>> = { fuel: seen[`fuel${n}`] };
  for (const key of ENGINE) found[key] = seen[`${key}${n}`];
  return found as Sums;
}
/** What channel B of unit n says. */
function channelB(seen: Seen, n: Two): Sums {
  const a = channelA(seen, n), found: Partial<Record<Compared, number>> = {};
  const engine = failed(seen[`engineApartFail${n}`]), fuel = failed(seen[`fuelApartFail${n}`]);
  for (const key of ENGINE) found[key] = a[key] + (engine ? MORE[key] : 0);
  found.fuel = a.fuel + (fuel ? MORE.fuel : 0);
  return found as Sums;
}

/** What unit n has to say: `values` are those of the channel in use, `marks` the ones on which its channels disagree.
 * With one channel gone there is nothing to compare. */
export function unitOf(seen: Seen, n: Two) {
  const b = channelB(seen, n), both = works(seen, "dauA", n) && works(seen, "dauB", n);
  const marks = both ? compared(channelA(seen, n), b) : [];
  return { values: channel(seen, n) === "dauB" ? b : channelA(seen, n), marks,
    engine: marks.some(key => key !== "fuel"), fuel: marks.includes("fuel") };
}
export type Differs = ReturnType<typeof unitOf>;

/** Whether the channels disagree on the elevator trim, `degrees` by channel A. */
export const trimOf = (seen: Seen, degrees: number): boolean =>
  ([1, 2] as const).every(n => works(seen, "dauA", n) && works(seen, "dauB", n))
  && trimsApart(degrees, degrees + (failed(seen.trimApart) ? MORE.trim : 0));

/** How long each ? has been there. */
export class Marks {
  private readonly since = new Map<string, number>();

  /** Whether the ? called `name` is lit. */
  lit(name: string, there: boolean, seconds: number): boolean {
    const gone = there ? (this.since.get(name) ?? 0) + seconds : 0, shown = gone - WAIT;
    this.since.set(name, gone);
    return shown > 0 && (shown > BLINKS || shown % BEAT < LIT);
  }
}
