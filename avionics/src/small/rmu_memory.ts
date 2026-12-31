/** What a radio management unit remembers between two pictures. All of it is lost when its power goes: the real unit
 * keeps its stored frequencies. */
import { Press, Turn } from "../kit/display.ts";
import { type Key, KEYS, type Now, type Two } from "./rmu_sources.ts";
import { Watch } from "./rmu_watch.ts";

export type Page = "radios" | "menu" | "com" | "nav" | "traffic" | "setup" | "navigation" | "engine1" | "engine2";
/** Where the cursor can be. "Name" is the line under a preset frequency: the number of its memory. */
export type Field = "com" | "comName" | "nav" | "navName" | "code" | "mode" | "altitude" | "view" | "adf" | "adfMode"
  | "course";
/** The memories of the COM and NAV: twelve each (AOM volume 2, PDF page 218). */
export const SLOTS = 12;

export class Memory {
  page: Page = "radios";
  cursor: Field = "com";
  /** Which boxes show the radio of the other side. */
  readonly cross = { com: false, nav: false, adf: false, code: false };
  readonly stored: Record<"com" | "nav", (number | undefined)[]> = { com: [], nav: [] };
  code: number | undefined;
  adf: number | undefined;
  adfMode = 0;
  /** The memory page: the boxed place, the first of the six places on show. */
  slot = 0;
  first = 0;
  dimming = false;
  light = 100;
  /** A held DME shows its channel as the TACAN sees it, not as a frequency. */
  tacan = false;
  manualTraffic = false;
  flightShown = true;
  trafficShown = true;
  clock = 0;
  /** Seconds since a key or knob was moved, since the altitudes became absolute, and that the test key is held. */
  idle = 0;
  absolute = 0;
  testing = 0;
  readonly watch = new Watch();
  /** The engine page is up because the engine screen went dark. */
  automatic = false;
  /** The navigation page: the frequencies as last seen, seconds since this unit tuned them, and whether somebody else
   * has changed them since the page was opened. */
  readonly tuning = {
    nav: { last: undefined as number | undefined, own: Infinity, foreign: false },
    adf: { last: undefined as number | undefined, own: Infinity, foreign: false },
  };
  /** The last mode of the transponder other than standby. */
  mode = 4;

  private readonly keys = {} as Record<Key, Press>;
  private readonly held: Partial<Record<Key, number>> = {};
  private readonly outer = new Turn(1);
  private readonly inner = new Turn(1);
  readonly side: Two;

  constructor(side: Two) {
    this.side = side;
    for (const key of KEYS) this.keys[key] = new Press();
  }

  /** What the hands did since the last picture. The page key counts before the line keys. `long` are the keys that have
   * just been held for two seconds. */
  hands(now: Now, seconds: number) {
    this.clock = (this.clock + seconds) % 3600;
    const order: Key[] = ["PGE", ...KEYS.filter(key => key !== "PGE")];
    const pressed = order.filter(key => this.keys[key].pressed(now[key]));
    const long = KEYS.filter(key => {
      const before = this.held[key] ?? 0, after = now[key] > 0.5 ? before + seconds : 0;
      this.held[key] = after;
      return before < 2 && after >= 2;
    });
    const outer = this.outer.clicks(now.TUNE_OUTER), inner = this.inner.clicks(now.TUNE);
    this.idle = pressed.length || outer || inner ? 0 : this.idle + seconds;
    this.testing = now.TST > 0.5 ? this.testing + seconds : 0;
    return { pressed, long, outer, inner };
  }

  /** The number of the radio that a box shows. */
  radio(box: "com" | "nav" | "adf" | "code"): Two {
    return this.cross[box] ? this.side === 1 ? 2 : 1 : this.side;
  }

  /** The place of a frequency among the stored ones, or -1. */
  place(kind: "com" | "nav", mhz: number): number {
    return this.stored[kind].findIndex(one => one !== undefined && Math.abs(one - mhz) < 0.0005);
  }

  /** The first empty place, or -1. */
  empty(kind: "com" | "nav"): number {
    for (let i = 0; i < SLOTS; i++) if (this.stored[kind][i] === undefined) return i;
    return -1;
  }
}
