/** The landing elevation window of the cabin pressure panel. The ELV SET switch, held to + or -, moves the figure in
 * steps of 100 ft: 200 ft a second for the first five seconds, then 1000. Five dashes until one is set, nothing at all
 * in the manual mode (AOM volume 2, PDF pages 119 and 143). */
import { display } from "../kit/display.ts";
import type { Orders, Values } from "../kit/display.ts";
import { clamp } from "../kit/numbers.ts";
import { figures } from "./clearance_digits.ts";

const LOWEST = -1500, HIGHEST = 14000, STEP = 100;
/** The positions of the switch: it springs back to the middle one. */
const HOLD = 1;

const sources = {
  set: ["L:DO328_PRESS_ELV_SET", "number"],
  manual: ["L:DO328_PRESS_AUTO_MAN", "number"],
  // what was sent last: the window comes back with it after a loss of power, as our systems still use it (estimate)
  given: ["L:DO328_LAND_ELEV_SET", "number"], elevation: ["L:DO328_LAND_ELEV", "number"],
} as const;
const idle: Values<typeof sources> = { set: HOLD, manual: 0, given: 0, elevation: 0 };

interface Memory { feet: number | undefined; held: number; rest: number; ready: boolean }

/** How many steps the switch has made since the last picture. */
function steps(memory: Memory, way: number, seconds: number): number {
  if (!way) {
    memory.held = memory.rest = 0;
    return 0;
  }
  if (!memory.held) {                                       // the first step comes at once
    memory.held = 1e-6;
    return way;
  }
  memory.rest += seconds * (memory.held < 5 ? 200 : 1000) / STEP;
  memory.held += seconds;
  const whole = Math.floor(memory.rest + 1e-6);
  memory.rest -= whole;
  return way * whole;
}

export function landing(_side: number) {
  return display({
    width: 390, height: 80, rate: 5, sources, power: ["BUS_1:D05 BUS_2:REAR_X6", "supply"],
    samples: { unset: idle, set: { ...idle, set: 2 }, manual: { ...idle, manual: 1 } },
    start: (): Memory => ({ feet: undefined, held: 0, rest: 0, ready: false }),
    step(now, memory, seconds) {
      if (memory.feet === undefined && now.given > 0.5) memory.feet = clamp(now.elevation, LOWEST, HIGHEST);
      const way = now.set > 1.5 ? 1 : now.set < 0.5 ? -1 : 0;
      memory.ready ||= way >= 0;                            // the variable is 0 before the model puts it to HOLD
      const moved = memory.ready && !(now.manual > 0.5) ? steps(memory, way, seconds) : 0;
      const send: Orders[number][] = [];
      if (moved) {
        memory.feet = clamp((memory.feet ?? 0) + moved * STEP, LOWEST, HIGHEST);
        // the second tells our systems that 0 ft is a choice
        send.push(["L:DO328_LAND_ELEV", "number", memory.feet], ["L:DO328_LAND_ELEV_SET", "number", 1]);
      }
      const words = now.manual > 0.5 ? "" : memory.feet === undefined ? "-----" : String(memory.feet).padStart(5);
      return { words, send };
    },
    draw(pen, { words }) {
      figures(pen, words, 59, 40, { wide: 34, high: 52, pitch: 68, thick: 7, lean: 7 });
    },
  });
}
