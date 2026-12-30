/** What a system's page is made of: a schematic described as data. draw.ts draws it, details.ts tells more about what
 * was tapped. To add a page, write such a description and put it into pages/index.ts.
 *
 * Places are cells of a grid, counted from 0 at the middle of the first cell: [0.5, 2] is between the first two
 * columns, in the third row. So one description fits the tablet lying and standing. */

/** Asks for a variable of the systems by its name without "L:DO328_". 0 while it is not there. */
export type Now = (name: string) => number;
export type Place = readonly [column: number, row: number];

/** Live: it has power, or something flows, and is in use. Ready: it is there and nothing takes it. Dead: nothing. */
export type Power = "live" | "ready" | "dead";

export interface Reading {
  readonly power: Power;
  /** One or two words on what is wrong with it. Shown in place of the values. */
  readonly fault?: string;
  /** One or two short values. */
  readonly values: readonly string[];
}

/** A line of the details. */
export type Row = readonly [label: string, value: (now: Now) => string];

/** What can be tapped, and what is then told about it. */
export interface Subject {
  readonly id: string;
  readonly name: string;
  /** What it is for, in a sentence or two. */
  readonly about: string;
  readonly rows: readonly Row[];
  /** The bus whose circuit breakers are listed, as breakers.json calls it. */
  readonly breakers?: string;
}

export interface Part extends Subject {
  readonly kind: "source" | "bus" | "unit";
  readonly at: Place;
  /** From which column to which it reaches, when it is not one cell wide. */
  readonly span?: readonly [from: number, to: number];
  readonly read: (now: Now) => Reading;
  /** How many of its breakers are pulled. */
  readonly pulled?: (now: Now) => number;
}

export interface Contact extends Subject {
  readonly kind: "relay" | "breaker" | "fuse" | "valve";
  /** Whether it lets through what comes: a relay when it is closed, a valve when it is open. */
  readonly passes: (now: Now) => boolean;
  /** A valve that does not do as it was told. */
  readonly fault?: (now: Now) => boolean;
  /** Where it sits: the leg of the wire, from 0, in whose middle it is. */
  readonly leg?: number;
}

/** A wire between two parts. Its ends are cut where they meet the parts' edges. */
export interface Wire {
  readonly from: string;
  readonly to: string;
  readonly way: readonly Place[];
  readonly contact?: Contact;
}

export interface Scheme {
  readonly columns: number;
  readonly rows: number;
  readonly parts: readonly Part[];
  readonly wires: readonly Wire[];
  /** Fuel, oil and air: a wire is live only when something moves from one end to the other. Without this it is a wire
   * under voltage, live as soon as one end is. */
  readonly flows?: boolean;
  /** What live, ready and dead are called on this page. */
  readonly words: readonly [live: string, ready: string, dead: string];
}

export function subjects(scheme: Scheme): readonly Subject[] {
  const found: Subject[] = [...scheme.parts];
  for (const { contact } of scheme.wires) if (contact) found.push(contact);
  return found;
}

export const on = (value: number): boolean => value > 0.5;
const plain = (value: number, places = 0): string => value.toFixed(places).replace(/^-(0(\.0+)?)$/, "$1");
export const volts = (value: number): string => plain(value, 1) + " V";
export const mains = (value: number): string => plain(value) + " V";
export const amps = (value: number): string => plain(value) + " A";
export const percent = (value: number): string => plain(value) + " %";
export const degrees = (value: number): string => plain(value) + " \u00b0C";
export const hertz = (value: number): string => plain(value) + " Hz";
export const kilos = (value: number): string => plain(value) + " kg";
export const hourly = (value: number): string => plain(value) + " kg/h";
export const psi = (value: number): string => plain(value) + " psi";
export const fine = (value: number): string => plain(value, 1) + " psi";
export const feet = (value: number): string => plain(value) + " ft";
export const angle = (value: number): string => plain(value) + "\u00b0";
export const yes = (value: number): string => on(value) ? "Yes" : "No";
