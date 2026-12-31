/** The ball and what is written in and around it: AOM volume 2, PDF pages 515 to 521 and 549 to 551. */
import type { Colour } from "../kit/colours.ts";
import { between, blink, clamp, nearest } from "../kit/numbers.ts";
import { Flash } from "./flash.ts";
import type { Mode } from "./modes.ts";
import type { Panel } from "./panel.ts";
import type { Guide } from "./radio.ts";
import type { Now } from "./sources.ts";

/** Marker beacons: letter, colour (PDF page 521) and flashes a second, those of the beacons' own signals. */
const MARKERS: readonly { letter: string; colour: Colour; rate: number }[] = [
  { letter: "O", colour: "cyan", rate: 2 }, { letter: "M", colour: "amber", rate: 3 },
  { letter: "I", colour: "white", rate: 6 },
];

/** Too steep for the small print: PDF page 551. */
export const steep = (pitch: number, bank: number): boolean => Math.abs(bank) > 65 || pitch > 30 || pitch < -20;

/** Radio altitude as it is written: steps of 5 ft below 200 ft and of 10 above, PDF page 861. */
export const height = (feet: number): number => Math.max(0, nearest(feet, feet < 200 ? 5 : 10));

export class Attitude {
  private readonly glide = new Flash();
  private armed = false;                                    // the decision height counts once it was left behind
  private clock = 0;

  update(now: Now, seconds: number, panel: Panel, mode: Mode, primary: Guide, below: boolean) {
    this.clock += seconds;
    // the simulator counts nose down and left wing down as positive
    const pitch = clamp(-now.pitch, -90, 90), bank = between(0, -now.bank), declutter = steep(pitch, bank);
    const fail = now.failAttitude > 0.5, radio = height(now.radio), set = panel.set.DH;
    const fed = now.radioFed > 0.5, decision = panel.minimum === "DH" && fed ? set : undefined;
    const shown = now.radio <= 2500 && !declutter;
    if (decision === undefined || radio > decision + 50) this.armed = decision !== undefined;
    const low = this.armed && decision !== undefined && radio <= decision;
    const amber = (text: string) => ({ text, colour: "amber" as Colour });
    const near = this.armed && decision !== undefined && !low && radio <= decision + 50;
    const marker = declutter ? undefined : MARKERS[Math.round(now.marker) - 1];
    return {
      pitch, bank, fail, declutter, slip: clamp(now.slip / 127, -1, 1),
      single: now.cross < 0.5,
      // without a mode in roll the single cue stays level with the aircraft: estimate
      bars: mode.bars && !declutter && !fail ? {
        up: clamp(mode.command.pitch - pitch, -20, 20), roll: mode.bars === "both",
        right: mode.bars === "both" ? clamp(between(bank, mode.command.bank), -30, 30) : 0,
      } : undefined,
      // a failed radio altimeter: PDF page 550
      radio: !fed ? declutter ? undefined : amber("RA") : !shown || near && !blink(this.clock) ? undefined
        : low ? amber(String(radio)) : { text: String(radio), colour: "green" as Colour },
      minimum: declutter ? undefined : minimum(panel, now.radio, low, below),
      alert: low && shown ? "DH" : below && !declutter ? "MDA" : "",
      marker: marker && this.clock * marker.rate % 1 < 0.6 ? marker : undefined,
      glide: this.glide.lit(!declutter && sinking(now, primary), seconds),
    };
  }
}
export type Ball = ReturnType<Attitude["update"]>;

/** The value under the ball. A decision height is hidden above 2,500 ft, but comes back for 5 seconds when it is set;
 * an altitude below 20 ft is no minimum. PDF pages 519 and 533. */
function minimum(panel: Panel, radio: number, low: boolean, below: boolean) {
  const value = panel.set[panel.minimum], label = panel.minimum;
  if (value === undefined) return { text: label === "DH" ? "----" : "-----", label, colour: "amber" as Colour };
  if (label === "DH" ? radio > 2500 && panel.sinceSet > 5 : value < 20) return undefined;
  return { text: String(value), label, colour: (low || below ? "amber" : "cyan") as Colour };
}

/** Below the glide slope with the gear down: BELOW GLIDE, PDF page 550. The soft alert is from 1,000 down to 150 ft at
 * 1.3 dots, page 896; the hard one lies inside it and looks the same. The key GS CNCL stops it. */
function sinking(now: Now, primary: Guide): boolean {
  return now.radioFed > 0.5 && now.radio < 1000 && now.radio > 150 && now.gear > 0.5
    && primary.slope !== undefined && !primary.fms && primary.slope < -1.3
    && !(now.cancelLeft > 0.5 || now.cancelRight > 0.5);
}
