/** The route of the simulator's tablet as a plan of the unit, and the unit's plan as a route for the tablet. The form
 * of a route: JS_LISTENER_PLANNEDROUTE in the SDK of 2024. */
import { beyond } from "../kit/geo.ts";
import type { Icao } from "../kit/facilities.ts";
import type { Fix } from "../kit/route.ts";
import { type Base, type Chosen, EMPTY, type Facility, type Leg, type Plan, type Runway } from "./fms_base.ts";
import { type Finder, legOf } from "./fms_entry.ts";
import * as procedures from "./fms_procs.ts";
import { join, only, setDeparture, setLanding } from "./fms_route.ts";
import { KINDS } from "../kit/planned.ts";

const text = (value: unknown): string => String(value ?? "").trim();
const list = (value: any): any[] => Array.isArray(value) ? value : [];

/** Whether a route has a start or an end and one more place: less is no plan. */
export const useful = (route: any): boolean => (text(route?.departureAirport?.ident) ? 1 : 0)
  + (text(route?.destinationAirport?.ident) ? 1 : 0) + list(route?.enroute).length > 1;

/** The places between the procedures. `start` is the one before them, where the first airway may begin. */
async function enroute(route: any, start: Leg | undefined, base: Base,
  finder: Finder): Promise<{ legs: Leg[]; whole: boolean }> {
  const legs: Leg[] = [];
  let whole = true;
  for (const one of list(route?.enroute)) {
    const { altitude: height, isFlightLevel } = one?.altitude ?? {}, name = text(one?.name);
    const feet = Number(height) * (isFlightLevel && height < 1000 ? 100 : 1);
    const more = feet > 0 ? { feet, limit: "at" as const } : {}, before = legs[legs.length - 1] ?? start;
    const own = (ident: string, lat: number, lon: number) => {
      const called = ident.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5) || "WPT";
      legs.push({ part: "enroute", ident: called, at: { lat, lon }, icao: base.own(called, { lat, lon }), ...more });
    };
    if (one?.hasLatLon) { own(name || text(one.fixIcao?.ident), one.lat, one.lon); continue; }
    if (one?.hasPointBearingDistance) {
      const from = await base.load(one.referenceIcao);
      if (!from) { whole = false; continue; }
      const { lat, lon } = beyond(from, Number(one.bearing), Number(one.distance));
      own(name || text(one.fixIcao?.ident) || text(one.referenceIcao?.ident), lat, lon);
      continue;
    }
    if (!text(one?.fixIcao?.ident)) continue;
    const via = text(one.via), found = await base.load(one.fixIcao);
    if (!found) { whole = false; continue; }
    const way = via && before ? await finder.airway(via, before, text(one.fixIcao.ident)).catch(() => []) : [];
    if (via && before && !way.length) whole = false;
    legs.push(...way.slice(0, -1), { ...legOf(found), ...(way.length && { via }), ...more });
  }
  return { legs, whole };
}

const byName = (all: readonly procedures.Item[], name: string) => name ? all.find(one => one.name === name) : undefined;
const runwayOf = (base: Base, airport: Facility | undefined, one: any): Runway | undefined => {
  const name = text(one?.number) ? procedures.runwayName(one.number, one.designator) : "";
  return airport && base.runways(airport).find(runway => runway.name === name);
};
/** A procedure by its names, with its transition. */
function pick(all: any, items: readonly procedures.Item[], name: string, way: string,
  runway?: Runway): Chosen | undefined {
  const found = byName(items, name);
  if (!found) return undefined;
  const index = byName(procedures.transitions(list(all)[found.index]), way)?.index ?? -1;
  return procedures.chosen(all, found.name, found.index, index, runway);
}

/** The plan that a route describes. `whole` is false when the navigation data did not give all of it. */
export async function fromRoute(route: any, base: Base, finder: Finder): Promise<{ plan: Plan; whole: boolean }> {
  const [start, end] = await Promise.all([route?.departureAirport, route?.destinationAirport].map((icao: Icao) =>
    text(icao?.ident) ? base.load(icao) : undefined));
  let whole = !!start === !!text(route?.departureAirport?.ident)
    && !!end === !!text(route?.destinationAirport?.ident);
  let plan: Plan = start ? { ...EMPTY, origin: start.icaoStruct, legs: [{ ...legOf(start), part: "origin" }] } : EMPTY;
  if (start) {
    const runway = runwayOf(base, start, route.departureRunway);
    const out = pick(start.departures, procedures.departures(start, runway), text(route.departure),
      text(route.departureTransition), runway);
    plan = setDeparture(plan, runway, out, out ? await procedures.departureLegs(start, out, base) : [], false);
  }
  const way = await enroute(route, plan.legs.filter(leg => leg.at).pop(), base, finder);
  whole &&= way.whole;
  plan = { ...plan, legs: join([plan.legs, way.legs], false) };
  if (end) {
    const { approach } = route, landing = runwayOf(base, end, route.destinationRunway) ?? runwayOf(base, end,
      approach?.runway);
    const arrival = pick(end.arrivals, procedures.arrivals(end, landing), text(route.arrival),
      text(route.arrivalTransition), landing);
    const kind = text(approach?.type).toUpperCase(), all = list(end.approaches);
    const index = kind ? all.findIndex(one => KINDS[Number(one?.approachType)] === kind
      && procedures.runwayName(one?.runwayNumber, one?.runwayDesignator)
        === procedures.runwayName(approach.runway?.number, approach.runway?.designator)
      && text(one?.approachSuffix) === text(approach.suffix)) : -1;
    const into = index < 0 ? undefined : pick(all, [{ name: "it", index }], "it", text(route.approachTransition),
      landing);
    const last = into && { ...into, name: procedures.approachName(all[index]) };
    const { down, missed } = last ? await procedures.approachLegs(end, last, base) : { down: [], missed: [] };
    plan = setLanding({ ...plan, destination: end.icaoStruct }, legOf(end), { landing, arrival, approach: last,
      arrivalLegs: arrival ? await procedures.arrivalLegs(end, arrival, base) : [], approachLegs: down,
      missedLegs: missed }, false);
  }
  return { plan, whole };
}

/** A plan from bare places, for a route that the simulator knows by another way. The ends count as airports when their
 * names have four letters. */
export function fromFixes(fixes: readonly Fix[], base: Base): Plan {
  const airport = (ident: string): boolean => /^[A-Z][A-Z0-9]{3}$/.test(ident);
  const legs = fixes.map(({ ident, lat, lon, feet, limit }, i): Leg => {
    const end = airport(ident) && (i === 0 || i === fixes.length - 1);
    const icao = end ? { type: "A", region: "", airport: "", ident } : base.own(ident, { lat, lon });
    return { part: i === 0 ? "origin" : end ? "destination" : "enroute", ident, at: { lat, lon }, icao,
      ...(feet && { feet, limit }) };
  });
  const [first, last] = [legs[0], legs[legs.length - 1]];
  return { ...EMPTY, origin: first?.icao, legs, ...(last?.part === "destination" && { destination: last.icao }) };
}

const NONE = { __Type: "JS_ICAO", type: "", region: "", airport: "", ident: "" };
const FIELD = { __Type: "JS_VfrPatternProcedure", type: 0, isLeftTraffic: true, distance: 0, altitude: 0 };
/** The plan for the tablet, when its pilot asks the avionics for theirs. Of an airway only the end is told. */
export function toRoute(plan: Plan): object {
  const runway = (one: Runway | undefined) => {
    const [, figures = "", mark = ""] = /^RW(\d\d)(\D?)$/.exec(one?.name ?? "") ?? [];
    return { __Type: "JS_RunwayIdentifier", number: figures && String(Number(figures)), designator: mark };
  };
  const [, kind = "", suffix = ""] = /^(\S+)(?: \d\d\D?)?(?: (\S+))?$/.exec(plan.approach?.name ?? "") ?? [];
  const legs = only(plan, "enroute").filter(leg => leg.at), icao = (one?: Icao) => ({ ...NONE, ...one });
  return {
    __Type: "JS_FlightPlanRoute", departureAirport: icao(plan.origin), destinationAirport: icao(plan.destination),
    departureRunway: runway(plan.takeoff), departure: plan.departure?.name ?? "",
    departureTransition: plan.departure?.transition ?? "", departureVfrPattern: FIELD,
    destinationRunway: runway(plan.landing), arrival: plan.arrival?.name ?? "",
    arrivalTransition: plan.arrival?.transition ?? "",
    approach: { __Type: "JS_ApproachIdentifier", type: kind.replace("/", ""), runway: runway(plan.approach
      && plan.landing),
      suffix }, approachTransition: plan.approach?.transition ?? "", approachVfrPattern: FIELD, cruiseAltitude: null,
    isVfr: false,
    enroute: legs.filter((leg, i) => !leg.via || legs[i + 1]?.via !== leg.via).map(leg => {
      const own = leg.icao?.type === "U";
      return { __Type: "JS_EnrouteLeg", fixIcao: own ? NONE : icao(leg.icao), via: leg.via ?? "", isPpos: false,
        hasLatLon: own, lat: own ? leg.at!.lat : 0, lon: own ? leg.at!.lon : 0, hasPointBearingDistance: false,
        referenceIcao: NONE, bearing: 0, distance: 0, name: own ? leg.ident : "",
        altitude: leg.feet ? { __Type: "JS_FlightAltitude", altitude: leg.feet, isFlightLevel: false } : null };
    }),
  };
}
