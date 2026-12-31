/** The weather radar on the multifunction display: its words and its picture, and what the box in the nose and the
 * primary display are told. AOM volume 2, PDF pages 557 and 857 to 860. The keys are in menu.ts. */
import type { Orders, Source } from "../kit/display.ts";
import type { Tested } from "../kit/test_pattern.ts";
import { type Beam, MODES, RADAR } from "../kit/weather.ts";
import { type Choices, RANGES } from "./choices.ts";
import { ARC } from "./layout.ts";
import type { Said } from "./nav.ts";
import { type Now, on } from "./sources.ts";

/** What each pilot has chosen, for the box and for the primary display of the same side. */
const TOLD = {
  MODE: chosen => MODES.indexOf(chosen.mode), RANGE: chosen => RANGES[chosen.range],
  GAIN: chosen => chosen.fixed ? -1 : chosen.gain, SECTOR: chosen => Number(chosen.sector),
  TARGET: chosen => Number(chosen.target), REACT: chosen => Number(chosen.react),
} as const satisfies Readonly<Record<string, (chosen: Choices) => number>>;
type Name = keyof typeof TOLD;
/** The same as sources, for the side of a screen. */
export const told = (side: number) => {
  const one = (name: Name) => [`L:DO328_WXR_${name}_${side}`, "number"] as const;
  return { wxrState: ["L:DO328_WXR_STATE", "number"], wxrMode: one("MODE"), wxrRange: one("RANGE"),
    wxrGain: one("GAIN"), wxrSector: one("SECTOR"), wxrTarget: one("TARGET"),
    wxrReact: one("REACT") } as const satisfies Readonly<Record<string, Source>>;
};
/** Tells what has changed. */
export class Teller {
  private readonly side: number;
  private readonly last: Partial<Record<Name, number>> = {};

  constructor(side: number) {
    this.side = side;
  }

  orders(chosen: Choices): Orders {
    return (Object.keys(TOLD) as Name[]).filter(name => this.last[name] !== TOLD[name](chosen)).map(name =>
      [`L:DO328_WXR_${name}_${this.side}`, "number", this.last[name] = TOLD[name](chosen)] as const);
  }
}

/** The sector on the screen, in degrees to each side: PDF page 859. */
export const SECTOR = { wide: 60, narrow: 30 } as const;
const cyan = (text: string): Said => ({ text, colour: "cyan" });
const amber = (text: string): Said => ({ text, colour: "amber" });

/** The mode as the screen says it. `lit` is false while an amber word blinks away. A box without power does not answer:
 * the amber WX of a dead interface. The photos show the forced standby in cyan, the manual says amber: here it is amber
 * for the pilot who has asked for more. */
function mode({ wxrState, ground }: Now, { mode }: Choices, lit: boolean): Said {
  const blinking = (text: string) => amber(lit ? text : "");
  switch (wxrState) {
    case RADAR.failed: return amber("FAIL");
    case RADAR.forced: return { text: "FSTBY", colour: mode === "STBY" ? "cyan" : "amber" };
    case RADAR.warming: return mode === "STBY" ? cyan("STBY") : blinking("WAIT");
    case RADAR.ready: return mode !== "STBY" && on(ground) ? blinking(mode) : cyan(mode);
    default: return amber("WX");
  }
}

/** The words in the lower left window. */
export function words(now: Now, chosen: Choices, lit: boolean): Said[] {
  if (!chosen.radar) return [];
  const { tilt, fixed, gain, target, sector, react } = chosen, said = [mode(now, chosen, lit)];
  said.push(cyan(`T ${Math.abs(tilt).toFixed(1)}${tilt < 0 ? "\u2193" : "\u2191"}`));
  // the simulator does not tell how strong an echo is, so a target is armed for but never found
  if (target && chosen.mode === "WX") said.push(cyan("TGT"));
  else if (!fixed) said.push(amber(`G ${gain}%`));
  const more = [react ? "RCT" : "", sector ? "SECT" : ""].filter(Boolean);
  if (chosen.mode !== "STBY" && more.length) said.push(cyan(more.join(" ")));
  return said;
}

/** What is to be seen between the aircraft and the compass card. */
export function picture(now: Now, chosen: Choices): { readonly under?: Beam; readonly tested?: Tested } {
  const { radar, format, mode, sector, react, target, fixed, gain } = chosen;
  if (!radar || format !== "arc" || now.wxrState !== RADAR.ready || mode === "STBY") return {};
  const open = sector ? SECTOR.narrow : SECTOR.wide;
  if (mode === "TEST") return { tested: { react, target, open } };
  return { under: { ground: mode === "GMAP", x: ARC.x, y: ARC.y, radius: ARC.full, miles: RANGES[chosen.range], open,
    gain: fixed ? undefined : gain, lat: now.lat, lon: now.lon, heading: now.trueHeading } };
}
