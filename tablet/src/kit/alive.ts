/** Whether the module of the systems runs: it counts its steps in L:DO328_SYSTEMS_STEPS, 20 a second. */

/** Never: it has not made a step, so nothing is known. Still: it has, but makes no more. */
export type Pulse = "never" | "still" | "running";

/** Seconds without a step after which the values count as standing still. */
const PATIENCE = 3;

export class Alive {
  private steps = 0;
  private quiet = 0;

  /** The state, `seconds` after the last look. */
  look(steps: number, seconds: number): Pulse {
    this.quiet = steps === this.steps ? this.quiet + seconds : 0;
    this.steps = steps;
    return steps <= 0 ? "never" : this.quiet >= PATIENCE ? "still" : "running";
  }
}
