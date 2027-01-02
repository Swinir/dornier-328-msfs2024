/** How a plan changes: every entry of the pilot makes a new one from the old one. Nothing here knows the simulator.
 *
 * Forms of entries: issue #41, section 4. Where the parts of a plan do not meet stays a gap, which DEL closes, or a
 * place that is put on its line. A place that comes again farther on in the plan takes the way between with it: that
 * rule is an estimate. */
import { type Fix, nearest } from "../kit/route.ts";
import type { Spot } from "../kit/geo.ts";
import { type Chosen, EMPTY, type Leg, type Part, PARTS, type Plan, Refused, type Runway, same } from "./fms_base.ts";

/** Places of one plan: AOM volume 2, PDF page 916. */
export const MOST = 100;
const order = (leg: Leg | undefined): number => leg ? PARTS.indexOf(leg.part) : 0;
const flown = (leg: Leg | undefined): boolean => !!leg?.at && leg.part !== "missed";

/** The plan with other legs. The place behind the aircraft stays behind it, so the leg after it is flown; when it went
 * too, the first of the old legs that is still there. */
function renew(plan: Plan, legs: readonly Leg[], more: Partial<Plan> = {}): Plan {
  if (legs.filter(leg => leg.at).length > MOST) throw new Refused("FLIGHT PLAN FULL");
  let from = -1;
  for (let i = Math.min(plan.active, plan.legs.length) - 1; i >= 0 && from < 0; i--) {
    if (flown(plan.legs[i])) from = legs.indexOf(plan.legs[i]);
  }
  let active = from + 1;
  if (from < 0) active = Math.max(1, legs.findIndex(leg => plan.legs.indexOf(leg) >= plan.active));
  while (active < legs.length && !flown(legs[active])) active++;
  return { ...plan, ...more, legs, active: Math.max(1, Math.min(active, Math.max(1, last(legs)))) };
}
/** The last leg that is flown. */
function last(legs: readonly Leg[]): number {
  let found = legs.length - 1;
  while (found > 0 && !flown(legs[found])) found--;
  return found;
}
export const only = (plan: Plan, ...parts: Part[]): Leg[] => plan.legs.filter(leg => parts.includes(leg.part));

/** A plan is closed when its last place is the destination: only then its length and time are known. */
export const closed = (plan: Plan): boolean => only(plan, "arrival", "approach", "destination").length > 0;

/** Puts parts one after the other. Where two of them have a place in common the way between is left out; where they
 * have none and `gaps` is set they stay apart. The airport itself meets everything. */
export function join(parts: readonly (readonly Leg[])[], gaps: boolean): Leg[] {
  let whole: Leg[] = [];
  for (const part of parts) {
    const first = part.findIndex(leg => leg.at), before = whole[last(whole)];
    if (first < 0 || !before) { whole.push(...part); continue; }
    if (part[0].gap) { whole.push(...part); continue; }
    const later = part.reduce((found, leg, i) => same(before, leg) ? i : found, -1);
    const earlier = whole.findIndex(leg => same(leg, part[first]));
    if (later >= 0) whole.push(...part.slice(later + 1));
    else if (earlier > 0) whole = [...whole.slice(0, earlier), ...part];
    else {
      const loose = gaps && order(before) > 0 && part[first].part !== "destination";
      whole.push(...(loose ? [{ part: part[first].part, ident: "", gap: true }] : []), ...part);
    }
  }
  return whole;
}

/** The airport at the start, for a plan on the ground. What led away from another one goes. */
export function setOrigin(plan: Plan, leg: Leg, takeoff?: Runway): Plan {
  const rest = plan.legs.filter(one => order(one) > 1);
  if (rest[0]?.gap) rest.shift();
  const { departure: _, ...kept } = plan;
  return { ...kept, origin: leg.icao, takeoff, legs: [{ ...leg, part: "origin" }, ...rest], active: 1 };
}

/** Another airport at the end. The ways into the old one go; a plan that was closed stays so. */
export function setDestination(plan: Plan, leg: Leg, landing?: Runway): Plan {
  const { arrival: _, approach: __, ...kept } = plan, rest = plan.legs.filter(one => order(one) <= 2);
  const legs = closed(plan) ? [...rest, { ...leg, part: "destination" as const }] : rest;
  return renew(kept, legs, { destination: leg.icao, landing });
}

/** Which part a leg belongs to that is put before another one. */
function partAt(legs: readonly Leg[], index: number): Part {
  const [before, after] = [order(legs[index - 1]), order(legs[index] ?? { part: "destination" } as Leg)];
  return before <= 2 && after >= 2 ? "enroute" : PARTS[after] === "destination" ? PARTS[before] : PARTS[after];
}

/** Where the next place goes while the plan is open. */
export const open = (plan: Plan): number => plan.legs.filter(leg => order(leg) <= 2).length;

/** Puts legs before the one at `index`, or in place of a gap there. */
export function insert(plan: Plan, index: number, added: readonly Leg[]): Plan {
  if (index < 1 || !added.length) throw new Refused("INVALID ENTRY");
  const { legs, destination } = plan, end = added[added.length - 1], gap = legs[index]?.gap;
  const before = legs.slice(0, index), rest = legs.slice(gap ? index + 1 : index);
  const again = rest.findIndex(leg => same(leg, end));
  if (again >= 0) {
    // the way from here to the place farther on
    return renew(plan, [...before, ...added.slice(0, -1).map(leg => ({ ...leg, part: partAt(legs, index) })),
      ...rest.slice(again)]);
  }
  if (destination && end.icao?.type === "A" && end.icao.ident === destination.ident && !closed(plan)) {
    return renew(plan, [...before, ...added.slice(0, -1), { ...end, part: "destination" }]);
  }
  const part = partAt(legs, index), after = rest[0] && { ...rest[0], via: undefined };
  if (before.length && same(before[before.length - 1], added[0])) throw new Refused("INVALID ENTRY");
  return renew(plan, [...before, ...added.map(leg => ({ ...leg, part })),
    ...(after && rest[0].via ? [after, ...rest.slice(1)] : rest)]);
}

/** The name of the place that a leg flown straight begins at: where the aircraft was then. */
export const HERE = "PPOS";

/** From `here` straight to the leg at `index`: what lay between is left out, as is where it began the last time. */
export function direct(plan: Plan, index: number, here: Pick<Leg, "ident" | "at" | "icao">): Plan {
  const to = plan.legs[index];
  if (index < 1 || !flown(to)) throw new Refused("INVALID ENTRY");
  const behind = plan.legs.slice(0, Math.max(1, Math.min(plan.active, index))).filter(leg => leg.ident !== HERE);
  return { ...plan, active: behind.length + 1, legs: [...behind, { ...here, part: to.part }, { ...to, via: undefined },
    ...plan.legs.slice(index + 1)] };
}

/** Takes a leg out, or closes a gap. Without its first place the whole plan goes. */
export function remove(plan: Plan, index: number): Plan {
  const leg = plan.legs[index];
  if (!leg) throw new Refused("INVALID DELETE");
  if (index === 0) return EMPTY;
  const legs = plan.legs.filter((_, i) => i !== index), next = legs[index];
  if (next?.via) legs[index] = { ...next, via: undefined };
  return renew(plan, legs);
}

/** A height and speed limit at a place; what is left out stays, `undefined` takes it away. */
export function limit(plan: Plan, index: number, more: Partial<Pick<Leg, "feet" | "limit" | "speed" | "hold">>): Plan {
  return { ...plan, legs: plan.legs.map((leg, i) => i === index ? { ...leg, ...more } : leg) };
}

/** Puts a departure in, with nothing in it a runway alone. */
export function setDeparture(plan: Plan, takeoff: Runway | undefined, departure: Chosen | undefined,
  legs: readonly Leg[], gaps = true): Plan {
  const rest = plan.legs.filter(one => order(one) > 1);
  if (rest[0]?.gap) rest.shift();
  const way = departure ? legs : [];
  return renew(plan, join([only(plan, "origin"), way, rest], gaps), { takeoff, departure });
}

export interface Landing {
  readonly landing?: Runway;
  readonly arrival?: Chosen;
  readonly approach?: Chosen;
  readonly arrivalLegs: readonly Leg[];
  readonly approachLegs: readonly Leg[];
  readonly missedLegs: readonly Leg[];
}
/** Puts arrival and approach in. The runway of the approach is then the destination, else the airport itself. */
export function setLanding(plan: Plan, end: Leg, { landing, arrival, approach, ...ways }: Landing, gaps = true): Plan {
  const { arrivalLegs, approachLegs, missedLegs } = ways;
  const start = plan.legs.filter(one => order(one) <= 2), down = approachLegs.some(leg => leg.icao?.type === "R");
  const way = join([start, arrivalLegs, approachLegs, down ? [] : [{ ...end, part: "destination" }]], gaps);
  return renew(plan, [...way, ...missedLegs], { landing, arrival, approach });
}

/** The way on to the alternate: the old destination becomes a place on it. Procedures there are not flown. */
export function divert(plan: Plan, airport: Leg): Plan {
  const { arrival: _, approach: __, landing: ___, alternate: ____, alternateAt: _____,
    ...kept } = plan;
  const start = plan.legs.map((leg, i) => ({ leg, i })).filter(({ leg }) => leg.part !== "missed" && !leg.gap);
  const legs = start.map(({ leg }): Leg => order(leg) > 2 ? { ...leg, part: "enroute" } : leg);
  const active = start.findIndex(({ i }) => i >= plan.active);
  return { ...kept, destination: airport.icao, active: active < 1 ? legs.length : active,
    legs: [...legs, { ...airport, part: "destination" }] };
}

/** A place that the pages and the map show, and where its leg stands in the plan. */
export interface Shown extends Fix { readonly leg: number }
/** The places in their order. A gap is told with the place after it. */
export function shown(plan: Plan): Shown[] {
  const found: Shown[] = [];
  let gap = false;
  plan.legs.forEach((leg, i) => {
    if (leg.gap) gap = true;
    if (!leg.at || !flown(leg)) return;
    const { ident, feet, limit, speed, hold } = leg;
    found.push({ ident, ...leg.at, leg: i, ...(feet ? { feet, limit } : {}), ...(speed ? { speed } : {}), ...(hold && { hold }),
      ...(gap && found.length ? { gap } : {}) });
    gap = false;
  });
  return found;
}

/** The leg nearest to the aircraft, for a plan that comes while it flies. */
export function caught(plan: Plan, here: Spot, track?: number): Plan {
  const places = shown(plan);
  if (places.length < 2) return plan;
  return { ...plan, active: places[nearest(places, here, track).index].leg };
}
