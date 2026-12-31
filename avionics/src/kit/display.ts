/** What a screen is: the simulator's values that it reads, how they become a picture, and how that is drawn.
 *
 * Only `draw` touches the canvas, and only sim.ts the simulator, so all the rest is tested with Node alone. */
import type { Pen } from "./pen.ts";
import type { Fix } from "./route.ts";

/** A value of the simulator: its name ("AIRSPEED INDICATED", "L:DO328_CRS_L", "NAV CDI:1") and unit. The unit
 * "string" gives a text, the unit "route" the simulator's flight plan, whatever the name, and the unit "supply" 1 or 0
 * for power on our buses (supply.ts), and "guidance" a number of our flight guidance; every other one a number. For a variable that our systems write, `instead` has
 * what is read while they do not run; several are added up. */
export type Source = readonly [name: string, unit: string, instead?: readonly Source[]];
export type Sources = Readonly<Record<string, Source>>;
export type Values<S extends Sources> = {
  readonly [K in keyof S]: S[K] extends readonly [string, "string"] ? string
    : S[K] extends readonly [string, "route"] ? readonly Fix[] : number;
};

/** In a field `under` a picture may ask for the simulator's radar picture beneath it: weather.ts.
 *
 * What a picture may ask the simulator to do, in a field `send`: an event ("K:COM_STBY_RADIO_SET_HZ", "Hz", ...), a
 * variable of ours or one of the simulator's that can be set. Only when something changed, never all the time. */
export type Orders = readonly (readonly [name: string, unit: string, value: number])[];

export interface Display<S extends Sources = Sources, M = unknown, P = unknown> {
  /** In pixels: the shape is that of the glass in the 3D model. */
  readonly width: number;
  readonly height: number;
  readonly sources: S;
  /** How often it is drawn, times a second. */
  readonly rate: number;
  /** Its supply (supply.ts): the screen is dark without. Left out, it is always drawn. */
  readonly power?: readonly [supply: string, unit: "supply"];
  /** What goes on behind the glass while it is dark: for the flight management unit, whose computer is elsewhere. A
   * display that has this is where the plan comes from, so it reads the simulator's own (flown.ts). */
  dark?(values: Values<S>, seconds: number): Orders;
  /** Its dimmer, 0 to 100: a variable of ours. */
  readonly dimmer?: string;
  /** A knob of ours, `variable`, that lets it show another screen's picture: by the knob's value the name of that
   * display and its side. The supply and the dimmer stay its own. The knob rests at a value that is not listed. */
  readonly stands?: { readonly variable: string;
    readonly places: Readonly<Record<number, readonly [name: string, side: number]>> };
  /** What it remembers between two pictures: menu pages, timers, filtered trends. */
  start(): M;
  /** The next picture. `seconds` have gone by since the last one. It may change the memory, nothing else. */
  step(values: Values<S>, memory: M, seconds: number): P;
  draw(pen: Pen, picture: P): void;
  /** Made-up values for tests and pictures, each complete, by name: "cruise", "ground", ... */
  readonly samples: Readonly<Record<string, Values<S>>>;
}

/** Lets TypeScript find the types of a display by itself. */
export function display<const S extends Sources, M, P>(made: Display<S, M, P>): Display<S, M, P> {
  return made;
}

/** Presses of a momentary button. The model's code holds L:DO328_<NAME> at 1 while the button is down: a press is the
 * step from 0 to 1. Keep one in the memory for each button. */
export class Press {
  private down = false;

  pressed(value: number): boolean {
    const now = value > 0.5, fresh = now && !this.down;
    this.down = now;
    return fresh;
  }
}

/** Clicks of an endless knob, whose variable goes up by 1 a click (tools/model/controls.py) and may run round from 100
 * to 0. Clicks to the right are positive. */
export class Turn {
  private last: number | undefined;
  private readonly click: number;

  constructor(click = 1) {
    this.click = click;
  }

  clicks(value: number): number {
    if (this.last === undefined) this.last = value;
    let way = value - this.last;
    if (way > 50) way -= 100;
    if (way < -50) way += 100;
    const clicks = Math.round(way / this.click);
    if (clicks !== 0) this.last = value;
    return clicks;
  }
}
