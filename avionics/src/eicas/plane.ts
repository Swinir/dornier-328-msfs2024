/** The aircraft as the messages and gauges ask about it: both sides, the phase of the flight, and what only time
 * tells (an engine that stopped by itself, the air since lift-off). */
import { acquired, generator, turned, unit, warner } from "../kit/health.ts";
import { stands } from "../kit/hydraulics.ts";
import { failed as gone, Limiter, type Told } from "../kit/limiter.ts";
import { tab } from "../kit/trim.ts";
import { type Differs, trimOf, unitOf } from "./monitor.ts";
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
  /** Before the 400 ft or 20 seconds after lift-off. */
  readonly low: boolean;
  /** Slowed down after a flight: true once. */
  readonly landed: boolean;
  readonly limiter: Told;
  /** What each data acquisition unit compares, and whether its data arrive. */
  readonly differs: readonly [Differs, Differs];
  readonly trimDiffers: boolean;
  readonly acquired: readonly [boolean, boolean];
  /** Whether the symbol generator that draws this screen works, and the warning computer that fills its window. */
  readonly drawn: boolean;
  readonly warned: boolean;
  /** The first warning computer has lost its cautions, and the second one still has them. */
  readonly deaf: boolean;
}

export class Past {
  private field = 0;
  private air = 0;
  private wheels = 0;
  private flown = false;
  private landing = false;
  private readonly ran = [false, false];
  private readonly limiter = new Limiter();

  look(seen: Seen, seconds: number): Plane {
    const differs = [unitOf(seen, 1), unitOf(seen, 2)] as const;
    const arrive = [acquired(seen, 1), acquired(seen, 2)] as const;
    const sides = [{ ...side(seen, 1), ...differs[0].values }, { ...side(seen, 2), ...differs[1].values }] as const;
    const [left, right] = sides, from = unit(turned(seen, "sourceSg"), 1);
    const ground = stands(seen), stopped = left.nh < RUNS && right.nh < RUNS;
    this.air = ground ? 0 : this.air + seconds;
    this.wheels = ground ? this.wheels + seconds : 0;
    if (ground) this.field = seen.altitude;
    const low = ground || this.air < LONG && seen.altitude < this.field + CLIMBED;
    const landed = ground && this.flown && left.np < 70 && right.np < 70;      // page 690
    this.flown = !ground || this.flown && !landed;

    // the landing phase: the values of PDF pages 85 and 86. The systems have the one of the take-off, for the chimes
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
      ...seen, ground: Number(ground), sides, stopped, low, landed,
      phases: [ground && stopped, seen.takeoffPhase > 0.5, this.landing],
      failed: [failed[0], failed[1]], limiter: this.limiter.step(seen, seen.speed),
      differs, trimDiffers: trimOf(seen, tab(seen.elevatorTrim)), acquired: arrive, drawn: generator(seen, from),
      warned: warner(seen, from) && arrive.includes(true),
      deaf: gone(seen.warningsApart) && warner(seen, 1) && warner(seen, 2),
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
