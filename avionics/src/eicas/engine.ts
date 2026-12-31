/** Everything on the left: the gauges of both engines, the lights between them, oil and fuel. */
import type { Colour } from "../kit/colours.ts";
import { CALCULATED, NOTHING } from "../kit/fuel.ts";
import { clamp } from "../kit/numbers.ts";
import { NL, spool } from "../kit/spool.ts";
import { type Gauge, generator, heat, propeller, synchronised, torque } from "./gauges.ts";
import type { Compared, Marks } from "./monitor.ts";
import { type Held, KILO, type Plane, RUNS } from "./plane.ts";
import type { Side } from "./sources.ts";

/** A flat scale: the pointer from 0 to 1, none without data. `band` paints a range thick, from and to on the scale, while
 * the value is in
 * it. */
export interface Band { readonly from: number; readonly to: number; readonly colour: Colour }
export interface Flat { readonly at?: number; readonly colour: Colour; readonly band?: Band }
export interface Engine {
  readonly gauges: readonly [Gauge, Gauge, Gauge, Gauge];
  readonly igniting: boolean;
  readonly beta: boolean;
  readonly low?: Colour;
  readonly oilHeat: Flat;
  readonly oilPress: Flat;
  readonly flow: string;
  readonly flowColour?: Colour;
  readonly fuel: string;
  readonly fuelColour: Colour;
  /** The values with a ? now: monitor.ts. */
  readonly doubts: readonly Compared[];
}
export interface Engines { readonly sides: readonly [Engine, Engine]; readonly sync: boolean }

/** Ends of the flat scales: degrees Celsius (PDF page 635) and psi (page 636; its upper end is an estimate). */
export const OIL_HEAT = { low: -54, cold: 45, warm: 115, hot: 125, high: 150 } as const;
export const OIL_PRESS = { low: 0, least: 40, good: 55, much: 65, high: 70 } as const;
/** Pounds in a feeder tank: below this FEED TANK LOW comes (page 374). With it, and with FUEL LEVEL LOW, the fuel
 * figure turns amber. */
export const LOW_FEED = 170;
/** Below this blade angle the propeller is in the beta range: data/do328-110.json. */
export const BETA = 12.5;
const DOUBTS: readonly Compared[] = ["tq", "np", "itt", "nh", "oilHeat", "oilPress", "fuel"];
const share = (value: number, { low, high }: { low: number; high: number }) =>
  clamp((value - low) / (high - low), 0, 1);

export function oilHeat({ oilHeat: value }: Pick<Side, "oilHeat">, held: Held, name: string, seconds: number): Flat {
  const { cold, warm, hot } = OIL_HEAT, long = held.time(name + "oil", value > warm, seconds) > 20 * 60;
  const colour = value > hot || long ? "red" : value < cold || value > warm ? "amber" : "white";
  const { low, high } = OIL_HEAT, ranges = [[low, cold], [cold, warm], [warm, hot], [hot, high]] as const;
  const [from, to] = ranges[value < cold ? 0 : value <= warm ? 1 : value <= hot ? 2 : 3];
  return { at: share(value, OIL_HEAT), colour, band: colour === "white" ? undefined : { from, to, colour } };
}
export function oilPress({ oilPress: value, nh }: Pick<Side, "oilPress" | "nh">, held: Held, name: string,
  seconds: number): Flat {
  const { least, good, much } = OIL_PRESS;
  const { low, high } = OIL_PRESS, fast = nh > 75, bad = value <= least;
  const off = held.time(name + "press", value > much || fast && value < good, seconds) > 20;
  const [from, to] = bad ? [low, least] : value < good ? [least, good] : [much, high];
  // with the engine slow the lowest range is red at once, with it fast amber after 20 seconds
  const colour = bad && !fast ? "red" as const : off ? "amber" as const : undefined;
  return { at: share(value, OIL_PRESS), colour: bad ? "red" : off ? "amber" : "white",
    band: colour && { from, to, colour } };
}

/** An engine whose data acquisition unit is silent: scales without pointers, and amber dashes (page 639). */
function silent(made: Engine): Engine {
  const [torque, propeller, heat, generator] = made.gauges.map(one =>
    ({ ...one, figure: "---", colour: "amber" as const, pointer: undefined }));
  return { ...made, gauges: [torque, { ...propeller, syncs: undefined }, heat, generator], igniting: false, beta: false,
    low: undefined, oilHeat: { colour: "amber" }, oilPress: { colour: "amber" }, flow: "---", flowColour: "amber",
    fuel: "----",
    fuelColour: "amber", doubts: [] };
}

export function engines(plane: Plane, held: Held, marks: Marks, seconds: number, clock: number,
  target?: number): Engines {
  const made = plane.sides.map((one, i): Engine => {
    const { marks: apart } = plane.differs[i];
    const other = plane.sides[1 - i], name = String(i);
    const low = spool(one.nh), over = held.time(name + "low", low > NL.most, seconds) > NL.seconds;
    const little = one.fuelLow > 0.5 || one.feeder < LOW_FEED;
    const shown: Engine = {
      gauges: [torque(one, held, name, seconds, target, clock % 1 >= 0.5), propeller(one, other),
        heat(one, held, name, seconds), generator(one)],
      igniting: one.igniting > 0.5,
      beta: one.np > 5 && one.blade < BETA,
      low: one.nh < RUNS ? "amber" : over || low > NL.short ? "red" : undefined,
      oilHeat: oilHeat(one, held, name, seconds), oilPress: oilPress(one, held, name, seconds),
      flow: String(Math.round(clamp(one.flow * KILO, 0, 9990) / 10) * 10),
      // a failed gauge leaves dashes or, with a C, what is worked out (page 375)
      fuel: one.fuelShown === NOTHING ? "----"
        : Math.round(clamp(one.fuel * KILO, 0, 9990) / 10) * 10 + (one.fuelShown === CALCULATED ? "C" : ""),
      fuelColour: little || one.fuelShown > 0 ? "amber" : "white",
      doubts: DOUBTS.filter(key => marks.lit(key + name, apart.includes(key), seconds)),
    };
    return plane.acquired[i] ? shown : silent(shown);
  });
  return { sides: [made[0], made[1]],
    sync: !plane.acquired.includes(false) && synchronised(plane.sides[0], plane.sides[1]) };
}
