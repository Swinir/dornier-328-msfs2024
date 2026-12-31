/** The words above the ball as our own flight guidance gives them, L:DO328_FGC_..., issue 16. It alone knows when a mode
 * was captured and how the autopilot went off, so nothing is remembered here but the flashing. */
import { blink } from "../kit/numbers.ts";
import type { Mode } from "./modes.ts";
import type { Now } from "./sources.ts";
import { LATERAL, VERTICAL, word } from "./words.ts";

const on = (value: number): boolean => value > 0.5;
/** Seconds that a captured mode flashes: PDF page 516. */
const CAPTURED = 5;
const ARROWS = ["\u2190", "\u2192", "\u2190\u2192"] as const;

export class Ours {
  private warned = 0;                                       // seconds since the autopilot went off

  update(now: Now, seconds: number): Mode {
    const lateral = word(LATERAL, now.flownLateral), vertical = word(VERTICAL, now.flownVertical);
    const lit = (age: number) => age >= CAPTURED || blink(age);
    const flown = Math.round(now.autopilot), warning = on(now.warning);
    this.warned = warning ? this.warned + seconds : 0;
    // the guidance ends the warning: after 2 seconds, or after a failure when a pilot presses the disconnect button
    const off = warning && this.warned % 0.5 < 0.25 ? "off" as const : undefined;
    // take-off and go-around show the bars although the menu has switched them off
    const shown = vertical === "T/O" || vertical === "GA" || !on(now.directorOff) ? Math.round(now.bars) : 0;
    return {
      armedLateral: word(LATERAL, now.lateralArmed), lateral: lit(now.lateralAge) ? lateral : "",
      vertical: lit(now.verticalAge) ? vertical : "", armedVertical: word(VERTICAL, now.verticalArmed),
      active: lateral !== "", vs: vertical === "VS", slope: vertical === "GS" || vertical === "GP",
      autopilot: flown === 1 ? "on" : flown === 2 ? "tcs" : off,
      arrow: lateral ? ARROWS[Math.round(now.couple)] ?? "" : "",
      bars: shown === 0 ? undefined : shown === 1 ? "pitch" : "both",
      command: { pitch: now.wantedPitch, bank: now.wantedBank },
      lowBank: on(now.lowBank), limiting: on(now.limiting), categoryTwo: on(now.categoryTwo),
      fail: on(now.directorFail),
    };
  }
}
