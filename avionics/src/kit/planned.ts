/** The route of the 2024 simulator, as its electronic flight bag has it, as a list of places.
 *
 * JS_LISTENER_PLANNEDROUTE, SDK of 2024: the route names airports, procedures, airways and places, and gives no
 * coordinates but for the pilot's own places. So every name is looked up in the navigation data (facilities.ts). */
import type { Facilities, Icao } from "./facilities.ts";
import { keyOf } from "./facilities.ts";
import { beyond, course } from "./geo.ts";
import type { Fix, Limit } from "./route.ts";

type Load = Pick<Facilities, "load">;
/** Places of an airway between two of the route, at most: estimate, the longest ones have about a hundred. */
const AIRWAY = 120;
export const FEET = 3.28084;
/** The simulator's numbers of the kinds of approach, in the order of the SDK's enumeration. */
export const KINDS = ["", "GPS", "VOR", "NDB", "ILS", "LOC", "SDF", "LDA", "VORDME", "NDBDME", "RNAV", "BLOC"];

const list = (value: any): any[] => Array.isArray(value) ? value : [];
const text = (value: unknown): string => String(value ?? "").trim();
const named = (all: any, name: unknown): any => text(name) ? list(all).find(one => text(one?.name) === text(name))
  : undefined;
const placed = (one: any): boolean => Number.isFinite(one?.lat) && Number.isFinite(one?.lon)
  && Math.abs(one.lat) <= 90 && Math.abs(one.lon) <= 180 && (one.lat !== 0 || one.lon !== 0);

/** The navigation data count the letter of a runway in this order, the route writes it out. */
const LETTERS = ["", "L", "R", "C", "W", "A", "B"];
export const letter = (value: unknown): string => LETTERS[Number(text(value) || 0)]
  ?? text(value).toUpperCase().replace("NONE", "").charAt(0);
function runs(one: any, runway: any): boolean {
  return Number(one?.runwayNumber) === Number(runway?.number)
    && letter(one?.runwayDesignation ?? one?.runwayDesignator) === letter(runway?.designator);
}
export const LIMITS: Readonly<Record<number, Limit>> = { 1: "at", 2: "above", 3: "below", 4: "above" };

/** The places as they are found, and whether one is missing that may come later. */
class Found {
  readonly fixes: Fix[] = [];
  whole = true;
  last: Icao | undefined;
  private readonly from: Load;

  constructor(from: Load) {
    this.from = from;
  }

  add(place: any, ident: string, icao: Icao | undefined, more: Partial<Fix> = {}): void {
    this.last = icao;
    if (!placed(place)) return;
    const before = this.fixes[this.fixes.length - 1], { lat, lon } = place;
    // procedures begin where the route or the other part ended
    if (before && before.ident === ident && course(before, { lat, lon }).distance < 0.5) {
      this.fixes[this.fixes.length - 1] = { ...before, ...more };
    } else this.fixes.push({ ident, lat, lon, ...more });
  }

  async look(icao: Icao | undefined, more?: Partial<Fix>): Promise<any> {
    const place = await this.from.load(icao);
    this.last = icao;
    if (!placed(place)) this.whole = false;
    else this.add(place, text(icao?.ident), icao, more);
    return place;
  }

  /** The legs of a procedure that end at a place. Courses, turns and climbs to a height have none and are left out, and
   * so are runways, which are the airport on this scale. */
  async legs(legs: any): Promise<void> {
    for (const leg of list(legs)) {
      const icao = leg?.fixIcaoStruct, limit = LIMITS[leg?.altDesc], feet = Math.round(leg?.altitude1 * FEET);
      if (!text(icao?.ident) || icao.type === "R" || icao.type === "A") continue;
      await this.look(icao, limit && feet > 0 ? { feet, limit } : {});
    }
  }

  /** The places of an airway between the last place and `to`, which is not added. */
  async airway(via: string, to: Icao): Promise<void> {
    const from = this.last, goal = keyOf(to);
    if (!via || !from) return;
    for (const way of ["nextIcaoStruct", "prevIcaoStruct"]) {
      const passed: any[] = [], seen = new Set([keyOf(from)]);
      let at = await this.from.load(from);
      for (let i = 0; i < AIRWAY && at; i++) {
        const next = named(at.routes, via)?.[way], key = keyOf(next);
        if (key === goal) {
          for (const one of passed) this.add(one, text(one.icaoStruct.ident), one.icaoStruct);
          return;
        }
        if (!text(next?.ident) || seen.has(key)) break;
        seen.add(key);
        at = await this.from.load(next);
        if (at) passed.push(at);
      }
    }
  }
}

async function enroute(found: Found, leg: any, from: Load): Promise<void> {
  const icao = leg?.fixIcao, { altitude: height, isFlightLevel } = leg?.altitude ?? {};
  // a flight level in hundreds of feet: estimate, the SDK does not say
  const feet = Number(height) * (isFlightLevel && height < 1000 ? 100 : 1);
  const more: Partial<Fix> = feet > 0 ? { feet, limit: "at" } : {}, ident = text(icao?.ident) || text(leg?.name);
  if (leg?.hasLatLon) return found.add(leg, ident || "WPT", undefined, more);
  if (leg?.hasPointBearingDistance) {
    const at = await from.load(leg.referenceIcao);
    if (!placed(at)) { found.whole = false; return; }
    return found.add(beyond(at, Number(leg.bearing), Number(leg.distance)), ident || text(leg.referenceIcao?.ident),
      undefined, more);
  }
  if (!text(icao?.ident)) return;
  await found.airway(text(leg.via), icao);
  await found.look(icao, more);
}

/** All the places of a route in their order. `whole` is false when one of them did not come. */
export async function resolve(route: any, from: Load): Promise<{ fixes: Fix[]; whole: boolean }> {
  const found = new Found(from), { departureRunway, destinationRunway, approach } = route ?? {};
  if (text(route?.departureAirport?.ident)) {
    const airport = await found.look(route.departureAirport), out = named(airport?.departures, route.departure);
    await found.legs(list(out?.runwayTransitions).find(one => runs(one, departureRunway))?.legs);
    await found.legs(out?.commonLegs);
    await found.legs(named(out?.enRouteTransitions, route.departureTransition)?.legs);
  }
  for (const leg of list(route?.enroute)) await enroute(found, leg, from);
  if (text(route?.destinationAirport?.ident)) {
    const airport = await from.load(route.destinationAirport), arrival = named(airport?.arrivals, route.arrival);
    await found.legs(named(arrival?.enRouteTransitions, route.arrivalTransition)?.legs);
    await found.legs(arrival?.commonLegs);
    await found.legs(list(arrival?.runwayTransitions).find(one => runs(one, destinationRunway))?.legs);
    const kind = text(approach?.type).toUpperCase(), last = kind && list(airport?.approaches).find(one =>
      KINDS[Number(one?.approachType)] === kind && runs(one, approach.runway)
      && text(one?.approachSuffix) === text(approach.suffix));
    if (last) {
      await found.legs(named(last.transitions, route.approachTransition)?.legs);
      await found.legs(last.finalLegs);
    }
    await found.look(route.destinationAirport);
  }
  return found;
}

/** The question for the route, with its answer kept until the route changes. Rejects when there is none. */
export function planned(ask: () => Promise<unknown>, from: Load): () => Promise<readonly Fix[]> {
  let known = "", fixes: readonly Fix[] = [];
  return async () => {
    const route = await ask(), now = JSON.stringify(route) ?? "";
    if (now !== known) {
      const found = await resolve(route, from);
      fixes = found.fixes;
      known = found.whole ? now : "";                       // a missing place is asked for again
    }
    return fixes;
  };
}
