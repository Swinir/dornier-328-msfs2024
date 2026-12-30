/** Small sums that several screens need. */
export const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));
/** An angle as 0 up to 360. */
export const circle = (angle: number): number => ((angle % 360) + 360) % 360;
/** The short way from one angle to another, -180 to 180. */
export const between = (from: number, to: number): number => circle(to - from + 180) - 180;
/** A heading as it is written: 001 to 360. */
export const heading = (angle: number): string => String(circle(Math.round(angle)) || 360).padStart(3, "0");
export const digits = (value: number, wide: number, places = 0): string => value.toFixed(places).padStart(wide, "0");
export const nearest = (value: number, step: number): number => Math.round(value / step) * step;
/** The marks of a scale that show between two values: every multiple of `step`. */
export function marks(low: number, high: number, step: number): number[] {
  const found = [];
  for (let n = Math.ceil(low / step); n * step <= high; n++) found.push(n * step);
  return found;
}
/** A value that follows another one with a lag of `lag` seconds. */
export const follow = (now: number, wanted: number, seconds: number, lag: number): number =>
  wanted + (now - wanted) * Math.exp(-Math.max(0, seconds) / lag);
/** Blinks: true for the first half of each second. */
export const blink = (clock: number): boolean => clock % 1 < 0.5;
