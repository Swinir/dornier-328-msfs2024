/** The ENGINE page. AOM volume 2, PDF pages 380 and 591; limits and colours, PDF pages 623 to 636. */
import type { Colour } from "../kit/colours.ts";
import { clamp, nearest } from "../kit/numbers.ts";
import { NL, spool } from "../kit/spool.ts";
import { ratingOf } from "../eicas/refs.ts";
import { band, box, line, note, type Parts, tip, value, valve, words } from "./parts.ts";
import { type Now, on, pair } from "./sources.ts";

export const KILOGRAMS = 0.45359237;                        // in a pound: the cockpit's placard says KG
/** Pounds a square inch below which the fuel feed counts as low, estimate. */
export const LOW = 5;
const XS = [138, 366] as const;

/** What is chosen on the menu of the EICAS and the torque that belongs to it. While nothing is chosen, an estimate:
 * full torque until the thin or warm air limits it, set so that the manual's own example comes out, 97 % at 13,990
 * feet and -12 degrees. */
export function rating(now: Now): { mode: string; torque: number } {
  const chosen = ratingOf(now.rating);
  if (chosen) return { mode: chosen, torque: now.torqueAsked };
  const thin = Math.pow(Math.max(0.1, 1 - clamp(now.altitude, -1000, 40000) * 6.8756e-6), 5.2559);
  const warm = (clamp(now.outside, -80, 60) + 273.15) / 288.15;
  const mode = on(now.ground) || now.lever > 0 && now.vertical > 300 ? "T/O" : now.vertical > 300 ? "CLB" : "CRZ";
  return { mode, torque: Math.min(100, 128.5 * Math.pow(thin, 0.75) / Math.pow(warm, 1.2)) };
}

type Limits = readonly (readonly [below: number, colour: Colour])[];
interface Gauge {
  x: number; y: number; at: number; low: number; high: number; colour: Colour;
  marks: readonly number[];
  good: readonly [number, number];
}
/** A scale that lies flat, its good part drawn double, its pointer below. */
function gauge({ x, y, at, low, high, colour, marks, good }: Gauge): Parts {
  const place = (value: number): number => x - 66 + clamp((value - low) / (high - low), 0, 1) * 132;
  return [
    line([[x - 66, y - 8], [x - 66, y], [x + 66, y], [x + 66, y - 8]], { width: 2 }),
    marks.map(mark => line([[place(mark), y - 8], [place(mark), y]], { width: 2 })),
    box(place(good[0]), y - 8, place(good[1]) - place(good[0]), 8, { width: 2 }), tip(place(at), y + 4, 0, colour, 13),
  ];
}

export function engine(now: Now): Parts {
  const nh = pair(now, "nh"), runs = pair(now, "burning"), rate = rating(now);
  const row = (name: string, y: number, unit: string, values: readonly number[], places: number, limits: Limits,
    last: Colour): Parts => [words(name, 240, y),
    values.map((one, i) => value(one.toFixed(places), XS[i] - 22, y, 76, unit, band(one, limits, last)))];
  const starting = nh.map(speed => speed < 64);
  return [
    row("TQ", 62, "%", pair(now, "tq"), 1, [[100.05, "white"], [115, "amber"]], "red"),
    row("NP", 102, "%", pair(now, "np"), 1, [[26.9, "white"], [46.2, "amber"], [102.5, "white"]], "red"),
    words("ITT", 240, 142), pair(now, "itt").map((heat, i) => value(heat.toFixed(0), XS[i] - 22, 142, 76, "\u00b0C",
      band(heat, [[800, "white"], [starting[i] ? 950 : 850, "amber"]], "red"))),
    row("NH", 182, "%", nh, 1, [[64, "amber"], [102.7, "white"]], "red"),
    row("NL", 222, "%", nh.map(spool), 1, [[NL.most, "white"]], "red"),
    // the blades are below their finest pitch in flight: estimate for the model's propeller
    pair(now, "blade").map((pitch, i) => runs[i] > 0.5 && pitch < 10 && note("B", XS[i], 262, "white")),
    words("OIL\nTEMP", 240, 306), pair(now, "oilHeat").map((heat, i) => {
      const colour = band(heat, [[45, "amber"], [115.5, "white"], [125.5, "amber"]], "red");
      return [value(heat.toFixed(0), XS[i] - 22, 304, 76, "\u00b0C", colour),
        gauge({ x: XS[i] - 4, y: 336, at: heat, low: -54, high: 150, colour, marks: [115, 125], good: [45, 115] })];
    }),
    words("OIL\nPRSS", 240, 386), pair(now, "oilPress").map((press, i) => {
      const colour = band(press, [[40, "red"], [55, nh[i] > 75 ? "amber" : "white"], [65.5, "white"]], "amber");
      return [value(press.toFixed(0), XS[i] - 22, 384, 76, "PSI", colour),
        gauge({ x: XS[i] - 4, y: 416, at: press, low: 0, high: 75, colour, marks: [40, 70], good: [55, 65] })];
    }),
    XS.map((x, i) => {
      const side = (i + 1) as 1 | 2, open = on(now[`valve${side}`]), feed = now[`feed${side}`];
      const stuck = on(now[`valveFail${side}`]);
      return [
        line([[x, 470], [x, 706]], { colour: open ? "green" : "white" }),
        on(now[`igniting${side}`]) && note("IGN", x, 466, "cyan"),
        value((now[`flow${side}`] * KILOGRAMS).toFixed(0), x, 526, 74),
        runs[i] > 0.5 && feed < LOW && note("PRSS LOW", x, 580, "amber"),
        valve(x, 648, open, "up", stuck ? "amber" : "green", 25),
        stuck && note("FAIL", x, 686, "amber"), words("FUEL", x, 726),
      ];
    }),
    words("FF KG/HR", 252, 526),
    line([[466, 44], [466, 758]], { colour: "white", width: 2 }), line([[466, 280], [698, 280]], { width: 2 }),
    words("TQ OF DAY", 482, 62, { align: "left" }), words("OAT", 566, 102, { align: "right" }),
    value(now.outside.toFixed(0), 622, 102, 96, "\u00b0C"), words("A", 582, 102),
    words("ALTITUDE", 566, 138, { align: "right" }), value(nearest(now.altitude, 10).toFixed(0), 622, 138, 96, "FT"),
    words("MAX TQ", 482, 182, { align: "left" }), words("ALLOW", 566, 214, { align: "right" }),
    value(rate.torque.toFixed(1), 622, 214, 96, "%"), words("A", 582, 214),
    words("MODE", 566, 250, { align: "right" }), note(rate.mode, 606, 250, "cyan", 64),
  ];
}
