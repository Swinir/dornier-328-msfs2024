/** Most systems are there twice, and are drawn as in a mirror: left half, right half. */
import type { Place } from "./scheme.ts";

export type Side = 0 | 1;
/** As the systems call them in the names of their variables. */
export const SIDES = ["LH", "RH"] as const;
export const WORDS = ["left", "right"] as const;

/** How the left side's columns lie on this one, in a schematic of five columns. */
export const mirror = (side: Side) => (column: number): number => side ? 4 - column : column;
/** The same for a way. */
export const mirrored = (side: Side, ...places: readonly Place[]): readonly Place[] =>
  places.map(([column, row]) => [mirror(side)(column), row]);
/** The same for what a wide part spans. */
export const spanned = (side: Side, from: number, to: number): readonly [number, number] =>
  side ? [4 - to, 4 - from] : [from, to];
export const both = <T>(make: (side: Side) => readonly T[]): readonly T[] => [...make(0), ...make(1)];
