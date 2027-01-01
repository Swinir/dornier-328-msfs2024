/** The reference data that the menus set: speeds, flaps and torque for each part of the flight. The aircraft works the
 * torques out from its performance tables. Ours come from the table for the take-off, the others are fixed. */
import { clamp } from "../kit/numbers.ts";
import { takeOffTorque } from "../kit/torque.ts";

export type Rating = "T/O" | "CLB" | "CRZ" | "LDG" | "SE";
export type Speed = "v1" | "vr" | "v2" | "vcl" | "vc" | "vlrng" | "vstd" | "vflo" | "vref" | "vsec";
export type Setting = Speed | "flapsUp" | "flapsDown" | "celsius" | "fahrenheit" | "torque";

const RATINGS: readonly Rating[] = ["T/O", "CLB", "CRZ", "LDG", "SE"];
/** The part of the flight as the other screens read it, L:DO328_REF_RATING: 1 T/O to 5 SE, 0 for none. */
export const ratingNumber = (rating?: Rating): number => rating ? RATINGS.indexOf(rating) + 1 : 0;
/** The part that belongs to such a number. */
export const ratingOf = (number: number): Rating | undefined => RATINGS[Math.round(number) - 1];
/** Torques in percent, where no table gives them, and where the turning by hand begins: take-off and the go-around 100;
 * climb and cruise after data/do328-110.json; estimates. */
const TORQUES: Readonly<Record<Rating, number>> = { "T/O": 100, CLB: 85, CRZ: 85.5, LDG: 100, SE: 100 };
/** Knots. Those of climb, cruise, landing and one engine are the examples of AOM volume 2, PDF pages 693 and 694; the
 * take-off speeds are estimates for a middle weight. */
const SPEEDS: Readonly<Record<Speed, number>> = {
  v1: 105, vr: 107, v2: 113, vcl: 180, vc: 237, vlrng: 195, vstd: 222, vflo: 140, vref: 115, vsec: 132,
};
/** The speeds that belong to each part of the flight, by the menu that sets them (PDF pages 693 and 694). */
const SHOWN: Readonly<Record<Rating, readonly Speed[]>> = {
  "T/O": ["v1", "vr", "v2"], CLB: ["vcl"], CRZ: ["vc", "vlrng"], LDG: ["vref", "vflo"], SE: ["vsec"],
};

export class Refs {
  rating?: Rating;
  /** After a go-around, until a part of the flight is chosen: VREF alone, with the flaps as they are. */
  missed = false;
  flapsNow = 0;
  flapsUp = 12;
  flapsDown = 20;
  readonly speeds: Record<Speed, number> = { ...SPEEDS };
  /** The torque set by hand, and whether it is used instead of the computed one. */
  readonly manual: Record<Rating, number> = { ...TORQUES };
  readonly byHand: Partial<Record<Rating, boolean>> = {};
  /** No sensor gives the temperature, so there is no computed torque: quick reference handbook, PDF page 297. */
  blind = false;
  /** Set by hand; else the sensed temperature counts. */
  celsius?: number;
  /** What the sensors say: feet of pressure height, and Celsius. */
  sensed: readonly [feet: number, celsius: number] = [0, 15];

  /** Where the torque bug stands. */
  get target(): number | undefined {
    if (!this.rating) return undefined;
    return this.byHand[this.rating] ? this.manual[this.rating] : this.computed(this.rating);
  }
  computed(rating: Rating): number | undefined {
    if (this.blind) return undefined;
    // the table of the go-around (AOM volume 1, PDF pages 291 to 297) stays within 2 % of the one for the take-off
    return rating === "T/O" || rating === "LDG"
      ? Math.round(takeOffTorque(this.sensed[0], this.celsius ?? this.sensed[1]) * 10) / 10 : TORQUES[rating];
  }
  /** What the other screens need of the chosen part of the flight, as [variable, number], 0 for none: the speeds for
   * the bugs of the flight displays, the flaps that belong to them, and the torque. FSC, the final segment's climb
   * speed, has no key of its own: that it is VSEC is an estimate. */
  told(): [string, number][] {
    const { rating } = this, flaps = this.missed ? this.flapsNow : rating === "T/O" ? this.flapsUp : rating === "LDG" ? this.flapsDown : 0;
    return [...this.bugs(), ["L:DO328_VFSC", rating === "T/O" ? this.speeds.vsec : 0],
      ["L:DO328_REF_RATING", ratingNumber(rating)], ["L:DO328_REF_FLAPS", flaps],
      ["L:DO328_REF_TORQUE", this.target ?? 0]];
  }
  private bugs(): [string, number][] {
    const shown = this.rating ? SHOWN[this.rating] : [];
    const all = RATINGS.reduce<readonly Speed[]>((some, rating) => [...some, ...SHOWN[rating]], []);
    return all.map(speed =>
      ["L:DO328_" + speed.toUpperCase(), shown.includes(speed) && !(this.missed && speed === "vflo") ? this.speeds[speed] : 0]);
  }
  /** A go-around: what was chosen goes, VREF stays in view and the torque bug moves to the one of the landing. PDF page
   * 694. */
  goAround(): void {
    this.rating = "LDG";
    this.missed = true;
  }
  /** After a landing all of it is void (PDF page 692). */
  clear(): void {
    this.rating = this.celsius = undefined;
    this.missed = false;
    this.flapsUp = 12;
    this.flapsDown = 20;
    Object.assign(this.speeds, SPEEDS);
    Object.assign(this.manual, TORQUES);
    for (const rating of RATINGS) this.byHand[rating] = false;
  }

  /** Turns a value by some clicks of the knob. The speeds keep their order: V1 up to VR up to V2, VC 5 kt over VSEC
   * and VFLO 3 kt over VREF. */
  turn(what: Setting, clicks: number, sensed: number): void {
    const { speeds } = this;
    if (what === "flapsUp") this.flapsUp = clicks > 0 ? 20 : clicks < 0 ? 12 : this.flapsUp;
    else if (what === "flapsDown") this.flapsDown = clicks > 0 ? 32 : clicks < 0 ? 20 : this.flapsDown;
    else if (what === "torque") {
      if (this.rating) this.manual[this.rating] = clamp(this.manual[this.rating] + clicks * 0.1, 0, 120);
    } else if (what === "celsius" || what === "fahrenheit") {
      const step = what === "celsius" ? clicks : clicks / 1.8;
      this.celsius = clamp((this.celsius ?? Math.round(sensed)) + step, -60, 60);
    } else {
      const least: Partial<Record<Speed, number>> = { vr: speeds.v1, v2: speeds.vr, vc: speeds.vsec + 5,
        vflo: speeds.vref + 3 };
      const most: Partial<Record<Speed, number>> = { v1: speeds.vr, vr: speeds.v2, vsec: speeds.vc - 5,
        vref: speeds.vflo - 3 };
      speeds[what] = clamp(speeds[what] + clicks, least[what] ?? 60, most[what] ?? 270);
    }
  }
}
