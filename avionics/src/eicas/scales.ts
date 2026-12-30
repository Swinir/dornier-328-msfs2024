/** Where the values of the round gauges stand: angles clockwise from the top. The limit is always at nine o'clock and
 * the scale goes a little further when it is exceeded. AOM volume 2, PDF pages 627 to 633. */
import { clamp } from "../kit/numbers.ts";

export type Scale = readonly (readonly [value: number, angle: number])[];

export const TORQUE: Scale = [[0, 0], [100, 270], [120, 297]];
export const PROPELLER: Scale = [[0, 0], [26.9, 27], [46.2, 45], [102.5, 270], [110, 285]];
export const HEAT: Scale = [[0, 0], [800, 270], [850, 283], [950, 317]];
/** The mark at 64 % is at 62 degrees on photos: an estimate. */
export const GENERATOR: Scale = [[0, 0], [64, 62], [102.7, 270], [110, 288]];

/** The place of a value, straight between the known ones; outside them the pointer parks at the end. */
export function angle(scale: Scale, value: number): number {
  const seen = clamp(value, scale[0][0], scale[scale.length - 1][0]);
  const next = Math.max(1, scale.findIndex(([known]) => known >= seen));
  const [low, from] = scale[next - 1], [high, to] = scale[next];
  return from + (seen - low) / (high - low) * (to - from);
}
