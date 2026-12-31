/** The four round gauges of an engine: figures, pointers, ranges and marks with their colours. The limits and the
 * seconds until a value turns red are those of AOM volume 2, PDF pages 627 to 634. */
import type { Colour } from "../kit/colours.ts";
import { clamp } from "../kit/numbers.ts";
import { type Held, RUNS } from "./plane.ts";
import { angle, GENERATOR, HEAT, PROPELLER, type Scale, TORQUE } from "./scales.ts";
import type { Side } from "./sources.ts";

export interface Range { readonly from: number; readonly to: number; readonly colour: Colour; readonly thick?: boolean }
export interface Mark { readonly at: number; readonly colour: Colour; readonly through?: boolean }
export interface Sync { readonly at: number; readonly colour: Colour; readonly filled: boolean }
export interface Gauge {
  readonly figure: string;
  readonly colour: Colour;
  /** Gone with the data: page 639. */
  readonly pointer?: number;
  readonly ranges: readonly Range[];
  readonly marks: readonly Mark[];
  readonly bug?: number;
  readonly syncs?: readonly Sync[];
}

const figure = (value: number, high: number, places = 1) => clamp(value, 0, high).toFixed(places);
const range = (scale: Scale, from: number, to: number, colour: Colour, thick = false): Range =>
  ({ from: angle(scale, from), to: angle(scale, to), colour, thick });
const mark = (scale: Scale, value: number, colour: Colour, through = false): Mark =>
  ({ at: angle(scale, value), colour, through });

/** `target` is the torque that the menu asks for; its bug flashes when the torque is more than 3 % above it. */
export function torque({ tq }: Pick<Side, "tq">, held: Held, name: string, seconds: number, target?: number,
  flash = false): Gauge {
  const over = held.time(name + "tq", tq > 100.4, seconds), red = tq > 103 || over >= 5;
  const marks = [mark(TORQUE, 0, "white", true)];
  for (let ten = 10; ten < 100; ten += 10) marks.push(mark(TORQUE, ten, "white"));
  marks.push(mark(TORQUE, 100, "red", true));
  const ranges = [range(TORQUE, 0, 100, "white")];
  if (over > 0) ranges.push(range(TORQUE, 100, 120, "red", true));
  const hidden = target === undefined || flash && tq > target + 3;
  return {
    figure: figure(tq, 161), colour: red ? "red" : "white", pointer: angle(TORQUE, tq), ranges, marks,
    bug: hidden ? undefined : angle(TORQUE, target),
  };
}

/** The synchroniser holds both propellers near 1,050 or 1,100 rpm: 81 and 84 % (PDF pages 630 and 997). */
const CATCH = [{ at: 1050 / 13, low: 1030 / 13, high: 1075 / 13 }, { at: 1100 / 13, low: 1085 / 13, high: 1110 / 13 }];
const caught = (one: Side, { low, high }: { low: number; high: number }) => one.np >= low && one.np <= high;
export const synchronised = (one: Side, other: Side): boolean =>
  one.sync > 0.5 && CATCH.some(near => caught(one, near) && caught(other, near));

export function propeller(one: Side, other: Side): Gauge {
  const { np } = one, slow = np >= 26.9 && np < 46.2, fast = np > 102.5;
  const ranges = [range(PROPELLER, 0, 26.9, "white"), range(PROPELLER, 26.9, 46.2, "amber"),
    range(PROPELLER, 46.2, 102.5, "white")];
  if (fast) ranges.push(range(PROPELLER, 102.5, 110, "red", true));
  return {
    figure: figure(np, 200), colour: fast ? "red" : slow ? "amber" : "white", pointer: angle(PROPELLER, np), ranges,
    marks: [mark(PROPELLER, 0, "white", true), mark(PROPELLER, 26.9, "amber"), mark(PROPELLER, 46.2, "amber"),
      mark(PROPELLER, 102.5, "red", true)],
    syncs: CATCH.map(near => {
      const here = one.sync > 0.5 && caught(one, near), joined = here && caught(other, near);
      return { at: angle(PROPELLER, near.at), colour: joined ? "green" : here ? "cyan" : "white", filled: here };
    }),
  };
}

/** While an engine starts (NH below 64 %) its hot range is always shown and may be used for some seconds. */
export function heat({ itt, nh }: Pick<Side, "itt" | "nh">, held: Held, name: string, seconds: number): Gauge {
  const starting = nh < RUNS;
  const warm = held.time(name + "warm", itt > 800, seconds), hot = held.time(name + "hot", itt > 850, seconds);
  const red = warm > 20 || itt > 950 || (starting ? hot > 5 : itt > 850);
  const ranges = [range(HEAT, 0, 800, "white")];
  if (starting) ranges.push(range(HEAT, 800, 950, red ? "red" : "amber", true));
  else if (itt > 800) ranges.push(range(HEAT, 800, 850, red ? "red" : "amber", true));
  if (!starting && itt > 850) ranges.push(range(HEAT, 850, 950, "red", true));
  const marks = [mark(HEAT, 0, "white", true), mark(HEAT, 800, "amber", true)];
  if (starting) marks.push(mark(HEAT, 850, "amber", true), mark(HEAT, 950, "red", true));
  return {
    figure: figure(itt, 1200, 0), colour: red ? "red" : itt > 800 ? "amber" : "white", pointer: angle(HEAT, itt),
    ranges, marks,
  };
}

export function generator({ nh }: Pick<Side, "nh">): Gauge {
  const slow = nh < RUNS, fast = nh > 102.7;
  const ranges = [range(GENERATOR, 0, RUNS, slow ? "amber" : "white"), range(GENERATOR, RUNS, 102.7, "white")];
  if (fast) ranges.push(range(GENERATOR, 102.7, 110, "red", true));
  return {
    figure: figure(nh, 110), colour: fast ? "red" : slow ? "amber" : "white", pointer: angle(GENERATOR, nh), ranges,
    marks: [mark(GENERATOR, 0, slow ? "amber" : "white", true), mark(GENERATOR, RUNS, "amber"),
      mark(GENERATOR, 102.7, "red", true)],
  };
}
