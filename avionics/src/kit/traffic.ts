/** The simulator's traffic, passed on to our systems and to the screens. Only a page in JavaScript can ask for it: call
 * GET_AIR_TRAFFIC of the listener JS_LISTENER_AIR_TRAFFIC, as the avionics framework does (its TrafficInstrument). What
 * is a danger and what is only traffic is decided in systems/core/src/traffic.rs. */
import type { Listener } from "./facilities.ts";
import { course } from "./geo.ts";
import type { Source } from "./display.ts";

/** How many of them: AOM volume 2, PDF page 884. The same number is in systems/core/src/traffic.rs. */
export const MOST = 12;
/** Seconds between two questions, and after which one that was not answered is given up. The second is an estimate. */
const OFTEN = 1, GIVEN_UP = 5;
/** Nautical miles and feet within which others are passed on: what the widest range shows, and then some. */
const FAR = 40, HIGH = 10000;
/** The simulator may count ourselves: one as near as this is us. Estimates. */
const US = 0.02, OVER = 100;
const FEET = 1 / 0.3048;

/** One entry of the answer, `alt` in metres. */
interface Entry { readonly uId: number; readonly lat: number; readonly lon: number; readonly alt: number }
type Read = (name: string, unit: string) => number;
type Send = (name: string, unit: string, value: number) => void;

export class Feeler {
  private readonly made: () => Promise<Listener>;
  private asked = -Infinity;
  private busy = false;
  /** Who has which place, and the number by which our systems know them. */
  private readonly places: ({ readonly uId: number; readonly number: number } | undefined)[] =
    Array.from({ length: MOST }, () => undefined);
  private count = 0;

  constructor(made: () => Promise<Listener>) {
    this.made = made;
  }

  /** At each picture; `now` in seconds. */
  async update(now: number, read: Read, send: Send): Promise<void> {
    const gone = now - this.asked;
    if (gone >= 0 && gone < (this.busy ? GIVEN_UP : OFTEN)) return;
    [this.asked, this.busy] = [now, true];
    try {
      const found = await (await this.made()).call("GET_AIR_TRAFFIC");
      if (this.asked === now && Array.isArray(found)) this.pass(found, read, send);
    } catch {
      // too early, or a simulator without it: the systems say TCAS FAIL when no news comes
    }
    if (this.asked === now) this.busy = false;
  }

  private pass(found: readonly Entry[], read: Read, send: Send): void {
    const here = { lat: read("PLANE LATITUDE", "degrees"), lon: read("PLANE LONGITUDE", "degrees") };
    const altitude = read("PLANE ALTITUDE", "feet");
    const near = found.filter(one => one && [one.uId, one.lat, one.lon, one.alt].every(Number.isFinite))
      .map(one => ({ one, distance: course(here, one).distance, above: Math.abs(one.alt * FEET - altitude) }))
      .filter(({ distance, above }) => distance <= FAR && above <= HIGH && (distance > US || above > OVER))
      .sort((a, b) => a.distance - b.distance).slice(0, MOST).map(({ one }) => one);
    const { places } = this, set = (at: number, what: string, value: number): void =>
      send(`L:DO328_TCAS_${at + 1}_${what}`, "number", value);
    // those that are still there keep their place
    places.forEach((place, at) => {
      if (!place || near.some(one => one.uId === place.uId)) return;
      places[at] = undefined;
      set(at, "ID", 0);
    });
    for (const one of near) {
      let at = places.findIndex(place => place?.uId === one.uId);
      if (at < 0) {
        at = places.indexOf(undefined);
        places[at] = { uId: one.uId, number: this.count += 1 };
      }
      set(at, "LAT", one.lat);
      set(at, "LON", one.lon);
      set(at, "ALT", one.alt * FEET);
      set(at, "ID", places[at]!.number);
    }
    // last: by this our systems see that there is news
    send("L:DO328_TCAS_TIME", "number", read("E:SIMULATION TIME", "seconds"));
  }
}

type Slot = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
export const SLOTS = Array.from({ length: MOST }, (_, at) => at + 1) as readonly Slot[];
type What = "Lat" | "Lon" | "Alt" | "Seen";
/** What a screen reads of them. */
export const OTHERS = Object.assign({}, ...SLOTS.map(at => Object.assign({}, ...["Lat", "Lon", "Alt", "Seen"].map(what =>
  ({ [`other${what}${at}`]: [`L:DO328_TCAS_${at}_${what.toUpperCase()}`, "number"] }))))) as
  { readonly [K in `other${What}${Slot}`]: Source & readonly [string, "number"] };
/** Nobody there, for made-up flights. */
export const ALONE = Object.assign({}, ...Object.keys(OTHERS).map(key => ({ [key]: 0 }))) as
  { [K in keyof typeof OTHERS]: number };

/** What it says about itself, by the numbers of `State` in systems/core/src/traffic.rs. OFF is white: QRH, PDF page 275.
 * The colours of the others are estimates. While it works in full nothing is written. */
export const STATES = [
  { text: "OFF", colour: "white" }, { text: "TA ONLY", colour: "white" }, { text: "", colour: "white" },
  { text: "TEST", colour: "white" }, { text: "FAIL", colour: "amber" },
] as const;
export const TESTS = 3, FAILS = 4;
export const stateOf = (state: number): typeof STATES[number] => STATES[Math.round(state)] ?? STATES[0];
