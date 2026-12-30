/** Where the parts and wires of a schematic lie on a sheet of a given size. */
import type { Part, Place, Scheme, Wire } from "./scheme.ts";

export interface Box { readonly x: number; readonly y: number; readonly wide: number; readonly high: number }
export type Spot = readonly [x: number, y: number];
export interface Sheet { readonly wide: number; readonly high: number }

/** How much of a cell a part takes, and the most and the least height that its two lines of text need. */
const WIDE = 0.86, HIGH = 0.56, LEAST = 70, MOST = 100;

const cell = (scheme: Scheme, sheet: Sheet): Spot => [sheet.wide / scheme.columns, sheet.high / scheme.rows];

export function spot(scheme: Scheme, sheet: Sheet, [column, row]: Place): Spot {
  const [wide, high] = cell(scheme, sheet);
  return [(column + 0.5) * wide, (row + 0.5) * high];
}

export function box(scheme: Scheme, sheet: Sheet, part: Part): Box {
  const [wide, high] = cell(scheme, sheet), [column, row] = part.at;
  const [from, to] = part.span ?? [column - WIDE / 2, column + WIDE / 2];
  const tall = Math.min(MOST, Math.max(LEAST, HIGH * high));
  return { x: (from + 0.5) * wide, y: (row + 0.5) * high - tall / 2, wide: (to - from) * wide, high: tall };
}

/** The point where the way from `inside` a box to `next` leaves it. Ways run level or upright. */
function edge({ x, y, wide, high }: Box, inside: Spot, next: Spot): Spot {
  if (Math.abs(next[0] - inside[0]) < 1) return [inside[0], next[1] > inside[1] ? y + high : y];
  return [next[0] > inside[0] ? x + wide : x, inside[1]];
}

/** A wire's corners, from edge to edge. */
export function way(scheme: Scheme, sheet: Sheet, wire: Wire): Spot[] {
  const spots = wire.way.map(place => spot(scheme, sheet, place));
  const at = (id: string) => box(scheme, sheet, scheme.parts.find(part => part.id === id)!);
  const last = spots.length - 1, first = edge(at(wire.from), spots[0], spots[1]);
  const end = edge(at(wire.to), spots[last], spots[last - 1]);
  return [first, ...spots.slice(1, last), end];
}

/** The middle of a leg, its length, and whether the leg runs level. */
export function middle(corners: readonly Spot[], leg: number): { at: Spot; long: number; level: boolean } {
  const [from, to] = [corners[leg], corners[leg + 1]];
  return { at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2], level: Math.abs(from[1] - to[1]) < 1,
    long: Math.abs(from[0] - to[0]) + Math.abs(from[1] - to[1]) };
}
