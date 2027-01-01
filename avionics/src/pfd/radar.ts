/** The weather radar on the arc of the primary display: AOM volume 2, PDF pages 527 and 528. The mode, the range and the
 * gain are those that the pilot has chosen on the multifunction display of the same side. */
import type { Colour } from "../kit/colours.ts";
import { blink } from "../kit/numbers.ts";
import type { Tested } from "../kit/test_pattern.ts";
import { type Beam, MODES, RADAR } from "../kit/weather.ts";
import { ROSE } from "./layout.ts";
import type { Now } from "./sources.ts";

/** Degrees to each side: at most 90 in all, PDF page 859, and those of SECTOR. */
const OPEN = 45, SECTOR = 30;
interface Word { readonly text: string; readonly colour: Colour }

export interface Radar {
  readonly words: readonly Word[];
  /** Miles at the ring in the middle, none on the full compass. */
  readonly range: number | undefined;
  readonly tested?: Tested;
  readonly under?: Beam;
}

/** SBY in amber is a standby that the pilot has not asked for. A radar without power or with a failure does not answer:
 * the amber WX. The warm-up shows SBY too: estimate, the page has no word for it. */
function word(now: Now, asks: boolean, lit: boolean): Word {
  const { wxrState: state } = now;
  if (state === RADAR.ready && asks) {
    return now.ground > 0.5 ? { text: lit ? "TX" : "", colour: "amber" } : { text: "TX", colour: "cyan" };
  }
  if (state === RADAR.off || state === RADAR.failed) return { text: "WX", colour: "amber" };
  return { text: "SBY", colour: state === RADAR.forced && asks ? "amber" : "cyan" };
}

export class Weather {
  private clock = 0;

  update(now: Now, seconds: number, arc: boolean): Radar {
    this.clock += seconds;
    if (!arc) return { words: [], range: undefined };
    const mode = MODES[now.wxrMode] ?? "STBY", target = now.wxrTarget > 0.5, react = now.wxrReact > 0.5;
    const words = [word(now, mode !== "STBY", blink(this.clock))], range = now.wxrRange / 2;
    if (target && mode === "WX") words.push({ text: "T", colour: "green" });  // armed: mfd/radar.ts says why never found
    if (now.wxrState !== RADAR.ready || mode === "STBY" || now.failHeading > 0.5) return { words, range };
    const open = now.wxrSector > 0.5 ? SECTOR : OPEN;
    if (mode === "TEST") return { words, range, tested: { react, target, open } };
    return { words, range, under: { ground: mode === "GMAP", x: ROSE.x, y: ROSE.y, radius: ROSE.r, miles: now.wxrRange,
      open, gain: now.wxrGain < 0 ? undefined : now.wxrGain, lat: now.lat, lon: now.lon, heading: now.trueHeading,
      tilt: now.wxrTilt, altitude: now.trueAltitude } };
  }
}
