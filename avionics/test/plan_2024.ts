/** A made-up route in the shape that the SDK of 2024 gives for JS_LISTENER_PLANNEDROUTE, with the navigation data that
 * belong to it. Nobody has recorded a real one yet. */
import type { Icao } from "../src/kit/facilities.ts";

export const icao = (type: string, ident: string): Icao =>
  ({ type, region: type === "A" ? "" : "LS", airport: "", ident });
const place = (ident: string, lat: number, lon: number, more = {}) =>
  ({ icaoStruct: icao("W", ident), lat, lon, routes: [], ...more });
const on = (previous: string, next: string) => ({ routes: [{ name: "Z1",
  prevIcaoStruct: icao("W", previous), nextIcaoStruct: icao("W", next) }] });
const leg = (ident: string, altDesc = 0, altitude1 = 0) =>
  ({ type: 7, fixIcaoStruct: ident ? icao("W", ident) : icao("", ""), altDesc, altitude1 });

export const WAYPOINTS: Readonly<Record<string, any>> = {
  SIDRW: place("SIDRW", 46.95, 7.6), SIDEND: place("SIDEND", 47.0, 7.8), GIPNO: place("GIPNO", 47.2, 7.0),
  AWY1: place("AWY1", 47.1, 7.9, on("", "AWY2")), AWY2: place("AWY2", 47.2, 7.8, on("AWY1", "AWY3")),
  AWY3: place("AWY3", 47.3, 7.7, on("AWY2", "")), STARIN: place("STARIN", 46.6, 6.6), IAF: place("IAF", 46.5, 6.5),
  FAF: place("FAF", 46.4, 6.4),
};
export const AIRPORTS: Readonly<Record<string, any>> = {
  LSZB: { icaoStruct: { ...icao("A", "LSZB"), region: "LS" }, lat: 46.91, lon: 7.5, arrivals: [], approaches: [],
    departures: [{ name: "OTHER1A", commonLegs: [leg("GIPNO")], runwayTransitions: [], enRouteTransitions: [] },
      { name: "SID1A", commonLegs: [leg("SIDEND", 2, 2133.6)], enRouteTransitions: [],
        runwayTransitions: [{ runwayNumber: 14, runwayDesignation: 1, legs: [leg("GIPNO")] },
          { runwayNumber: 14, runwayDesignation: 0, legs: [leg(""), leg("SIDRW")] }] }] },
  LSGG: { icaoStruct: icao("A", "LSGG"), lat: 46.24, lon: 6.11, departures: [],
    arrivals: [{ name: "STAR1R", commonLegs: [leg("STARIN")], runwayTransitions: [],
      enRouteTransitions: [{ name: "GIPNO", legs: [leg("GIPNO")] }] }],
    approaches: [{ approachType: 10, approachSuffix: "", runwayNumber: 22, runwayDesignator: 0, transitions: [],
      finalLegs: [leg("SIDRW")] },
    { approachType: 4, approachSuffix: "", runwayNumber: 22, runwayDesignator: 0,
      transitions: [{ name: "IAF", legs: [leg("IAF")] }],
      finalLegs: [leg("IAF"), leg("FAF", 1, 1219.2), { ...leg("RW22"), fixIcaoStruct: icao("R", "RW22") }] }] },
};
const NONE = icao("", "");
export const PLAN = {
  departureAirport: icao("A", "LSZB"), departureRunway: { number: "14", designator: "" }, departure: "SID1A",
  departureTransition: "", destinationAirport: icao("A", "LSGG"), destinationRunway: { number: "22", designator: "" },
  arrival: "STAR1R", arrivalTransition: "GIPNO", approachTransition: "IAF",
  approach: { type: "ILS", runway: { number: "22", designator: "" }, suffix: "" },
  cruiseAltitude: { altitude: 180, isFlightLevel: true }, isVfr: false,
  enroute: [{ fixIcao: icao("W", "AWY1"), via: "" },
    { fixIcao: icao("W", "AWY3"), via: "Z1", altitude: { altitude: 180, isFlightLevel: true } },
    { fixIcao: NONE, name: "MINE", via: "", hasLatLon: true, lat: 47.1, lon: 7.3, altitude: null },
    { fixIcao: icao("W", "GIPNO"), via: "" }],
};
