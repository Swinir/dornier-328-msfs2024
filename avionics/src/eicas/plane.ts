/** The aircraft as the messages and gauges ask about it: both sides, the phase of the flight, and what only time
 * tells (an engine that stopped by itself, the air since lift-off). */
import { type Seen, type Side, side, type Whole } from "./sources.ts";

/** Below this NH an engine counts as not running (AOM volume 2, PDF pages 83 to 86). */
export const RUNS = 64;
export const KILO = 0.45359237;
/** Take-off mode ends at this height over the field, or so long after lift-off (PDF pages 84 and 330). */
const CLIMBED = 400, LONG = 20;

export interface Plane extends Whole {
  readonly sides: readonly [Side, Side];
  /** Both engines stand; and each inhibit phase: 1 parked, 2 take-off, 3 landing. */
  readonly stopped: boolean;
  readonly phases: readonly [boolean, boolean, boolean];
  /** Engines that ran and stopped although their levers ask for power. */
  readonly failed: readonly [boolean, boolean];
  /** On the ground with the power levers up for take-off, or the test button held. */
  readonly leaving: boolean;
  /** Before the 400 ft or 20 seconds after lift-off. */
  readonly low: boolean;
  /** Slowed down after a flight: true once. */
  readonly landed: boolean;
}

export class Past {
  private field = 0;
  private air = 0;
  private wheels = 0;
  private flown = false;
  private takeoff = false;
  private landing = false;
  private readonly ran = [false, false];

  look(seen: Seen, seconds: number): Plane {
    const sides = [side(seen, 1), side(seen, 2)] as const, [left, right] = sides;
    const ground = seen.ground > 0.5, stopped = left.nh < RUNS && right.nh < RUNS;
    this.air = ground ? 0 : this.air + seconds;
    this.wheels = ground ? this.wheels + seconds : 0;
    if (ground) this.field = seen.altitude;
    const low = ground || this.air < LONG && seen.altitude < this.field + CLIMBED;
    const landed = ground && this.flown && left.np < 70 && right.np < 70;      // page 690
    this.flown = !ground || this.flown && !landed;

    // take-off and landing phases: the values of PDF pages 84 to 86
    const strong = left.tq >= 51 && right.tq >= 51;
    if (strong && seen.speed >= 70 && ground) this.takeoff = true;
    if (left.tq <= 50 || right.tq <= 50 || seen.speed <= 70 || !low) this.takeoff = false;
    const down = Math.min(seen.gearLeft, seen.gearNose, seen.gearRight) > 99;
    if (left.tq < 51 && right.tq < 51 && down && seen.height < 300 && !ground) this.landing = true;
    if (left.tq >= 51 || right.tq >= 51 || !down || seen.height >= 310 || this.wheels >= 5
      || ground && seen.speed <= 70) this.landing = false;

    const failed = sides.map((one, i) => {
      if (one.condition < 10) this.ran[i] = false;               // the lever has cut the fuel
      else if (one.nh > RUNS) this.ran[i] = true;
      return (this.ran[i] || !ground) && one.condition >= 10 && one.nh < 40;
    });
    return {
      ...seen, sides, stopped, phases: [ground && stopped, this.takeoff, this.landing], low, landed,
      failed: [failed[0], failed[1]],
      leaving: ground && (seen.testConfig > 0.5 || left.power > 60 && right.power > 60),   // 60 %: estimate
    };
  }
}

/** How long something has held, by name: many limits count only after some seconds. */
export class Held {
  private readonly times = new Map<string, number>();

  /** The seconds that it has held; 0 when it does not. */
  time(name: string, holds: boolean, seconds: number): number {
    const gone = holds ? (this.times.get(name) ?? 0) + seconds : 0;
    this.times.set(name, gone);
    return gone;
  }
}
