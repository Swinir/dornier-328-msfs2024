/** The altitude tape and the vertical speed scale: AOM volume 2, PDF pages 533 to 538. Heights are pixels above the
 * reading line. */
import type { Colour } from "../kit/colours.ts";
import { blink, clamp, marks, nearest } from "../kit/numbers.ts";
import { Setting, wheels } from "./flash.ts";
import { ALTITUDE, TAPE } from "./layout.ts";
import type { Panel } from "./panel.ts";
import type { Now } from "./sources.ts";
import { stateOf } from "../kit/traffic.ts";

/** The alert: boxed from this far before the chosen altitude, and a departure from it beyond the second figure.
 * Estimates: the manual gives no figures, these are the usual ones. */
export const NEAR = 1000, HELD = 250;
/** The radio altitude at which the brown ground enters the tape at the bottom, PDF page 520. */
const RISING = 550;

export class Altitude {
  private readonly setting = new Setting();
  private chosen: number | undefined;
  private reached = false;
  private armed = false;                                    // a minimum counts once the aircraft was 50 ft above it
  private clock = 0;

  /** `unit` is the air data computer in use, `fed` whether a radio altimeter works. */
  update(now: Now, seconds: number, panel: Panel, unit: 1 | 2, fed: boolean, slope: boolean, declutter: boolean) {
    this.clock += seconds;
    const altitude = clamp(now[`altitude${unit}`], -2000, 60000), size = Math.abs(altitude);
    const fail = now.failAltitude > 0.5;
    const up = (feet: number) => (feet - altitude) * ALTITUDE.foot, seen = TAPE.half / ALTITUDE.foot;
    const chosen = this.setting.read(now.selAltitude, now.ground > 0.5, panel.heard);
    const alert = this.alert(chosen, altitude);
    const minimum = panel.minimum === "MDA" && !fail && !declutter ? panel.set.MDA : undefined;
    if (minimum === undefined || altitude > minimum + 50) this.armed = minimum !== undefined;
    const baro = now[`baro${unit}`], known = !fail && chosen !== undefined;
    return {
      fail, wheels: wheels(size, 100, 80, 3), last: altitude,
      sign: altitude < 0 ? "minus" as const : altitude < 10000 ? "hatch" as const : "" as const,
      marks: marks(altitude - seen, altitude + seen, 100).map(feet => ({
        up: up(feet), long: feet % 500 === 0, label: feet % (feet < 10000 ? 200 : 500) === 0 ? String(feet) : "",
      })),
      trend: clamp(now.vertical / 10 * ALTITUDE.foot, -TAPE.half, TAPE.half),  // where it is in 6 seconds
      ground: fed && now.radio < RISING ? TAPE.half * (1 - clamp(now.radio, 0, RISING) / RISING) : 0,
      chosen: declutter ? undefined : {
        text: known ? String(Math.round(chosen)) : "-----", hatch: known && chosen < 10000,
        colour: (!known || alert === "left" ? "amber" : "cyan") as Colour, boxed: known && alert === "near",
        lit: !known || alert !== "left" || blink(this.clock),
        up: known && !slope ? clamp(up(chosen), -TAPE.half, TAPE.half) : undefined,
      },
      minimum: minimum === undefined || Math.abs(up(minimum)) > TAPE.half ? undefined
        : { up: up(minimum), colour: (this.armed && altitude <= minimum ? "amber" : "cyan") as Colour },
      below: this.armed && minimum !== undefined && altitude <= minimum,
      baro: panel.hecto ? String(Math.round(baro)) : (baro / 33.8639).toFixed(2) + "IN",
      metres: panel.hecto && !fail ? Math.round(altitude * 0.3048) + "M" : "",
    };
  }

  private alert(chosen: number | undefined, altitude: number): "" | "near" | "left" {
    if (chosen !== this.chosen) this.reached = false;
    this.chosen = chosen;
    if (chosen === undefined) return "";
    const away = Math.abs(chosen - altitude);
    if (away <= HELD) this.reached = true;
    if (away > NEAR) this.reached = false;
    return away > NEAR || away <= HELD ? "" : this.reached ? "left" : "near";
  }
}
export type AltitudeTape = ReturnType<Altitude["update"]>;

/** Height on the vertical speed scale. Up to 1,000 ft/min it is spread out; it ends at 3,500. */
export function rung(feet: number): number {
  const thousands = Math.min(3.5, Math.abs(feet) / 1000);
  return Math.sign(feet) * (thousands < 1 ? 47 * thousands : 47 + 26 * (thousands - 1));
}

/** The figure in the box: steps of 50 below 1,000 ft/min, where it has a sign, and of 100 above; at most 9,900. */
export function climb(feet: number): string {
  const size = Math.abs(feet), shown = size < 975 ? nearest(size, 50) : Math.min(9900, nearest(size, 100));
  return shown === 0 ? "0" : (shown < 1000 ? feet < 0 ? "-" : "+" : "") + shown;
}

/** The scale, and the target while the vertical speed mode flies: amber when the speed protection does not reach it. */
export function vertical(now: Now, target: boolean, limiting = false) {
  const wanted = now.selVertical;
  const band = (low: number, high: number, colour: Colour) => high > low
    ? [{ low: rung(low), high: rung(high), colour }] : [];
  return {
    fail: now.failVertical > 0.5, up: rung(now.vertical), text: climb(now.vertical),
    // what the traffic warning wants: AOM volume 2, PDF pages 537 and 885
    bands: [...band(now.redLow, now.redHigh, "red"), ...band(now.greenLow, now.greenHigh, "green")],
    traffic: stateOf(now.trafficState),
    target: !target ? undefined : {
      text: `VS${wanted < 0 ? "\u2193" : "\u2191"}${Math.min(9900, Math.abs(Math.round(wanted)))}`,
      up: rung(wanted), beyond: Math.abs(wanted) > 3500, colour: (limiting ? "amber" : "cyan") as Colour,
    },
  };
}
export type VerticalScale = ReturnType<typeof vertical>;
