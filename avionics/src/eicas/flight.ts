/** The lower right: the cabin, the trims and the flaps. AOM volume 2, PDF pages 641 to 644 and 330 to 332. */
import { cabinColours, cabinOf, told } from "../kit/air.ts";
import type { Colour } from "../kit/colours.ts";
import { clamp, follow, nearest } from "../kit/numbers.ts";
import { TAB, tab } from "../kit/trim.ts";
import { on } from "./message.ts";
import type { Plane } from "./plane.ts";

export interface Flight {
  readonly cabin: { readonly altitude: string; readonly climbs: boolean; readonly rate: string; readonly heat: string;
    readonly colour: Colour; readonly heights: Colour; readonly rates: Colour };
  /** Aileron and rudder -1 to 1, the elevator in degrees; undefined without a signal: its pointer goes. `band`: the
   * green take-off range shows. */
  readonly trims: { readonly aileron?: number; readonly rudder?: number; readonly elevator?: number;
    readonly band: boolean; readonly colour: Colour;
    /** The two channels disagree on the elevator: a ? at its pointer. */
    readonly doubt: boolean;
    /** AIL MISTRIM with the autopilot on: a green arrow the way to trim, 1 right (page 648 and handbook, page 238). */
    readonly arrow?: 1 | -1;
    /** The right tab in degrees, once it is two degrees or more from the left one: page 644. */
    readonly right?: number };
  readonly flaps: { readonly angles: readonly [number?, number?]; readonly colours: readonly [Colour, Colour];
    /** The position asked for, while the flaps are not there. */
    readonly asked?: number };
}
/** The elevator trim's scale and its take-off range, degrees (pages 643 and 644). */
export const PITCH = { low: -TAB.down, high: TAB.up, from: 4.5, to: 10.5 } as const;
/** The flap lever's positions, degrees. */
export const DETENTS = [0, 12, 20, 32] as const;

/** Our systems tell the cabin's temperature. Without them, with a pack running it goes to what the knob asks for,
 * 18 to 30 degrees, * and else to the air outside, slowly. An estimate. */
export class Cabin {
  private heat?: number;

  step(plane: Plane, seconds: number): number {
    if (told(plane)) return plane.cabinHeat;
    const blown = plane.sides.some(one => one.nh > 64 && on(one.bleed) && !on(one.packOff));
    const wanted = blown ? 18 + clamp(plane.cabinKnob, 0, 100) * 0.12 : clamp(plane.outside, -40, 50);
    this.heat = this.heat === undefined ? wanted : follow(this.heat, wanted, seconds, blown ? 300 : 1800);
    return this.heat;
  }
}

/** Without data: amber dashes, no pointers and no flaps (quick reference handbook, PDF pages 258 and 259). */
const NOTHING: Flight = {
  cabin: { altitude: "-----", climbs: true, rate: "----", heat: "--", colour: "amber", heights: "amber",
    rates: "amber" },
  trims: { band: false, colour: "white", doubt: false }, flaps: { angles: [], colours: ["amber", "amber"] },
};

/** `takeoff` is the take-off mode: T/O chosen on the menu, until some height after lift-off. */
export function flight(plane: Plane, heat: number, takeoff: boolean, takeoffFlaps: number,
  doubt = false): Flight {
  if (!plane.acquired.includes(true)) return NOTHING;                                  // either unit has them
  const cabin = cabinOf(plane), rate = clamp(nearest(cabin.rate, 50), -9950, 9950);
  const told = (signal: number, value: number) => on(signal) ? value : undefined;
  const parted = on(plane.tabsApart);
  const [elevator, right] = [parted ? plane.tab1 : tab(plane.elevatorTrim), plane.tab2]
    .map(it => clamp(it, PITCH.low, PITCH.high));
  const band = takeoff && Math.abs(plane.flapLeft - takeoffFlaps) < 1;
  const asked = DETENTS[clamp(Math.round(plane.flapLever), 0, 3)];
  const angles = [plane.flapLeft, plane.flapRight].map(it => clamp(it, 0, 32));
  // out too far is as wrong as not far enough: page 644
  const colours = angles.map((it): Colour => takeoff && Math.abs(it - takeoffFlaps) > 0.5 ? "amber" : "cyan");
  return {
    cabin: {
      altitude: String(clamp(nearest(cabin.altitude, 50), -1000, 25000) || 0), climbs: rate >= 0,
      rate: String(Math.abs(rate)), heat: heat.toFixed(0), colour: "white", ...cabinColours(cabin.altitude, cabin.rate),
    },
    trims: {
      aileron: told(plane.aileronSignal, clamp(plane.aileronTrim / 100, -1, 1)),
      rudder: told(plane.rudderSignal, clamp(plane.rudderTrim / 100, -1, 1)),
      arrow: Math.abs(plane.rollMistrim) > 0.5 ? (plane.rollMistrim > 0 ? 1 : -1) : undefined,
      elevator: told(plane.elevatorSignal1, elevator), band,                             // the left tab's
      right: parted ? told(plane.elevatorSignal2, right) : undefined,
      colour: parted ? "amber" : band && elevator >= PITCH.from && elevator <= PITCH.to ? "green" : "white", doubt,
    },
    flaps: {
      angles: [angles[0], angles[1]], colours: [colours[0], colours[1]],
      asked: angles.some(it => Math.abs(it - asked) > 0.5) ? asked : undefined,
    },
  };
}
