/** The FUEL page. AOM volume 2, PDF pages 373 to 379 and 593; places and colours by the photo of the lit page. */
import { clamp } from "../kit/numbers.ts";
import { quantity, split, TANKS, used } from "./fuel.ts";
import { band, line, note, type Part, type Parts, shape, tip, value, valve, words } from "./parts.ts";
import { type Now, on } from "./sources.ts";
import { KILOGRAMS, LOW } from "./sys_engine.ts";

const MIDDLE = 362, XS = [97, 627] as const, CROSS = 432, FLOOR = 640, SIDES = [1, 2] as const;
/** The low level warning of a feeder tank: 170 pounds, PDF page 374. */
const FEEDER_LOW = 77;
/** The tanks of the left wing from the outside inwards: left edge, right edge and their roofs. */
const SHAPES = [["feeder", 44, 124, 578, 568], ["outer", 124, 226, 568, 555], ["inner", 226, 354, 555, 555]] as const;

/** Fuel is a little warmer than the air and warms further on its way through the engine's heater: estimates. */
export const tankHeat = (now: Now): number => clamp(now.outside + 0.6 * Math.max(0, 15 - now.outside) * 0.6, -60, 60);
export const feedHeat = (now: Now, runs: boolean): number => clamp(tankHeat(now) + (runs ? 32 : 0), -60, 90);

function tanks(now: Now, which: 1 | 2): Parts {
  const mirror = (x: number): number => which === 1 ? x : 2 * MIDDLE - x, whole = quantity(now, which);
  const parts = split(whole ?? 0), low = parts.feeder < FEEDER_LOW;
  return SHAPES.map(([name, outside, inside, far, near]): Parts => {
    const full = clamp(parts[name] / TANKS[name], 0, 1), top = (roof: number) => FLOOR - (FLOOR - roof) * full;
    const colour = name === "feeder" && low ? "amber" : "white";
    const body = (roofs: readonly [number, number], how: object): Part => shape([[mirror(outside), FLOOR],
      [mirror(outside), roofs[0]], [mirror(inside), roofs[1]], [mirror(inside), FLOOR]], how);
    return [
      full > 0 && body([top(far), top(near)], { fill: "cyan", bare: true }), body([far, near], { width: 2 }),
      value(whole === undefined ? "---" : parts[name].toFixed(0), mirror((outside + inside) / 2), 618,
        name === "feeder" ? 48 : 62, "", colour),
    ];
  });
}

function feed(now: Now, which: 1 | 2): Parts {
  const x = XS[which - 1], open = on(now[`valve${which}`]), runs = on(now[`burning${which}`]);
  const heat = feedHeat(now, runs), colour = runs && open ? "green" : "white", press = now[`feed${which}`],
    electric = on(now[`pump${which}`]);
  const jetOff = on(now[`jetOff${which}`]), inside = which === 1 ? 1 : -1;
  // without the engine's own fuel stream the jet pump cannot work: no fault then, only off
  const jet = !jetOff && runs;
  return [
    words(which === 1 ? "LH\nENG" : "RH\nENG", x, 58), line([[x, 112], [x, 566]], { colour }),
    tip(x, 106, 0, colour, 18),
    value(heat.toFixed(0), x + inside * 74, 144, 54, "\u00b0C", band(heat, [[3, "amber"], [58, "white"]], "amber")),
    runs && press < LOW && note("PRSS LOW", x, 252, "amber", 116),
    valve(x, 334, open, "up", open ? "green" : "amber", 27),
    note(electric ? "ELPMP ON" : "ELPMP OFF", x, 482, "cyan", 128),
    note(jet ? "JETPMP ON" : "JETPMP OFF", x, 508, jet ? "cyan" : "amber", 128),
  ];
}

export function fuel(now: Now): Parts {
  const way = Math.round(clamp(now.crossFeed, 0, 2)) - 1, apu = on(now.apu), branch = apu ? "green" : "white";
  const [left, right] = [quantity(now, 1), quantity(now, 2)], heat = tankHeat(now);
  const sum = left === undefined || right === undefined ? undefined : left + right;
  const told = (kilograms: number | undefined): string => kilograms === undefined ? "----" : kilograms.toFixed(0);
  return [
    SIDES.map(which => {
      const x = which === 1 ? 262 : 462;
      return [value((now[`flow${which}`] * KILOGRAMS).toFixed(0), x, 58, 70),
        value(used(now, which).toFixed(0), x, 86, 70)];
    }),
    words("FF KG/HR\nUSED KG", MIDDLE, 59),
    // the cross line and the branch to the auxiliary power unit behind it
    line([[XS[0], CROSS], [XS[1], CROSS]], { colour: "green" }),
    line([[440, CROSS], [440, 262]], { colour: branch }), tip(440, 252, 0, branch, 18),
    words("APU", 440, 232), valve(440, 334, apu, "up", branch, 27),
    words("X-FEED", MIDDLE - 6, 390), valve(MIDDLE, CROSS, way !== 0, "level", "green", 27),
    // closed the arrow points up, open to the side that gets the fuel: PDF page 379
    tip(MIDDLE + way * 25, CROSS - (way ? 0 : 25), way < 0 ? 270 : way ? 90 : 0, "green", 15),
    SIDES.map(which => [feed(now, which), tanks(now, which)]),
    words(on(now.calculated) ? "TOTAL QTY CALC" : "TOTAL QTY", MIDDLE, 662),
    value(told(left), 238, 690, 74, "KG", "white", true), value(told(sum), MIDDLE, 690, 74),
    value(told(right), 486, 690, 74, "KG"),
    words("PRESEL QTY", 316, 721, { align: "right" }), value("----", MIDDLE, 721, 74, "KG"),
    words("TANK TEMP.", 316, 752, { align: "right" }),
    value(heat.toFixed(0), MIDDLE, 752, 74, "\u00b0C", band(heat, [[-38, "amber"], [55, "white"]], "amber")),
  ];
}
