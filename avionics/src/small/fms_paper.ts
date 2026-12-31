/** A made-up world for the flight management unit, for tests and pictures: a few places and procedures that exist only
 * here, and a keeper that is a sheet of paper. Coordinates are round numbers in the Alps. */
import type { Icao } from "../kit/facilities.ts";
import { keyOf } from "../kit/facilities.ts";
import { beyond, course, type Spot } from "../kit/geo.ts";
import { type Base, EMPTY, type Facility, type Keeper, type Plan, type Runway } from "./fms_base.ts";
import { Brain } from "./fms_brain.ts";
import { SILENT, type Tablet } from "./fms_tablet.ts";

export const icao = (type: string, ident: string, airport = ""): Icao =>
  ({ type, region: type === "A" ? "" : "LS", airport, ident });
const spot = (type: string, ident: string, lat: number, lon: number, more = {}): Facility =>
  ({ icaoStruct: icao(type, ident), lat, lon, ...more });

/** The legs of a procedure: a name is a place, <4000 a climb to a height, a name with a height in metres a limit. */
const legs = (...words: (string | readonly [string, number, number, number?])[]): object[] => words.map(one => {
  const [ident, altDesc = 0, altitude1 = 0, speedRestriction = 0] = typeof one === "string" ? [one] : one;
  if (ident.startsWith("<")) return { type: 2, fixIcaoStruct: icao("", ""), altDesc: 2,
    altitude1: Number(ident.slice(1)) };
  const runway = /^RW(.*)@(.*)$/.exec(ident);
  return { type: 18, altDesc, altitude1, speedRestriction, fixIcaoStruct: runway ? icao("R", "RW" + runway[1],
    runway[2])
    : icao(ident.length === 3 ? "V" : "W", ident) };
});
const way = (runwayNumber: number, ...words: Parameters<typeof legs>) =>
  ({ runwayNumber, runwayDesignation: 0, legs: legs(...words) });
const via = (name: string, ...words: Parameters<typeof legs>) => ({ name, legs: legs(...words) });

export const AIRPORTS: readonly Facility[] = [
  spot("A", "LSZB", 46.91, 7.5, { length: 1.0, course: 140, runways: ["RW14", "RW32"], arrivals: [], approaches: [],
    departures: [
      { name: "BERN1A", runwayTransitions: [way(14, "<1200", "SIDRW")], commonLegs: legs(["BEXIT", 2, 2133.6]),
        enRouteTransitions: [via("FRI", "FRI"), via("WIL", "WIL")] },
      { name: "WEST2B", runwayTransitions: [way(32, "TURN1")], commonLegs: legs("BWEST"), enRouteTransitions: [] }] }),
  spot("A", "LSGG", 46.24, 6.11, { length: 2.1, course: 224, runways: ["RW04", "RW22"], departures: [],
    arrivals: [
      { name: "SPR1R", runwayTransitions: [], commonLegs: legs("SPR", ["LAKE1", 3, 3048, 220]),
        enRouteTransitions: [via("FRI", "FRI"), via("MILPA", "MILPA")] },
      { name: "SOUTH3", runwayTransitions: [way(4, "PASSY")], commonLegs: legs("LAKE1"), enRouteTransitions: [] }],
    approaches: [
      { approachType: 4, approachSuffix: "", runwayNumber: 22, runwayDesignator: 0,
        transitions: [via("LAKE1", "LAKE1", ["GG512", 1, 2133.6])],
        finalLegs: legs(["GG512", 1, 2133.6], ["GG505", 1, 1219.2], "RW22@LSGG"), missedLegs: legs("<1800", "PASSY") },
      { approachType: 10, approachSuffix: "Y", runwayNumber: 22, runwayDesignator: 0, transitions: [],
        finalLegs: legs("GG510", "RW22@LSGG"), missedLegs: [] },
      { approachType: 2, approachSuffix: "A", runwayNumber: 0, runwayDesignator: 0, transitions: [],
        finalLegs: legs("PASSY"), missedLegs: [] }] }),
  spot("A", "LFLL", 45.72, 5.08, { length: 2.2, course: 355, runways: ["RW17", "RW35"], departures: [], arrivals: [],
    approaches: [] }),
];
export const PLACES: readonly Facility[] = [
  spot("V", "FRI", 46.78, 7.22), spot("V", "WIL", 47.18, 7.91), spot("V", "SPR", 46.47, 6.45),
  spot("V", "TRA", 47.69, 8.44), spot("V", "TRA", 40.0, 9.0), spot("V", "KPT", 47.75, 10.35), spot("V", "GVA", 46.25,
    6.13),
  spot("W", "SIDRW", 46.85, 7.6), spot("W", "BEXIT", 46.8, 7.45), spot("W", "TURN1", 47.0, 7.4),
  spot("W", "BWEST", 46.95, 7.1), spot("W", "ROMOM", 46.7, 7.0), spot("W", "MILPA", 46.6, 6.8),
  spot("W", "LAUSA", 46.55, 6.65), spot("W", "LAKE1", 46.42, 6.35), spot("W", "PASSY", 46.1, 5.9),
  spot("W", "GG512", 46.37, 6.27), spot("W", "GG505", 46.3, 6.18), spot("W", "GG510", 46.35, 6.23),
];
export const AIRWAYS: Readonly<Record<string, readonly string[]>> = {
  Z55: ["TRA", "WIL", "FRI", "ROMOM", "MILPA", "LAUSA", "SPR"], V9: ["FRI", "GVA"],
};

export class PaperBase implements Base {
  /** East: what the made-up world has everywhere. */
  readonly east: number;
  private readonly mine: Facility[] = [];

  constructor(east = 3) {
    this.east = east;
  }

  private get all(): readonly Facility[] {
    return [...AIRPORTS, ...PLACES, ...this.mine];
  }

  async find(ident: string, near?: Spot): Promise<readonly Facility[]> {
    const far = (one: Facility) => near ? course(near, one).distance : 0;
    return this.all.filter(one => one.icaoStruct.ident === ident).sort((a, b) => far(a) - far(b));
  }

  async load(one: Icao): Promise<Facility | undefined> {
    return this.all.find(({ icaoStruct }) => keyOf(icaoStruct) === keyOf(one));
  }

  async airway(name: string, from: Icao): Promise<readonly Facility[] | undefined> {
    const all = AIRWAYS[name];
    return all?.includes(from.ident) ? all.map(ident => PLACES.find(one => one.icaoStruct.ident === ident)!)
      : undefined;
  }

  async airport(here: Spot, miles: number): Promise<Facility | undefined> {
    return AIRPORTS.find(one => course(here, one).distance <= miles);
  }

  runways({ lat, lon, length, course: along, runways }: Facility): readonly Runway[] {
    return ((runways ?? []) as string[]).map((name, i) => {
      const way = (along + i * 180) % 360;
      return { name, course: way, ...beyond({ lat, lon }, way + 180, length / 2) };
    });
  }

  variation(): number {
    return this.east;
  }

  own(ident: string, { lat, lon }: Spot): Icao {
    this.mine.push(spot("U", ident, lat, lon));
    return icao("U", ident);
  }
}

export class PaperKeeper implements Keeper {
  private plan: Plan = EMPTY;

  read(): Plan {
    return this.plan;
  }

  write(plan: Plan): void {
    this.plan = plan;
  }
}

export const paperBrain = (tablet: Tablet = SILENT): Brain => new Brain(new PaperBase(), new PaperKeeper(), tablet);
