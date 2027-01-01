/** Which leg is flown, and where the aircraft is on it. */
import { between, circle, clamp } from "../kit/numbers.ts";
import { beyond, course, type Spot } from "../kit/geo.ts";
import type { Plan } from "./fms_base.ts";
import { shown, type Shown } from "./fms_route.ts";
import type { Now } from "./fms_sources.ts";

/** Slower than this, in knots, the track says nothing. As in fms_plan.ts. */
const MOVES = 40;
/** The bank that a turn is planned with is 23 degrees (issue #41, section 5). Its radius in miles is the square of the
 * speed in knots over this: 11.26 times its tangent in feet, 6,076 feet a mile. */
const TURN = 11.26 * Math.tan(23 * Math.PI / 180) * 6076;
/** Turns are not started earlier than for this change of course: estimate. */
const WIDEST = 120;

export interface Steer {
  /** The places of the plan, and which of them is flown to. */
  readonly places: readonly Shown[];
  readonly index: number;
  readonly distance: number;                                // nautical miles
  readonly rest: number;                                    // the same to the end of the plan
  readonly track: number;                                   // magnetic, of the leg where we are
  readonly bearing: number;                                 // magnetic
  readonly along: number;                                   // miles before the place on the leg's course
  readonly aside: number;                                   // miles, to the right of the leg positive
  readonly seconds: number;                                 // to the active place, 0 when that is not known
  readonly needle: number;                                  // like the simulator's GPS CDI NEEDLE, 127 at the end
  /** The place is reached: the next one is flown to. */
  readonly passed: boolean;
}

/** Miles beside the leg for a needle at its end: 2 on the way, 1 within 30 miles of the ends, 0.3 within 10 miles of
 * the destination, where the lamp APRCH lights (AOM volume 2, PDF page 925). The miles are those of area navigation in
 * general: estimate for this unit. */
export const fullScale = (left: number, start: number): number => left <= 10 ? 0.3 : left <= 30 || start <= 30 ? 1 : 2;

/** Miles from the great circle that leaves `from` on `bearing`, to the right of it positive. */
function beside(from: Spot, bearing: number, here: Spot): number {
  const out = course(from, here), far = Math.sin(out.distance / 60 * Math.PI / 180);
  return Math.asin(far * Math.sin(between(bearing, out.bearing) * Math.PI / 180)) * 180 / Math.PI * 60;
}

/** Undefined without two places. `offset`: miles to the right of the plan where the pilot wants to fly.
 * `holds`: we go round the active place. */
export function steer(plan: Plan, now: Now, offset = 0, holds = false): Steer | undefined {
  const places = shown(plan);
  if (places.length < 2) return undefined;
  const found = places.findIndex(one => one.leg >= plan.active), index = clamp(found < 0 ? places.length : found, 1,
    places.length - 1);
  const [from, to, next] = [places[index - 1], places[index], places[index + 1]];
  const here = { lat: now.lat, lon: now.lon }, leg = course(from, to), left = course(here, to);
  // seen from the end of the leg, for there its course is the one that we arrive with
  const inbound = holds && to.hold ? to.hold.course : circle(course(to, from).bearing + 180);
  const off = between(inbound, left.bearing) * Math.PI / 180;
  const along = left.distance * Math.cos(off);
  // off the great circle of the leg, not off the course that it ends with: the two differ on a long leg. Round a
  // pattern it is off its inbound course
  const aside = holds && to.hold ? left.distance * Math.sin(off) * -1 : beside(from, leg.bearing, here);
  const turn = next && !next.gap && !to.hold ? Math.min(WIDEST, Math.abs(between(inbound,
    course(to, next).bearing))) : 0;
  const lead = Math.min(now.speed ** 2 / TURN * Math.tan(turn / 2 * Math.PI / 180), leg.distance / 2);
  const air = !(now.ground > 0.5), moves = now.speed > MOVES;
  let rest = left.distance;
  for (let i = index + 1; i < places.length; i++) rest += course(places[i - 1], places[i]).distance;
  // the great circle turns on its way: its course is told for the place abeam of the aircraft
  const abeam = beyond(from, leg.bearing, clamp(leg.distance - along, 0, leg.distance));
  const track = along > 0.5 && !holds ? course(abeam, to).bearing : inbound;
  const scale = fullScale(rest, course(places[0], here).distance);
  return {
    places, index, distance: left.distance, along, rest, aside, bearing: circle(left.bearing - now.magvar),
    track: circle(track - now.magvar), seconds: moves ? left.distance / now.speed * 3600 : 0,
    // to the right of the leg the needle goes to the left
    needle: clamp((offset - aside) / scale * 127, -127, 127),
    passed: air && moves && (!!next || !!to.hold) && along <= (Math.abs(aside - offset) < 5 ? Math.max(0, lead) : 0),
  };
}
