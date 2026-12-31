/** The words above the ball: flight director modes, autopilot and couple arrow. AOM volume 2, PDF pages 516 to 521. */
import type { Now } from "./sources.ts";
import { Flash } from "./flash.ts";
import { Ours } from "./ours.ts";
import { radio } from "./radio.ts";

const on = (value: number): boolean => value > 0.5;

export interface Modes {
  readonly armedLateral: string; readonly lateral: string; readonly vertical: string; readonly armedVertical: string;
}
/** What the screen shows of the guidance, whoever works it out: ours, or the simulator's until ours runs. */
export interface Mode extends Modes {
  readonly active: boolean; readonly vs: boolean; readonly slope: boolean; readonly arrow: string;
  readonly autopilot: "on" | "off" | "tcs" | undefined;
  /** Which command bars are shown, and what they ask for: degrees, nose up and right wing down are positive. */
  readonly bars: "pitch" | "both" | undefined;
  readonly command: { readonly pitch: number; readonly bank: number };
  readonly lowBank: boolean;
  /** The speed protection flies: the targets turn amber. */
  readonly limiting: boolean;
  readonly categoryTwo: boolean; readonly fail: boolean;
}
const NONE: Modes = { armedLateral: "", lateral: "", vertical: "", armedVertical: "" };

/** The simulator's switches as the aircraft's words. While a heading is flown, a chosen course is still armed. */
export function modes(now: Now, takeoff: string): Modes {
  if (!on(now.ap) && !on(now.fd)) return NONE;
  const course = on(now.gps) ? "LNAV" : radio(now, 1).loc ? "LOC" : "VOR", path = on(now.gps) ? "VPTH" : "GS";
  const wanted = on(now.bcMode) ? "BC" : on(now.navMode) || on(now.appMode) ? course : "";
  const heading = on(now.hdgMode);
  const vertical = on(now.gsActive) ? path : takeoff ? takeoff : on(now.altMode) ? on(now.altArm) ? "ASEL" : "ALT"
    : on(now.flchMode) ? "FLCH" : on(now.vsMode) ? "VS" : "PIT";
  const level = on(now.altArm) && vertical !== "ASEL", slope = on(now.gsArm) && vertical !== path;
  return {
    armedLateral: heading ? wanted : "", lateral: heading ? "HDG" : wanted || "ROL", vertical,
    armedVertical: slope ? path === "GS" ? level ? "AL-GS" : "GS" : level ? "AL-VN" : "VNAV" : level ? "ASEL" : "",
  };
}

export class Guidance {
  private last: Modes = NONE;
  private readonly flashes = [new Flash(), new Flash()] as const;
  private readonly captured: [boolean, boolean] = [false, false];
  private takeoff = "";
  private engaged = false;
  private sinceOff = Infinity;
  private readonly ours = new Ours();

  update(now: Now, seconds: number): Mode {
    if (on(now.guided)) return this.ours.update(now, seconds);
    if (!on(now.takeoff)) this.takeoff = "";
    else this.takeoff ||= on(now.ground) ? "T/O" : "GA";
    const shown = modes(now, this.takeoff), last = this.last;
    // a mode that was armed and is now flown flashes
    if (shown.lateral !== last.lateral) this.captured[0] = last.armedLateral === shown.lateral;
    if (shown.vertical !== last.vertical) {
      this.captured[1] = last.vertical !== "" && (shown.vertical === "ASEL" || shown.vertical === "GS"
        || shown.vertical === "VPTH");
    }
    this.last = shown;
    const lit = this.captured.map((yes, i) => !yes || this.flashes[i].lit(true, seconds));
    this.captured.forEach((yes, i) => { if (!yes) this.flashes[i].lit(false, seconds); });
    const engaged = on(now.ap);
    this.sinceOff = this.engaged && !engaged ? 0 : this.sinceOff + seconds;
    this.engaged = engaged;
    // both pilots' receivers steer when both hold the same localizer and slope: the arrow points both ways
    const one = radio(now, 1), two = radio(now, 2);
    // take-off and go-around show the bars although the menu has switched them off: PDF page 518
    const shows = !on(now.directorOff) || shown.vertical === "T/O" || shown.vertical === "GA";
    const dual = shown.lateral === "LOC" && shown.vertical === "GS" && two.ok && two.loc && one.ident === two.ident;
    return {
      ...shown, lateral: lit[0] ? shown.lateral : "", vertical: lit[1] ? shown.vertical : "",
      active: shown.lateral !== "", vs: shown.vertical === "VS", slope: shown.vertical === "GS",
      // a normal disconnection: red, flashing for 2 seconds; how it was disconnected is not known here
      autopilot: engaged ? "on" as const : this.sinceOff < 2 && this.sinceOff % 0.5 < 0.25 ? "off" as const : undefined,
      arrow: !shown.lateral ? "" : dual ? "\u2190\u2192" : on(now.couple) ? "\u2192" : "\u2190",
      bars: on(now.fd) && shows ? bars(shown) : undefined,
      command: { pitch: -now.fdPitch, bank: -now.fdBank },  // the simulator counts both the other way round
      lowBank: now.maxBank > 0 && now.maxBank < 18,         // the reduced limit is 17 degrees
      limiting: false, categoryTwo: false, fail: false,     // it does not tell
    };
  }
}

/** The basic modes have no command bars, and one in pitch alone has only its own: PDF pages 166 and 520. */
const bars = ({ lateral, vertical }: Modes): Mode["bars"] =>
  lateral && lateral !== "ROL" ? "both" : vertical && vertical !== "PIT" ? "pitch" : undefined;
