/** VREF, the approach speed of the flaps set for landing (AOM volume 1, PDF page 279), by weight: for the tablet's
 * landing figures and the flight management unit's speed command. */

/** VREF of flaps 32: 101 kt at 11,000 kg and 109 at 13,200 (data sheet). That it does not get lower is an estimate from
 * the bend in the landing chart. Flaps 20: estimate, so much faster; no source gives both. */
const SLOWEST = 101, FLAPS_20 = 8;

export type Flaps = 20 | 32;
export const vref = (kilos: number, flaps: Flaps): number =>
  Math.round(Math.max(SLOWEST, 109 + (kilos - 13200) * 8 / 2200) + (flaps === 20 ? FLAPS_20 : 0));
