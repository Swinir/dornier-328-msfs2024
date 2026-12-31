/** Small things that several parts of the picture remember. */
import { blink } from "../kit/numbers.ts";

/** A caution that flashes when it comes on and then stays: 5 seconds, PDF pages 520 and 547. */
export class Flash {
  private gone = 0;
  private readonly lasting: number;

  constructor(lasting = 5) {
    this.lasting = lasting;
  }

  /** Whether it is lit now. */
  lit(active: boolean, seconds: number): boolean {
    if (!active) {
      this.gone = 0;
      return false;
    }
    this.gone += seconds;
    return this.gone >= this.lasting || blink(this.gone);
  }
}

/** A value set with a knob: after power up on the ground it is unknown until the knob is turned, PDF page 505. */
export class Setting {
  private first: number | undefined;
  private known = false;

  /** `heard`: a display controller works. Without one nothing chosen is known: page 614. */
  read(value: number, ground: boolean, heard = true): number | undefined {
    if (this.first === undefined) {
      this.first = value;
      this.known = !ground;
    }
    this.known ||= value !== this.first;
    return this.known && heard ? value : undefined;
  }
}

/** One wheel of a counter: its figure, and how far it has rolled towards the next one, 0 to 1. */
export interface Wheel { readonly digit: number; readonly roll: number }

/** The wheels above the last one, highest first. They roll while the last wheel goes from `from` to `turn`, its whole
 * turn: 9 to 10 knots, or 80 to 100 ft. */
export function wheels(value: number, turn: number, from: number, count: number): Wheel[] {
  const found: Wheel[] = [];
  let carry = Math.max(0, (value % turn - from) / (turn - from)), rest = Math.floor(value / turn);
  for (let i = 0; i < count; i++) {
    const digit = rest % 10;
    found.unshift({ digit, roll: carry });
    if (digit !== 9) carry = 0;
    rest = Math.floor(rest / 10);
  }
  return found;
}
