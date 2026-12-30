/** The simulator's flight plan as a list of places. Its listener JS_LISTENER_FLIGHTPLAN is named in the 2024 SDK, but
 * the fields of its answer are not described there: the ones read here are those of the 2020 simulator, so a plan that
 * looks different gives an empty route, and the map then shows only the next waypoint. To check in the simulator. */
export interface Fix { readonly ident: string; readonly lat: number; readonly lon: number }

const number = (value: unknown): number => typeof value === "number" ? value : NaN;

export function read(plan: any): Fix[] {
  const found: Fix[] = [];
  for (const one of Array.isArray(plan?.waypoints) ? plan.waypoints : []) {
    const place = one?.lla ?? one, lat = number(place?.lat), lon = number(place?.long ?? place?.lon);
    const ident = String(one?.ident || String(one?.icao ?? "").slice(7).trim());
    if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && (lat || lon)) found.push({ ident, lat, lon });
  }
  return found;
}

/** Asks for the plan every few seconds. `asked` is the simulator's own function for calls. */
export class Route {
  fixes: Fix[] = [];
  private wait = 0;
  private busy = false;
  private readonly asked: () => Promise<unknown>;

  constructor(asked: () => Promise<unknown>) {
    this.asked = asked;
  }

  update(seconds: number): Fix[] {
    this.wait -= seconds;
    if (this.wait <= 0 && !this.busy) {
      this.wait = 5;
      this.busy = true;
      Promise.resolve().then(this.asked).then(plan => { this.fixes = read(plan); }, () => { this.fixes = []; })
        .then(() => { this.busy = false; });
    }
    return this.fixes;
  }
}
