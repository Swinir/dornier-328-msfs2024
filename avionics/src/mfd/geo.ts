/** Places on the round earth as places on the flat map. */
import { circle, clamp } from "../kit/numbers.ts";
import { polar } from "../kit/pen.ts";

export interface Spot { readonly lat: number; readonly lon: number }
const TURN = Math.PI / 180;
/** Nautical miles for a degree along a great circle. */
const MILES = 60;

/** The great circle from one place to another: its true bearing at the start and its length in nautical miles. Only
 * sines and cosines of the longitudes' difference are used, so nothing happens at 180 degrees. */
export function course(from: Spot, to: Spot): { bearing: number; distance: number } {
  const [a, b, turn] = [from.lat * TURN, to.lat * TURN, (to.lon - from.lon) * TURN];
  const east = Math.sin(turn) * Math.cos(b);
  const north = Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(turn);
  const ahead = Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos(turn);
  return { bearing: circle(Math.atan2(east, north) / TURN),
    distance: Math.atan2(Math.hypot(east, north), ahead) / TURN * MILES };
}

/** The place at a true bearing and distance from another one. */
export function beyond(from: Spot, bearing: number, distance: number): Spot {
  const [a, way, far] = [from.lat * TURN, bearing * TURN, distance / MILES * TURN];
  const up = clamp(Math.sin(a) * Math.cos(far) + Math.cos(a) * Math.sin(far) * Math.cos(way), -1, 1);
  const turn = Math.atan2(Math.sin(way) * Math.sin(far) * Math.cos(a), Math.cos(far) - Math.sin(a) * up);
  return { lat: Math.asin(up) / TURN, lon: circle(from.lon + turn / TURN + 180) - 180 };
}

/** A map: bearings and distances from its middle are true, as on the tubes. */
export interface Chart {
  readonly middle: Spot;
  readonly x: number;
  readonly y: number;
  readonly up: number;                                      // the true bearing that points to the top
  readonly scale: number;                                   // pixels for a nautical mile
}
export function project({ middle, x, y, up, scale }: Chart, place: Spot): readonly [number, number] {
  const { bearing, distance } = course(middle, place);
  return polar(x, y, bearing - up, distance * scale);
}
