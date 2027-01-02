/** What a pilot has chosen on the guidance and display panel: units, minimum, format, bearing pointers and navigation
 * source. The keys and knobs only tell that they moved, so the choices live here. AOM volume 2, PDF pages 505
 * to 507. */
import { Press, Turn, type Orders } from "../kit/display.ts";
import { type Two, works } from "../kit/health.ts";
import { clamp } from "../kit/numbers.ts";
import type { Now } from "./sources.ts";

/** One click of an endless knob, of the 100 of a whole turn. Estimate: the template's own step. */
const CLICK = 1;
/** Feet for each click. Estimate. */
const STEP = 10;
const MINIMA = { DH: { low: 10, high: 2500, preset: 200 }, MDA: { low: 10, high: 16000, preset: 1500 } } as const;
export type Minimum = keyof typeof MINIMA;
export type Nav = 1 | 2 | "FMS";
export type Bearing = "VOR" | "ADF" | "FMS" | "OFF";
const BEARINGS: readonly Bearing[] = ["VOR", "ADF", "FMS", "OFF"];

/** The keys V/L and FMS of one pilot. V/L goes to the own radio, then to the other pilot's and back. From the FMS it
 * first shows the radio as a preview, PDF page 526. */
export class Source {
  nav: Nav;
  preview = false;
  private readonly own: 1 | 2;
  private readonly vl = new Press();
  private readonly fms = new Press();

  constructor(own: 1 | 2) {
    this.own = own;
    this.nav = own;
  }

  /** Back to the own radio, as without a display controller. */
  rest(): void {
    this.nav = this.own;
    this.preview = false;
  }

  /** `takes`: the guidance has captured what is previewed, which is the source from now on: PDF page 166. */
  update(vl: number, fms: number, takes = false): void {
    if (takes && this.preview) {
      this.nav = this.own;
      this.preview = false;
    }
    if (this.fms.pressed(fms)) {
      this.nav = "FMS";
      this.preview = false;
    }
    if (!this.vl.pressed(vl)) return;
    if (this.nav === "FMS" && !this.preview) this.preview = true;
    else {
      this.nav = this.nav === this.own ? (3 - this.own) as 1 | 2 : this.own;
      this.preview = false;
    }
  }
}

export class Panel {
  hecto = true;                                             // the figures show hPa and metres; not kept without power
  minimum: Minimum = "DH";
  readonly set: { DH?: number; MDA?: number } = {};
  /** Seconds since the minimum was last set, and since the course was turned. */
  sinceSet = Infinity;
  sinceCourse = Infinity;
  arc = false;
  readonly bearings: [Bearing, Bearing] = ["VOR", "VOR"];
  /** The source on this screen, and whether both pilots look at the same one. */
  nav: Nav = 1;
  preview = false;
  same = false;
  /** The source on the other pilot's screen. */
  cross: Nav = 2;
  /** Whether this pilot's display controller works, and whether any does: page 614. */
  own = true;
  heard = true;
  private readonly side: number;
  private readonly right = new Source(2);
  private readonly ring = new Turn(CLICK);
  private readonly knob = new Turn(CLICK);
  private readonly baro = new Turn(CLICK);
  private readonly push = new Press();
  private readonly format = new Press();
  private readonly keys = [new Press(), new Press()] as const;
  private course: number | undefined;
  private readonly told: Partial<Record<"MDA" | "DH" | "NAV" | "PREVIEW", number>> = { PREVIEW: 0 };

  constructor(side: number) {
    this.side = side;
  }

  update(now: Now, seconds: number): void {
    const baro = this.baro.clicks(now.baroRing), ring = this.ring.clicks(now.minimumRing);
    if (baro) this.hecto = baro > 0;                        // IN is at the left end, hPa at the right
    if (ring) this.minimum = ring > 0 ? "MDA" : "DH";
    this.setMinimum(this.knob.clicks(now.minimumKnob), this.push.pressed(now.minimumPush), seconds);
    if (this.format.pressed(now.format)) this.arc = !this.arc;
    [now.bearing1, now.bearing2].forEach((key, i) => {
      if (this.keys[i].pressed(key)) this.bearings[i] = BEARINGS[(BEARINGS.indexOf(this.bearings[i]) + 1) % 4];
    });
    const side: Two = this.side === 2 ? 2 : 1;
    this.own = works(now, "control", side);
    this.heard = this.own || works(now, "control", side === 1 ? 2 : 1);
    if (!this.own) this.rest();
    this.chooseSource(now);
    const course = this.side === 2 ? now.obs2 : now.obs1;
    this.sinceCourse = this.course !== undefined && course !== this.course ? 0 : this.sinceCourse + seconds;
    this.course = course;
  }

  /** What a screen falls back to without its display controller: page 614. */
  private rest(): void {
    this.hecto = false;
    this.minimum = "DH";
    this.set.DH = this.set.MDA = undefined;
    this.arc = true;
    this.bearings.fill("VOR");
  }

  /** The minimum descent altitude, for the altitude knob's steps of 10 ft, and the decision height, for the ground
   * proximity warning's "minimum", which has none while the ring is on MDA. 0 is none. For the flight guidance the
   * navigation source: 1, 2, or 3 for the FMS, and whether the radio is previewed beside it. Told when new. */
  orders(): Orders {
    const now = { MDA: this.set.MDA ?? 0, DH: this.minimum === "DH" ? this.set.DH ?? 0 : 0,
      NAV: this.nav === "FMS" ? 3 : this.nav, PREVIEW: this.preview ? 1 : 0 };
    const names = { MDA: "MDA_SET", DH: "DH_SET", NAV: "NAV_SOURCE", PREVIEW: "NAV_PREVIEW" } as const;
    return (["MDA", "DH", "NAV", "PREVIEW"] as const).filter(one => now[one] !== this.told[one]).map(one => {
      this.told[one] = now[one];
      return [`L:DO328_${names[one]}_${this.side === 2 ? "R" : "L"}`, "number", now[one]] as const;
    });
  }

  private setMinimum(clicks: number, preset: boolean, seconds: number): void {
    const { low, high, preset: usual } = MINIMA[this.minimum];
    this.sinceSet += seconds;
    if (!clicks && !preset) return;
    this.set[this.minimum] = preset ? usual : clamp((this.set[this.minimum] ?? 0) + clicks * STEP, low, high);
    this.sinceSet = 0;
  }

  /** The captain's V/L and FMS keys switch the simulator's own GPS DRIVES NAV1 and tell nothing else: so there is no
   * cross-side radio for him, and his preview comes by itself with a localizer. */
  private chooseSource(now: Now): void {
    this.right.update(now.vlKey, now.fmsKey, now.takeover === 2);
    if (!works(now, "control", 2)) this.right.rest();
    const left: Nav = now.gps > 0.5 && works(now, "control", 1) ? "FMS" : 1, right = this.right.nav;
    this.nav = this.side === 2 ? right : left;
    this.preview = this.side === 2 ? this.right.preview : left === "FMS" && now.has1 > 0.5 && now.loc1 > 0.5;
    this.same = left === right;
    this.cross = this.side === 2 ? left : right;
  }
}
