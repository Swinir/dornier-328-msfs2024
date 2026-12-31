/** Flying beside the plan. The rules are those of Honeywell's manual of the same family (PDF pages 8-3 and 8-4); how it
 * is typed, L or R and miles, too. The most that may be typed is an estimate. */
import { between } from "../kit/numbers.ts";
import { course } from "../kit/geo.ts";
import type { Plan } from "./fms_base.ts";
import type { Said } from "./fms_page.ts";
import type { Now } from "./fms_sources.ts";
import type { Steer } from "./fms_steer.ts";

const MOST = 30;
/** Miles from the origin and from the destination within which there is none, and the sharpest turn that keeps it. */
const START = 10, END = 25, TURN = 90;

/** Whether an offset may be flown now: on the way, away from both ends, and with no sharp turn at the next place. */
export function check(plan: Plan, found: Steer | undefined, now: Now): boolean {
  if (!found || now.ground > 0.5) return false;
  const { places, index } = found, [from, to, next] = [places[index - 1], places[index], places[index + 1]];
  if (!["enroute", "destination"].includes(plan.legs[to.leg]?.part) || to.gap) return false;
  if (course(places[0], now).distance < START || found.rest < END) return false;
  return !next || found.distance > 2 || Math.abs(between(course(from, to).bearing, course(to, next).bearing)) <= TURN;
}

export const offsetOf = (miles: number): string => miles ? `${miles < 0 ? "L" : "R"}${Math.abs(miles).toFixed(1)}` : "";

export class Offset {
  /** To the right positive, 0 for none. */
  miles = 0;

  enter(entry: string, plan: Plan, found: Steer | undefined, now: Now): Said {
    const parts = /^([LR])(\d{1,2}(?:\.\d)?)$/.exec(entry), miles = Number(parts?.[2]);
    if (!parts || !(miles > 0) || miles > MOST) return Promise.resolve("INVALID ENTRY");
    if (!check(plan, found, now)) return Promise.resolve("UNABLE OFFSET");
    this.miles = parts[1] === "L" ? -miles : miles;
    return Promise.resolve(undefined);
  }
}
