/** The flight plan as a list of places, from the first of several sources that has one.
 *
 * The 2024 simulator keeps the route of its flight bag (planned.ts). The call before it, GET_FLIGHTPLAN of
 * JS_LISTENER_FLIGHTPLAN, is named in the 2024 SDK, but the fields of its answer are not described there: the ones read
 * here are those of the 2020 simulator. It gave no plan in 2024 (issue #93) and stays as the second source. */

/** How a height limits the aircraft at a place. */
export type Limit = "at" | "above" | "below";
export interface Fix {
  readonly ident: string;
  readonly lat: number;
  readonly lon: number;
  /** A height that the plan gives for this place. */
  readonly feet?: number;
  readonly limit?: Limit;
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
