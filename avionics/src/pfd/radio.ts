/** What the navigation receivers and the flight management say, in words and in dots of the scales. */
import { held } from "../kit/dme.ts";
import { between, circle, clamp } from "../kit/numbers.ts";
import type { Nav } from "./panel.ts";
import type { Now } from "./sources.ts";

const on = (value: number): boolean => value > 0.5;
/** A pointer stops a little beyond the second dot. */
const END = 2.4;
export const dots = (needle: number, full: number, at: number): number => clamp(needle / full * at, -END, END);

/** Localizers have the odd tenths from 108.1 to 111.9 MHz, so a silent receiver still knows what it is tuned to. */
export const localizer = (mhz: number): boolean => mhz >= 108 && mhz < 112 && Math.floor(mhz * 10 + 0.01) % 2 === 1;

export interface Guide {
  readonly word: string;                                    // VOR1, LOC2, FMS
  readonly nav: Nav;
  readonly ok: boolean;                                     // a signal is there
  readonly fms: boolean;
  readonly loc: boolean;
  readonly course: number;
  readonly lateral: number;                                 // dots, to the right positive: where the course is
  readonly to: -1 | 0 | 1;                                  // 1 to the station, -1 from it, 0 not shown
  readonly distance: number | undefined;                    // nautical miles
  readonly held: boolean;                                   // by a DME that stays on a channel of its own
  readonly ident: string;
  readonly slope: number | undefined;                       // dots, positive when the path is below the aircraft
}

/** A radio. The needle of 127 is 2.5 dots: 2.5 degrees for a localizer, one dot being about a degree, PDF page 520.
 * The glide slope's 119 is taken as two dots, estimate. */
export function radio(now: Now, which: 1 | 2): Guide {
  const ok = on(now[`has${which}`]) && !on(now.failNav), to = now[`to${which}`];
  const loc = ok ? on(now[`loc${which}`]) : localizer(now[`frequency${which}`]);
  return {
    word: (loc ? "LOC" : "VOR") + which, nav: which, ok, fms: false, loc, course: circle(now[`obs${which}`]),
    lateral: dots(now[`cdi${which}`], 127, 2.5), to: loc || !ok ? 0 : to === 1 ? 1 : to === 2 ? -1 : 0,
    distance: on(now[`hasDme${which}`]) && !on(now.failNav) ? now[`dme${which}`] : undefined, held: held(now, which),
    ident: ok ? now[`ident${which}`] : "",
    slope: ok && loc && on(now[`slope${which}`]) && on(now[`flag${which}`])
      ? dots(now[`gsi${which}`], 119, 2) : undefined,
  };
}

/** The flight management's leg. Full scale of its needles is two dots, estimate. */
export function fms(now: Now): Guide {
  const ok = now.wpId !== "", course = circle(now.wpTrack);
  return {
    word: "FMS", nav: "FMS", ok, fms: true, loc: false, course, lateral: dots(now.gpsCdi, 127, 2),
    to: ok ? Math.abs(between(course, now.wpBearing)) < 90 ? 1 : -1 : 0,
    distance: ok ? now.wpDistance : undefined, held: false, ident: now.wpId,
    slope: ok && on(now.gpsApproach) ? dots(now.gpsGsi, 127, 2) : undefined,
  };
}

export const guide = (now: Now, nav: Nav): Guide => nav === "FMS" ? fms(now) : radio(now, nav);
