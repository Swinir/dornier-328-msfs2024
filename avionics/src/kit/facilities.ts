/** Airports, beacons and waypoints of the simulator's navigation data, asked for one at a time and kept.
 *
 * The listener JS_LISTENER_FACILITY and its calls: SDK of 2024, "JavaScript, Coherent listeners". A call answers only
 * whether the place exists; the place itself comes with an event. Nothing here throws: a place that cannot be had is
 * undefined. */

/** What RegisterViewListener gives. The 2020 simulator has the same two functions. */
export interface Listener {
  call(name: string, ...given: unknown[]): Promise<unknown>;
  on(name: string, heard: (...said: any[]) => void): unknown;
  trigger?(name: string, ...given: unknown[]): unknown;
}
/** The simulator's name of a place, IcaoValue in the SDK. `type`: A airport, V VOR, N NDB, W waypoint, R runway,
 * U a place of the pilot's own. */
export interface Icao {
  readonly type: string;
  readonly region: string;
  readonly airport: string;
  readonly ident: string;
}

/** The procedures of an airport: approaches 1, departures 2, arrivals 4. */
const PROCEDURES = 7;
/** Seconds for the listener to start, as the SDK's own framework waits, and for a place to come: the second is an
 * estimate. */
const START = 2, COME = 6;

/** One place has one key. The region is left out for airports: the simulator writes it for some and not for others. */
export const keyOf = (icao: any): string =>
  [icao?.type, icao?.type === "A" ? "" : icao?.region, icao?.airport, icao?.ident].map(one => String(one ?? "").trim())
    .join("|");

export class Facilities {
  private readonly made: () => Promise<Listener>;
  private readonly unit: number;                            // milliseconds in a second; less in tests
  private readonly kept = new Map<string, Promise<any>>();
  private readonly awaited = new Map<string, (place: any) => void>();
  private ready?: Promise<Listener>;

  constructor(made: () => Promise<Listener>, unit = 1000) {
    this.made = made;
    this.unit = unit;
  }

  /** The place, or undefined. A place that did not come is asked for again the next time. */
  load(icao: Icao | undefined): Promise<any> {
    const key = keyOf(icao);
    if (!icao?.ident) return Promise.resolve(undefined);
    let asked = this.kept.get(key);
    if (!asked) {
      asked = this.ask(icao, key).then(place => place, () => undefined).then(place => {
        this.awaited.delete(key);
        if (!place) this.kept.delete(key);
        return place;
      });
      this.kept.set(key, asked);
    }
    return asked;
  }

  private async ask(icao: Icao, key: string): Promise<any> {
    const listener = await (this.ready ??= this.start());
    return new Promise((done, failed) => {
      this.awaited.set(key, done);
      setTimeout(() => done(undefined), COME * this.unit);
      // beacons are waypoints too, and only as waypoints they have airways
      (icao.type === "A" ? listener.call("LOAD_AIRPORT_FROM_STRUCT", icao, PROCEDURES)
        : listener.call("LOAD_INTERSECTION_FROM_STRUCT", icao)).then(there => { if (!there) done(undefined); }, failed);
    });
  }

  private async start(): Promise<Listener> {
    try {
      const listener = await this.made(), heard = (place: any) => this.awaited.get(keyOf(place?.icaoStruct))?.(place);
      listener.on("SendAirport", heard);
      listener.on("SendIntersection", heard);
      await new Promise(done => setTimeout(done, START * this.unit));
      return listener;
    } catch (wrong) {
      this.ready = undefined;                               // the 2020 simulator, or too early: again the next time
      throw wrong;
    }
  }
}
