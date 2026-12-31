/** What the crew has chosen with the keys and the knob of one screen, and what its menus are made of. */
import type { Call } from "../eicas/calls.ts";
import type { Page } from "../kit/pages.ts";
import { Limiter } from "../kit/limiter.ts";
import { Recorder } from "./exceed.ts";
import type { Colour } from "../kit/colours.ts";
import type { Now } from "./sources.ts";

export type Format = "arc" | "rose" | "plan";
export type MenuName = "MAIN 1/2" | "MAIN 2/2" | "DISPLAY" | "RADAR" | "RADAR SUB" | "FMS" | "CURSOR" | "SYSTEM 1/3"
  | "SYSTEM 2/3" | "SYSTEM 3/3" | "FUEL SET" | "TEST" | "MAX BRAKE TEMP RESET";
/** Nautical miles. AOM volume 2, PDF page 486: 5 to 300. The steps between are an estimate. */
export const RANGES = [5, 10, 25, 50, 100, 200, 300] as const;

export interface Choices {
  menu: MenuName;
  page: Page | undefined;                                   // a system page instead of the navigation format
  format: Format;
  range: number;                                            // which of the RANGES
  radar: boolean;                                           // shown, DISPLAY menu
  tcas: boolean;
  mode: "STBY" | "TEST" | "WX" | "GMAP";
  turns: "RNG" | "GAIN" | "TILT";                           // what the knob does in the RADAR menu
  fixed: boolean;                                           // gain preset instead of variable
  gain: number;                                             // percent
  tilt: number;                                             // degrees, up positive
  sector: boolean;
  target: boolean;
  react: boolean;
  idents: boolean;
  stations: boolean;
  scroll: number;                                           // waypoints after the active one
  cursor: { to: number | undefined; bearing: number; distance: number } | undefined;
  aims: "" | "BRG" | "DIS";                                 // what the knob does in the CURSOR menu
  setting: 0 | 1 | 2;                                       // the fuel counter that the knob sets
  exceed: boolean;
  second: boolean;                                          // the messages of the second warning computer
  armed: Call | undefined;                                  // the page that the key SYSTEM opens next
  held: number | undefined;                                 // the key that is down, and for how long
  heldFor: number;
  hottest: [number, number, number, number];                // brakes: left outer, left inner, right inner, right outer
  readonly limiter: Limiter;                                // the rudder's
  readonly recorder: Recorder;                              // the engines'
}

/** As after switching on. AOM volume 2, PDF pages 479 to 500; the first range is an estimate. */
export const choices = (page?: Page): Choices => ({
  menu: "MAIN 1/2", page, format: "arc", range: 3, radar: true, tcas: true, mode: "STBY", turns: "RNG", fixed: true,
  gain: 50, tilt: 0, sector: false, target: false, react: true, idents: true, stations: false, scroll: 0,
  cursor: undefined, aims: "", setting: 0, exceed: false, second: false, armed: undefined, held: undefined, heldFor: 0, hottest: [0, 0, 0, 0],
  limiter: new Limiter(), recorder: new Recorder(),
});

export type Send = [name: string, unit: string, value: number][];
export type Act = (now: Now, chosen: Choices, send: Send) => void;

/** One key of a menu. Its words stand in rows and columns. `mark` names the word that is boxed, "*" for all of them. */
export interface Key {
  readonly words: string | ((now: Now) => string);
  readonly press: Act;
  readonly page?: Page;                                     // the system page that it opens
  readonly mark?: (chosen: Choices, now: Now) => string;
  readonly colour?: (chosen: Choices) => Colour | undefined; // of the box, white when left out
  readonly full?: (chosen: Choices) => boolean;             // inverse video instead of a box
  readonly there?: (now: Now, side: number) => boolean;
  readonly hold?: Act;                                      // after three seconds
}
export interface Menu {
  readonly back: MenuName;
  readonly knob?: string | ((chosen: Choices) => string);   // the word at the knob: RNG when left out
  readonly heads?: readonly (readonly [words: string, first: number, last: number])[];
  readonly keys: readonly (Key | undefined)[];
}
