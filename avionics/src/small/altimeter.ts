/** The standby altimeter and airspeed indicator, one instrument (AOM volume 2, PDF page 774). It works with the standby
 * probe's air alone, so it needs no power, and it has its own setting: the simulator's third altimeter, cockpit.cfg.
 *
 * The page is square, only the circle inside it is seen. */
import { display, type Values } from "../kit/display.ts";
import { clamp } from "../kit/numbers.ts";
import { OPEN, probed, PROBES } from "../kit/probes.ts";
import { drawAltimeter } from "./altimeter_draw.ts";

const sources = {
  altitude: ["INDICATED ALTITUDE:3", "feet"],
  baro: ["KOHLSMAN SETTING MB:3", "millibars"],
  speed: ["AIRSPEED INDICATED", "knots"],
  ...PROBES,
} as const;
const ground: Values<typeof sources> = { altitude: 240, baro: 1013.25, speed: 0, ...OPEN };

/** Inches of mercury in a millibar. */
const INCHES = 0.02953;
/** The ends of the tape in knots: estimates, the manual shows only a part of it. */
export const TAPE = [40, 300] as const;

/** A drum of the counter: the figure in the window and how far the next one has come in, 0 to 1. */
export interface Drum { digit: number; roll: number }

/** The drum for the figure worth `worth` feet. It turns with the last tenth of its step, as the drum beside it goes
 * from 9 to 0; the lowest one, `always`, turns all the time. */
export function drum(feet: number, worth: number, always = false): Drum {
  const at = feet / worth, whole = Math.floor(at), rest = at - whole;
  return { digit: ((whole % 10) + 10) % 10, roll: always ? rest : clamp(rest * 10 - 9, 0, 1) };
}

export function altimeter(_side: number) {
  return display({
    width: 480, height: 480, rate: 20, sources, dimmer: "L:DO328_DIM_STBY",
    samples: {
      ground, cruise: { ...ground, altitude: 17520, speed: 214 }, climb: { ...ground, altitude: 9965, baro: 998, speed: 163 },
      below: { ...ground, altitude: -120, baro: 1030, speed: 95 },
    },
    start: () => ({}),
    step: now => {
      const probe = probed(now, 3), altitude = now.altitude + (probe?.off ?? 0);
      return {
        // 0 at the top and one turn for 1,000 ft
        pointer: ((altitude % 1000) + 1000) % 1000 * 0.36,
        drums: [drum(altitude, 10000), drum(altitude, 1000), drum(altitude, 100, true)] as const,
        below: altitude < 0,
        low: altitude < 9900,
        millibars: String(Math.round(now.baro)).padStart(4, "0"),
        inches: (now.baro * INCHES).toFixed(2),
        speed: clamp(probe?.ias ?? now.speed, ...TAPE),
      };
    },
    draw: drawAltimeter,
  });
}
