/** Holding patterns, as the flight management unit keeps them and the map draws them. */
import { beyond, type Spot } from "./geo.ts";

/** Its true course towards the place, the side of the turns, the length of its straight legs in miles. */
export interface Hold { readonly course: number; readonly turn: "L" | "R"; readonly miles: number }

/** From HIGH feet on the legs are longer, in minutes, and flown faster, in knots. */
const HIGH = 14000, LOW_LEG = { minutes: 1, knots: 250 }, HIGH_LEG = { minutes: 1.5, knots: 350 };
export const legAt = (feet: number) => feet >= HIGH ? HIGH_LEG : LOW_LEG;
/** Half the width of the pattern in miles, for turns of three degrees a second: estimate. */
const radius = (feet: number): number => legAt(feet).knots / (60 * Math.PI);
/** Degrees between two points of a turn. */
const STEP = 15;

/** The way round as a closed line that begins and ends at the place. */
export function racetrack(at: Spot, { course, turn, miles }: Hold, feet: number): Spot[] {
  const side = turn === "R" ? 90 : -90, wide = radius(feet), way: Spot[] = [at];
  const half = (middle: Spot, from: number) => {
    for (let angle = STEP; angle <= 180; angle += STEP) way.push(beyond(middle, from + Math.sign(side) * angle, wide));
  };
  const near = beyond(at, course + side, wide);
  half(near, course - side);
  half(beyond(near, course + 180, miles), course + side);
  return [...way, at];
}

/** One number for a pattern, 0 for none: course and tenths of a mile, negative for left turns. */
export const packHold = (hold: Hold | undefined): number => hold
  ? (Math.round(hold.miles * 10) * 1000 + Math.round((hold.course % 360 + 360) % 360)) * (hold.turn === "R" ? 1 : -1) : 0;
export function unpackHold(value: number): Hold | undefined {
  const size = Math.abs(Math.round(value)), miles = Math.floor(size / 1000) / 10;
  return miles > 0 ? { course: size % 1000, turn: value > 0 ? "R" : "L", miles } : undefined;
}
