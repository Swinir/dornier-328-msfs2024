/** What the brain of the flight management unit works with: a plan as a list of legs, the keeper that holds it, and the
 * navigation data. Behind the last two stands Microsoft's framework in the simulator (fms_msfs.ts), and in tests and
 * pictures a made-up world (fms_paper.ts). */
import type { Hold } from "../kit/holds.ts";
import { type Icao, keyOf } from "../kit/facilities.ts";
import type { Spot } from "../kit/geo.ts";
import type { Limit } from "../kit/route.ts";

/** The parts of a plan in their order. */
export const PARTS = ["origin", "departure", "enroute", "arrival", "approach", "destination", "missed"] as const;
export type Part = typeof PARTS[number];
/** A leg of the plan, named after the place where it ends. */
export interface Leg {
  readonly part: Part;
  readonly ident: string;
  /** Left out for a leg that ends nowhere fixed: a climb, a course to be intercepted, vectors. Those are kept for the
   * guidance to come (issue #16), the pages and the map leave them out. */
  readonly at?: Spot;
  readonly icao?: Icao;
  /** The airway that leads here. */
  readonly via?: string;
  /** No leg at all: the parts before and after it do not meet. */
  readonly gap?: boolean;
  readonly feet?: number;
  readonly limit?: Limit;
  readonly speed?: number;
  readonly hold?: Hold;
  /** The leg of the navigation data, for a procedure. */
  readonly raw?: object;
}
/** One direction of a runway: "RW14L", its threshold, the true course. */
export interface Runway extends Spot { readonly name: string; readonly course: number }
/** A chosen procedure. The numbers are the places in the airport's lists, -1 for none. */
export interface Chosen {
  readonly name: string;
  readonly transition: string;
  readonly index: number;
  readonly transitionIndex: number;
  readonly runwayIndex: number;
}
export interface Plan {
  readonly origin?: Icao;
  readonly destination?: Icao;
  readonly alternate?: Icao;
  /** Where the alternate is, for the fuel that the way there takes. */
  readonly alternateAt?: Spot;
  readonly takeoff?: Runway;
  readonly landing?: Runway;
  readonly departure?: Chosen;
  readonly arrival?: Chosen;
  readonly approach?: Chosen;
  readonly legs: readonly Leg[];
  /** The leg that is flown, never the first one: from the place before to its own. */
  readonly active: number;
}
export const EMPTY: Plan = { legs: [], active: 1 };

/** Holds the plan. What `read` gives is what the unit shows and flies. */
export interface Keeper {
  read(): Plan;
  write(plan: Plan): void;
}

/** A place of the navigation data as the simulator gives it; an airport has its procedures too. */
export interface Facility extends Spot { readonly icaoStruct: Icao; readonly [more: string]: any }
export interface Base {
  /** All places with exactly this name, the nearest to `near` first. */
  find(ident: string, near?: Spot): Promise<readonly Facility[]>;
  /** One place; an airport with its runways and procedures. */
  load(icao: Icao): Promise<Facility | undefined>;
  /** All places of an airway in their order, found from one of them. */
  airway(name: string, from: Icao): Promise<readonly Facility[] | undefined>;
  /** The nearest airport within so many miles. */
  airport(here: Spot, miles: number): Promise<Facility | undefined>;
  runways(airport: Facility): readonly Runway[];
  /** Degrees from magnetic to true north there, to the east positive; for a VOR the ones that it is set to. */
  variation(place: Facility): number;
  /** Keeps a place of the pilot's own and gives its name in the navigation data. */
  own(ident: string, spot: Spot): Icao;
}

/** The words of the unit for an entry that it cannot take: issue #41, section 7. */
export type Message = "INVALID ENTRY" | "INVALID DELETE" | "NOT IN DATA BASE" | "WAYPOINT NOT FOUND"
  | "ENDING WPT NOT FOUND" | "RUNWAY NOT FOUND" | "FLIGHT PLAN FULL" | "RESET ALT SEL?" | "DUPLICATE FLT PLN NAME"
  | "UNABLE OFFSET" | "OFFSET CANCEL" | "NOT AVAILABLE";
/** The pilot has turned away from a question: nothing happens, and nothing is said. */
export class Left extends Error {}
/** Thrown by whatever cannot do what was typed. */
export class Refused extends Error {
  readonly words: Message;

  constructor(words: Message) {
    super(words);
    this.words = words;
  }
}

/** The region is not always given, so a leg without one is told by its place too. */
export function same(one: Leg, other: Leg): boolean {
  if (one.gap || other.gap || !one.at || !other.at) return false;
  if (one.icao && other.icao && keyOf(one.icao) === keyOf(other.icao)) return true;
  return one.ident === other.ident && Math.abs(one.at.lat - other.at.lat) < 0.01
    && Math.abs(one.at.lon - other.at.lon) < 0.01;
}
