/** What a row of the message tables is. */
import type { Plane } from "./plane.ts";
import type { Side } from "./sources.ts";

export type Level = "amber" | "cyan";
export interface Message {
  /** At most 18 letters. In a message of the sides # becomes L, R or L-R, in a numbered one 1 or 2. */
  readonly words: string;
  /** Looked at once for each side: "LR" makes one line of both, "12" a line for each. */
  readonly each?: "LR" | "12";
  /** The phases in which a new one is held back: 1 parked with both engines off, 2 take-off, 3 landing. */
  readonly held: string;
  /** PDF page of AOM volume 2. */
  readonly page: number;
  /** Seconds that the condition must hold, and that the message stays after it. */
  readonly wait?: number;
  readonly stay?: number;
  /** `one` is the side asked about (the left one in a message without sides), `other` the opposite one. */
  when(plane: Plane, one: Side, other: Side, index: 0 | 1): boolean;
}
/** The variables of ours and the simulator's switches: 1 is on. */
export const on = (value: number): boolean => value > 0.5;
