/** When two units of a kind disagree, and what a unit says that a failure has made wrong. The simulator has one set of
 * values: unit 1 and unit 2 say the same until a failure adds something to one of them. The limits are those of AOM
 * volume 2, PDF page 548. How wrong a failed unit is, is an estimate: a little beyond the limit. */
import { type Two, works } from "./health.ts";
import { between } from "./numbers.ts";

/** Degrees, knots, feet and dots by which two units may differ; heights over the ground by 10 ft and an eighth. */
export const LIMITS = { pitch: 5, bank: 6, heading: 10, speed: 20, altitude: 200, lateral: 1 / 2, slope: 2 / 3,
  height: 10, share: 1 / 8 } as const;
/** What a wrong unit adds. The height grows by a part too, as its limit does. */
export const WRONG = { pitch: 7, bank: 4, heading: 15, speed: 28, altitude: 320, lateral: 0.8, slope: 1, height: 20,
  part: 0.3 } as const;

/** What a pilot's screen shows. Undefined is what it does not show, or what comes from no unit. */
export interface Shown { readonly pitch?: number; readonly bank?: number; readonly heading?: number;
  readonly speed?: number; readonly altitude?: number; readonly lateral?: number; readonly slope?: number;
  readonly height?: number }
const far = (one: number | undefined, other: number | undefined, limit: number): boolean =>
  one !== undefined && other !== undefined && Math.abs(one - other) > limit;

/** Two radio heights that do not belong together. */
export const heightsApart = (one: number, other: number): boolean =>
  Math.abs(one - other) > LIMITS.height + (one + other) / 2 * LIMITS.share;

/** Which of the values disagree, by the names that the flight display gives them. */
export function apart(one: Shown, other: Shown) {
  const turned = one.heading === undefined || other.heading === undefined ? 0 : between(one.heading, other.heading);
  return {
    ATT: far(one.pitch, other.pitch, LIMITS.pitch) || far(one.bank, other.bank, LIMITS.bank),
    HDG: Math.abs(turned) > LIMITS.heading,
    IAS: far(one.speed, other.speed, LIMITS.speed), ALT: far(one.altitude, other.altitude, LIMITS.altitude),
    LOC: far(one.lateral, other.lateral, LIMITS.lateral), GS: far(one.slope, other.slope, LIMITS.slope),
    RA: one.height !== undefined && other.height !== undefined && heightsApart(one.height, other.height),
  };
}
export type Apart = ReturnType<typeof apart>;

/** The height over the ground that radio altimeter n measures. */
export const measured = (now: object, n: Two, feet: number): number =>
  works(now, "radarWrong", n) ? feet : Math.max(0, feet) * (1 + WRONG.part) + WRONG.height;
/** They measure up to 2,500 ft: AOM volume 2, PDF page 861. */
export const altimetersApart = (now: object, feet: number): boolean => feet <= 2500
  && works(now, "radar", 1) && works(now, "radar", 2) && heightsApart(measured(now, 1, feet), measured(now, 2, feet));
