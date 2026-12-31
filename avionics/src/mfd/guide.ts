/** What the chosen navigation source says: course, deviation, distance and time. AOM volume 2, PDF pages 505 and 559 to
 * 574. Full scale of the simulator's needles as in the primary flight display's radio.ts. */
import { held } from "../kit/dme.ts";
import { between, circle, clamp } from "../kit/numbers.ts";
import type { Nav } from "../pfd/panel.ts";
import { localizer } from "../pfd/radio.ts";
import { on, type Now } from "./sources.ts";

export interface Guide {
  readonly word: string;                                    // FMS, VOR1, LOC2
  readonly fms: boolean;
  readonly ok: boolean;
  readonly course: number;                                  // magnetic
  readonly lateral: number;                                 // dots, positive when the course is to the right
  readonly to: -1 | 0 | 1;                                  // 1 to the station, -1 from it, 0 not shown
  readonly distance: number | undefined;                    // nautical miles
  readonly held: boolean;                                   // by a DME that stays on a channel of its own
  readonly minutes: number | undefined;
  readonly ident: string;
  readonly slope: number | undefined;                       // dots, positive when the path is below
}
/** A pointer stops a little beyond the second dot. */
const END = 2.3;
/** The longest time that is shown, PDF page 560. */
const LONGEST = 8 * 60 + 31;
const minutes = (value: number): number | undefined => value >= 0 && value <= LONGEST ? Math.round(value) : undefined;
const dots = (needle: number, full: number, at: number): number => clamp(needle / full * at, -END, END);

function fms(now: Now): Guide {
  const ok = now.wpId !== "" && !on(now.failNav), course = circle(now.wpTrack);
  return {
    word: "FMS", fms: true, ok, course, lateral: dots(now.gpsCdi, 127, 2),
    to: !ok ? 0 : Math.abs(between(course, now.wpBearing)) < 90 ? 1 : -1, ident: ok ? now.wpId : "",
    distance: ok ? now.wpDistance : undefined, held: false,
    minutes: ok && now.groundSpeed > 30 ? minutes(now.wpTime / 60) : undefined,
    slope: ok && on(now.gpsApproach) ? dots(now.gpsGsi, 127, 2) : undefined,
  };
}

function radio(now: Now, which: 1 | 2): Guide {
  const ok = on(now[`has${which}`]) && !on(now.failNav), to = now[`to${which}`],
    miles = on(now[`hasDme${which}`]) && !on(now.failNav) ? now[`dme${which}`] : undefined;
  const loc = ok ? on(now[`loc${which}`]) : localizer(now[`frequency${which}`]);
  return {
    word: (loc ? "LOC" : "VOR") + which, fms: false, ok, course: circle(now[`obs${which}`]),
    lateral: dots(now[`cdi${which}`], 127, 2.5), to: loc || !ok ? 0 : to === 1 ? 1 : to === 2 ? -1 : 0,
    ident: ok ? now[`ident${which}`] : "", distance: miles, held: held(now, which),
    minutes: miles !== undefined && now.groundSpeed > 30 ? minutes(miles / now.groundSpeed * 60) : undefined,
    slope: ok && loc && on(now[`slope${which}`]) ? dots(now[`gsi${which}`], 119, 2) : undefined,
  };
}
export const guide = (now: Now, nav: Nav): Guide => nav === "FMS" ? fms(now) : radio(now, nav);

export interface Pointer { readonly word: string; readonly bearing: number | undefined }
/** A bearing pointer: circle or diamond. ADF 2 is not in the simulator's aircraft, so both use the only receiver. */
export function pointer(now: Now, source: "VOR" | "ADF" | "FMS" | "OFF", which: 1 | 2): Pointer | undefined {
  if (source === "OFF") return undefined;
  if (source === "FMS") return { word: "FMS", bearing: now.wpId && !on(now.failNav) ? now.wpBearing : undefined };
  if (source === "ADF") {
    const mine = now[`adfSignal${which}`] > 0 ? which : 1;
    return { word: "ADF" + which, bearing: now[`adfSignal${mine}`] > 0 ? now[`adf${mine}`] : undefined };
  }
  // the radial leads from the station to the aircraft; a localizer has none
  const ok = on(now[`has${which}`]) && !on(now[`loc${which}`]);
  return { word: "VOR" + which, bearing: ok ? circle(now[`radial${which}`] + 180) : undefined };
}
