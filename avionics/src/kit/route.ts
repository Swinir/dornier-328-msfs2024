/** The flight plan as a list of places, from the first of several sources that has one.
 *
 * The 2024 simulator keeps the route of its flight bag (planned.ts). The call before it, GET_FLIGHTPLAN of
 * JS_LISTENER_FLIGHTPLAN, is named in the 2024 SDK, but the fields of its answer are not described there: the ones read
 * here are those of the 2020 simulator. It gave no plan in 2024 (issue #93) and stays as the second source. */

import type { Hold } from "./holds.ts";
import { between } from "./numbers.ts";
import { course, type Spot } from "./geo.ts";

/** How a height limits the aircraft at a place. */
export type Limit = "at" | "above" | "below";
export interface Fix {
  readonly ident: string;
  readonly lat: number;
  readonly lon: number;
  /** A height that the plan gives for this place. */
  readonly feet?: number;
  readonly limit?: Limit;
  /** A speed limit in knots. */
  readonly speed?: number;
  readonly hold?: Hold;
  /** No leg leads here: the plan is open before this place. */
  readonly gap?: boolean;
}
/** The leg nearest to a place, for a plan that the simulator's GPS does not fly: it is then on the flight bag only.
 * `index` is the place that the leg leads to, `aside` the miles from it, to the right positive. `track` is the true
 * one, undefined for an aircraft that stands. Of legs that lie on each other the one along the track counts. Our own
 * choice, no source: estimate. */
export function nearest(route: readonly Fix[], here: Spot, track?: number): { index: number; aside: number } {
  let found = { index: 1, aside: 0 }, least = Infinity;
  for (let index = 1; index < route.length; index++) {
    const leg = course(route[index - 1], route[index]), away = course(route[index - 1], here);
    const angle = (away.bearing - leg.bearing) * Math.PI / 180, along = away.distance * Math.cos(angle);
    const aside = away.distance * Math.sin(angle);
    let far = along < 0 ? away.distance : along > leg.distance ? course(route[index], here).distance : Math.abs(aside);
    // against the track: as if it were five miles farther
    if (track !== undefined && Math.abs(between(track, leg.bearing)) > 90) far += 5;
    if (far < least) [found, least] = [{ index, aside }, far];
  }
  return found;
}

/** Where a plan can come from. The number is what L:DO328_ROUTE_SOURCE_... shows. */
export interface Asked { readonly number: number; readonly name: string; readonly ask: () => Promise<readonly Fix[]> }

const number = (value: unknown): number => typeof value === "number" ? value : NaN;

/** The answer to GET_FLIGHTPLAN. */
export function read(plan: any): Fix[] {
  const found: Fix[] = [];
  for (const one of Array.isArray(plan?.waypoints) ? plan.waypoints : []) {
    const place = one?.lla ?? one, lat = number(place?.lat), lon = number(place?.long ?? place?.lon);
    const ident = String(one?.ident || String(one?.icao ?? "").slice(7).trim());
    if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && (lat || lon)) found.push({ ident, lat, lon });
  }
  return found;
}

/** Seconds between two questions, and until a source that says nothing is given up: a long route has many places to
 * look up, each with its own limit. Estimates. */
const EVERY = 5, PATIENCE = 60;

/** Asks for the plan every few seconds. A plan has two places at least; with less the next source is asked. */
export class Route {
  fixes: readonly Fix[] = [];
  /** The source that answered, 0 for none. */
  source = 0;
  name = "none";
  private wait = 0;
  private busy = false;
  private readonly sources: readonly Asked[];
  private readonly patience: number;

  constructor(sources: readonly Asked[], patience = PATIENCE) {
    this.sources = sources;
    this.patience = patience;
  }

  update(seconds: number): readonly Fix[] {
    this.wait -= seconds;
    if (this.wait <= 0 && !this.busy) {
      this.wait = EVERY;
      this.busy = true;
      this.first().then(() => { this.busy = false; });
    }
    return this.fixes;
  }

  private async first(): Promise<void> {
    for (const { number, name, ask } of this.sources) {
      const fixes = await this.answer(ask);
      if (fixes.length > 1) {
        Object.assign(this, { fixes, source: number, name });
        return;
      }
    }
    Object.assign(this, { fixes: [], source: 0, name: "none" });
  }

  /** What the source says; nothing when it throws, refuses or keeps silent. */
  private answer(ask: Asked["ask"]): Promise<readonly Fix[]> {
    return new Promise(done => {
      const late = setTimeout(() => done([]), this.patience * 1000);
      const end = (fixes: readonly Fix[]) => { clearTimeout(late); done(fixes); };
      Promise.resolve().then(ask).then(fixes => end(Array.isArray(fixes) ? fixes : []), () => end([]));
    });
  }
}
