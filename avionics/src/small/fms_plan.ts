/** The active flight plan as this unit counts it: a leg to each place still ahead, with its course, length and time. */
import { circle, clamp } from "../kit/numbers.ts";
import { type Fix, type Limit, nearest } from "../kit/route.ts";
import type { Now } from "./fms_sources.ts";

const TURN = Math.PI / 180;
/** Slower than this, in knots, there is no time to a place. */
const MOVES = 40;

/** The way between two places on the earth: true course at the first one, and nautical miles. */
export function leg(from: Fix, to: Fix): { course: number; miles: number } {
  const [a, b, over] = [from.lat * TURN, to.lat * TURN, (to.lon - from.lon) * TURN];
  const across = Math.sin(over) * Math.cos(b);
  const along = Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(over);
  const straight = Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos(over);
  return {
    course: circle(Math.atan2(across, along) / TURN),
    miles: Math.atan2(Math.hypot(across, along), straight) / TURN * 60,
  };
}

export interface Place {
  ident: string;
  /** Of the leg that ends there: magnetic course and miles; undefined for the place behind us. */
  course?: number;
  miles?: number;
  /** From here to there along the plan: miles and seconds. */
  far?: number;
  wait?: number;
  height?: number;
  limit?: Limit;
  speed?: number;
  /** Where its leg stands in the unit's plan, and whether the plan is open before it. */
  leg?: number;
  gap?: boolean;
}

/** What the simulator's GPS says of the active leg, or, for a plan that is on the flight bag only, what follows from
 * where we are. `aside` in miles, to the right positive; undefined without a plan. */
export function activeOf(now: Now) {
  const { route } = now;
  if (now.plan > 0.5) return now;
  if (route.length < 2) return undefined;
  const here = { ident: "", lat: now.lat, lon: now.lon }, moves = now.speed > MOVES;
  const { index, aside } = nearest(route, here, moves ? now.course + now.magvar : undefined);
  return {
    index, aside, next: route[index].ident, previous: route[index - 1].ident, height: 0,
    distance: leg(here, route[index]).miles, track: circle(leg(route[index - 1], route[index]).course - now.magvar),
  };
}

/** The place behind us, the one we fly to and all that follow; empty without a plan. */
export function placesOf(now: Now): Place[] {
  const flown = activeOf(now);
  if (!flown || !(now.route.length > 1 || flown.next)) return [];
  const { route } = now, distance = clamp(flown.distance, 0, 9999);
  // The simulator's number of the active place. If the names do not fit, its own names are right.
  const index = clamp(Math.round(flown.index), 1, Math.max(1, route.length - 1));
  const known = route.length > 1 && (!flown.next || route[index].ident === flown.next);
  const found: Place[] = [{ ...(known && limited(route[index - 1])),
    ident: (known ? route[index - 1].ident : flown.previous) || "-----" }];
  let far = distance;
  const wait = () => now.speed > MOVES ? far / now.speed * 3600 : undefined;
  found.push({
    ident: (known ? route[index].ident : flown.next) || "-----", course: circle(flown.track), miles: distance, far,
    wait: wait(), ...(known && limited(route[index])),
    ...(!(known && route[index].feet) && flown.height > 0 && flown.height < 60000 && { height: flown.height }),
  });
  for (let i = index + 1; known && i < route.length; i++) {
    const { course, miles } = leg(route[i - 1], route[i]);
    far += miles;
    found.push({ ident: route[i].ident, course: circle(course - now.magvar), miles, far, wait: wait(),
      ...limited(route[i]) });
  }
  return found;
}

const limited = ({ feet, limit, speed, gap, leg }: Fix & { leg?: number }) =>
  ({ height: feet, limit, ...(speed && { speed }), ...(gap && { gap }), ...(leg !== undefined && { leg }) });
/** The letter behind a height that a place must be passed above or below: the usual ones, an estimate for this unit. */
export const letterOf = (limit: Limit | undefined): string => limit === "above" ? "A" : limit === "below" ? "B" : "";

/** A time of the day as 1422, from seconds. */
export function clockOf(seconds: number | undefined): string {
  if (seconds === undefined || !(Math.abs(seconds) < 1e7)) return "----";
  const minutes = Math.floor((seconds % 86400 + 86400) % 86400 / 60);
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}${String(minutes % 60).padStart(2, "0")}`;
}
/** A length of time as 01+24. */
export function spanOf(seconds: number | undefined): string {
  if (seconds === undefined || !(seconds >= 0 && seconds < 360000)) return "--+--";
  const minutes = Math.round(seconds / 60);
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}+${String(minutes % 60).padStart(2, "0")}`;
}
/** Flight levels from the transition altitude on. */
export const levelOf = (feet: number | undefined, transition = 18000): string => feet === undefined ? "-----"
  : feet >= transition - 50 ? `FL${String(Math.round(feet / 100)).padStart(3, "0")}` : String(Math.round(feet / 10) * 10);
export const milesOf = (miles: number | undefined): string => miles === undefined ? "---" : miles < 99.95
  ? miles.toFixed(1) : String(Math.round(Math.min(miles, 9999)));
