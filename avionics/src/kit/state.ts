/** The cockpit and the fuel come back as their livery was left. One screen of the cockpit holds a keeper: once the flight has
 * settled, and if it began cold on the ground, it puts the switches where they were, and from then on it keeps where
 * they are, and the fuel in each tank, in the simulator's store. The tablet switches it off (L:DO328_STATE_OFF), has failed parts kept too
 * (L:DO328_STATE_FAILURES) and forgets a livery (L:DO328_STATE_FORGET). */
import { FAULTS, SAVED, SWITCHED, TANKS } from "./saved.ts";
import { type Shelf, simShelf } from "./shelf.ts";

/** Seconds of the flight before anything is restored: a flight that begins on the runway has its engines running only
 * a moment after the aircraft is loaded, and the systems put the switches of a parked one first. Estimate. */
export const SETTLE = 8;
const VERSION = 1;
/** A `L:DO328_FAIL_<NAME>` of a part that has failed now: for good, or until a reset. From 3 it is a plan. */
const gone = (value: unknown): value is number => value === 1 || value === 2;

export interface Sim {
  read(name: string, unit: string): number | string;
  write(name: string, value: number, unit?: string): void;
  /** Whether the flight runs: not while it loads or waits at "Ready to fly". */
  flying(): boolean;
}

/** Every variable that is kept, with its unit. */
const KEPT: readonly (readonly [string, string])[] = [...SAVED.map(name => ["L:DO328_" + name, "number"] as const),
  ...SWITCHED.map(one => [one.variable, "bool"] as const), ...TANKS.map(name => [name, "gallons"] as const)];

export class Keeper {
  private began: number | undefined;
  private restored = false;
  private saved = "";
  private readonly sim: Sim;
  private readonly shelf: (key: string) => Shelf;

  constructor(sim: Sim, shelf: (key: string) => Shelf = simShelf) {
    this.sim = sim;
    this.shelf = shelf;
  }

  private number(name: string, unit = "number"): number {
    return Number(this.sim.read(name, unit)) || 0;
  }

  /** Whether the player wants failed parts to stay failed. */
  private failures(): boolean {
    return this.number("L:DO328_STATE_FAILURES") > 0.5;
  }

  /** Once a second is often enough. */
  step(): void {
    // before the flight runs a parked aircraft is not yet on the ground: nothing is to be kept or judged
    if (!this.sim.flying()) return;
    const time = this.number("E:SIMULATION TIME", "seconds");
    this.began ??= time;
    const forget = this.number("L:DO328_STATE_FORGET") > 0.5, off = this.number("L:DO328_STATE_OFF") > 0.5;
    if (!forget && (off || time - this.began < SETTLE)) return;
    const shelf = this.shelf("DO328_STATE:" + (String(this.sim.read("A:LIVERY NAME", "string") || "") || "default"));
    if (forget) {
      if (this.saved !== "forgotten") shelf.write("");
      this.saved = "forgotten";
      return;
    }
    if (!this.restored) {
      this.restored = true;
      const cold = this.number("SIM ON GROUND", "bool") > 0.5
        && [1, 2].every(n => this.number("GENERAL ENG COMBUSTION:" + n, "bool") < 0.5);
      if (cold) {
        this.restore(shelf.read());
        return;                                             // what was put back is read from the next second on
      }
    }
    const values: Record<string, number> = {};
    for (const [name, unit] of KEPT) values[name] = this.number(name, unit);
    if (this.failures()) for (const name of FAULTS) {
      const value = this.number("L:DO328_FAIL_" + name);
      if (gone(value)) values["L:DO328_FAIL_" + name] = value;
    }
    const words = JSON.stringify({ version: VERSION, values });
    if (words !== this.saved) shelf.write(this.saved = words);
  }

  /** Puts back what the words hold; what cannot be read stays as it is. */
  private restore(words: string | null): void {
    let all: Record<string, unknown> = {};
    try {
      const record = Object(JSON.parse(words || "{}"));
      if (record.version === VERSION) all = Object(record.values);
    } catch { /* nothing is known */ }
    const differs = (name: string, unit: string): number | undefined => {
      const value = all[name];
      return typeof value === "number" && Number.isFinite(value) && value !== this.number(name, unit)
        ? value : undefined;
    };
    for (const name of SAVED) {
      const value = differs("L:DO328_" + name, "number");
      if (value !== undefined) this.sim.write("L:DO328_" + name, value);
    }
    if (this.failures()) for (const name of FAULTS) {
      const value = all["L:DO328_FAIL_" + name];
      if (gone(value)) this.sim.write("L:DO328_FAIL_" + name, value);
    }
    for (const name of TANKS) {
      const value = differs(name, "gallons");
      if (value !== undefined) this.sim.write(name, value, "gallons");
    }
    for (const { variable, event, index } of SWITCHED) {
      const value = differs(variable, "bool");
      if (value !== undefined) this.sim.write(event ? "K:" + event : variable, event ? index ?? value : value);
    }
  }
}
