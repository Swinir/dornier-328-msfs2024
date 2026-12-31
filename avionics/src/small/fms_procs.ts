/** Runways, departures, arrivals and approaches of an airport, and the legs that they are made of. The airport is as
 * the simulator's navigation data give it (JS_FacilityAirport of the SDK of 2024). */
import { keyOf } from "../kit/facilities.ts";
import { FEET, KINDS, LIMITS, letter } from "../kit/planned.ts";
import { type Base, type Chosen, type Facility, type Leg, type Part, type Runway } from "./fms_base.ts";
import { legOf } from "./fms_entry.ts";

const list = (value: any): any[] => Array.isArray(value) ? value : [];
const text = (value: unknown): string => String(value ?? "").trim();

/** RW04L from the number and the letter of the navigation data. */
export const runwayName = (number: unknown, mark: unknown): string =>
  `RW${text(number).padStart(2, "0")}${letter(mark)}`;
const serves = (one: any, runway: Runway | undefined): boolean => !runway
  || runwayName(one?.runwayNumber, one?.runwayDesignation ?? one?.runwayDesignator) === runway.name;

/** One line of a list to choose from. `index` is its place in the airport's own list. */
export interface Item { readonly name: string; readonly index: number }
const items = (all: any, name: (one: any) => string, fits: (one: any) => boolean = () => true): Item[] =>
  list(all).map((one, index) => ({ one, index })).filter(({ one }) => fits(one))
    .map(({ one, index }) => ({ name: name(one), index })).filter(one => one.name);

/** A procedure without ways of its own for each runway serves them all. */
const ways = (one: any, runway: Runway | undefined): boolean => !list(one?.runwayTransitions).length
  || list(one.runwayTransitions).some(way => serves(way, runway));
export const departures = (airport: Facility, runway?: Runway): Item[] =>
  items(airport.departures, one => text(one?.name), one => ways(one, runway));
export const arrivals = (airport: Facility, runway?: Runway): Item[] =>
  items(airport.arrivals, one => text(one?.name), one => ways(one, runway));

/** ILS 22, RNAV 22 Y; VOR A for one that leads to no runway. */
const WORDS: Readonly<Record<string, string>> = { VORDME: "VOR/DME", NDBDME: "NDB/DME" };
export function approachName(one: any): string {
  const kind = KINDS[Number(one?.approachType)] ?? "";
  if (!kind) return text(one?.name).slice(0, 12);
  const runway = Number(one?.runwayNumber) > 0 ? runwayName(one.runwayNumber, one.runwayDesignator).slice(2) : "";
  return [WORDS[kind] ?? kind, runway, text(one?.approachSuffix)].filter(Boolean).join(" ");
}
export const approaches = (airport: Facility, runway?: Runway): Item[] => items(airport.approaches, approachName,
  one => serves(one, runway) || !(Number(one?.runwayNumber) > 0));
/** The ways into or out of a procedure. */
export const transitions = (procedure: any): Item[] =>
  items(procedure?.enRouteTransitions ?? procedure?.transitions, one => text(one?.name));

/** The numbers of a procedure with its runway and transition. */
export function chosen(all: any, name: string, index: number, transition: number, runway?: Runway): Chosen {
  const one = list(all)[index], way = list(one?.enRouteTransitions ?? one?.transitions)[transition];
  return { name, index, transition: text(way?.name), transitionIndex: way ? transition : -1,
    runwayIndex: list(one?.runwayTransitions).findIndex(way => serves(way, runway)) };
}

/** Legs that start at their fix and end nowhere fixed: FA, FC, FD, FM and the procedure turn PI, by the numbers of the
 * SDK. Holds (HA, HF, HM) stay at theirs. */
const LEAVE = [8, 9, 10, 11, 16], HOLDS = [12, 13, 14];

/** The legs of one part of the plan with the places where they end. */
async function legsOf(raws: readonly any[], part: Part, base: Base, airport: Facility): Promise<Leg[]> {
  const found: Leg[] = [];
  const places = await Promise.all(raws.map(raw => place(raw, base, airport)));
  raws.forEach((raw, i) => {
    const feet = Math.round(Number(raw?.altitude1) * FEET), limit = LIMITS[raw?.altDesc];
    const speed = Math.round(Number(raw?.speedRestriction)), at = places[i], before = found.filter(leg => leg.at).pop();
    const more = { ...(limit && feet > 0 && { feet, limit }), ...(speed > 0 && raw.speedRestrictionDesc !== 0
      && { speed }) };
    // what starts or turns at the place before is no place of its own
    const again = !!at && !!before && keyOf(at.icao) === keyOf(before.icao) && (LEAVE.includes(raw?.type)
      || HOLDS.includes(raw?.type) || i > 0 && found[found.length - 1] === before);
    if (again) found[found.indexOf(before!)] = { ...before!, ...more };
    if (!at || again) found.push({ part, ident: "", raw });
    else found.push({ ...at, part, raw, ...more });
  });
  return found;
}
async function place(raw: any, base: Base, airport: Facility): Promise<Leg | undefined> {
  const icao = raw?.fixIcaoStruct;
  if (!text(icao?.ident) || icao.type === "A") return undefined;
  if (icao.type !== "R") {
    const one = await base.load(icao);
    return one && { ...legOf(one), icao };
  }
  const runway = base.runways(airport).find(one => one.name === text(icao.ident));
  return runway && { part: "approach", ident: runway.name, at: { lat: runway.lat, lon: runway.lon }, icao };
}

/** A departure from its runway to the end of its transition. The runway itself is the first place of the plan. */
export async function departureLegs(airport: Facility, way: Chosen, base: Base): Promise<Leg[]> {
  const one = list(airport.departures)[way.index];
  const legs = await legsOf([...list(list(one?.runwayTransitions)[way.runwayIndex]?.legs), ...list(one?.commonLegs),
    ...list(list(one?.enRouteTransitions)[way.transitionIndex]?.legs)], "departure", base, airport);
  return legs.map(leg => leg.icao?.type === "R" ? { part: leg.part, ident: "", raw: leg.raw } : leg);
}
export function arrivalLegs(airport: Facility, way: Chosen, base: Base): Promise<Leg[]> {
  const one = list(airport.arrivals)[way.index];
  return legsOf([...list(list(one?.enRouteTransitions)[way.transitionIndex]?.legs), ...list(one?.commonLegs),
    ...list(list(one?.runwayTransitions)[way.runwayIndex]?.legs)], "arrival", base, airport);
}
export async function approachLegs(airport: Facility, way: Chosen,
  base: Base): Promise<{ down: Leg[]; missed: Leg[] }> {
  const one = list(airport.approaches)[way.index];
  const [down, missed] = await Promise.all([
    legsOf([...list(list(one?.transitions)[way.transitionIndex]?.legs), ...list(one?.finalLegs)], "approach", base,
      airport), legsOf(list(one?.missedLegs), "missed", base, airport)]);
  return { down, missed };
}
