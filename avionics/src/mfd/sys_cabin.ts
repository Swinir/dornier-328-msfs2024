/** The CPCS/OXYGEN page: cabin pressure and oxygen. AOM volume 2, PDF pages 121 to 126 and 605. */
import { cabinOf, told } from "../kit/air.ts";
import type { Colour } from "../kit/colours.ts";
import { clamp } from "../kit/numbers.ts";
import { band, box, line, note, notes, type Parts, tip, value, words } from "./parts.ts";
import { type Now, on } from "./sources.ts";

/** Feet of cabin altitude from which MAX CABIN ALT shows: the red panel's limit, PDF page 121. */
const HIGHEST = 9500;
/** While our systems do not run the bottle is full, and the masks fall at this cabin altitude in feet. Estimates. */
const FULL = 100, MASKS = 14000;

interface Scale {
  x: number; low: number; high: number;                     // of the whole line
  good: readonly [number, number];                          // drawn double
  at: number; colour: Colour;
  ticks: readonly number[];
}
const BOTTOM = 470, LONG = 320;
/** An upright scale with its pointer at the right. */
function scale({ x, low, high, good, at, colour, ticks }: Scale): Parts {
  const y = (value: number): number => BOTTOM - clamp((value - low) / (high - low), 0, 1) * LONG;
  return [
    line([[x, BOTTOM], [x, BOTTOM - LONG]], { width: 2 }),
    box(x - 14, y(good[1]), 14, y(good[0]) - y(good[1]), { width: 2 }),
    ticks.map(tick => line([[x - 14, y(tick)], [x, y(tick)]], { width: 2 })),
    words("0", x - 26, y(0)), tip(x + 4, y(at), 270, colour, 18),
  ];
}

export function cabin(now: Now): Parts {
  const { altitude: high, pressure: press, rate } = cabinOf(now), manual = on(now.pressureManual);
  const oxygen = told(now) ? now.oxygen : FULL, set = !manual && on(now.elevationSet);
  const flows = told(now) ? on(now.oxygenFlows) : on(now.masks) || high > MASKS;
  const heights = band(high, [[-1500, "red"], [HIGHEST, "white"]], "red");
  const presses = band(press, [[-0.5, "red"], [-0.2, "amber"], [6.9, "white"], [7.4, "amber"]], "red");
  const rates = band(Math.abs(rate), [[1000, "white"], [2500, "amber"]], "red");
  const fall = Math.abs(rate) < 25 ? 0 : Math.round(rate / 50) * 50;
  return [
    words("CABIN\nALTITUDE", 124, 46), value(String(Math.round(high / 50) * 50), 114, 106, 78, "FT", heights),
    words("DIFF PRSS", 290, 70), value(Math.max(-9, press).toFixed(2), 276, 106, 74, "PSI", presses),
    words("CABIN RATE", 446, 70), value(String(fall), 432, 106, 78, "FPM", rates),
    scale({ x: 124, low: -1500, high: 15000, good: [-1500, HIGHEST], at: high, colour: heights, ticks: [0, 5000] }),
    scale({ x: 290, low: -0.2, high: 8, good: [-0.2, 6.9], at: press, colour: presses, ticks: [0, 7.4] }),
    scale({ x: 442, low: -3000, high: 3000, good: [-1000, 1000], at: rate, colour: rates,
      ticks: [-2500, -2000, -1500, -500, 0, 500, 1500, 2000, 2500] }),
    words("UP", 404, 170), words("DN", 404, 450),
    words("CTRL MODE", 610, 176), note(manual ? "MAN" : "AUTO", 610, 204, "cyan", 70),
    words("LAND ELEV", 610, 252),
    value(set ? String(now.elevation) : "-----", 600, 280, 78, "FT", set ? "green" : "white"),
    notes(600, 344, 156, [[high >= HIGHEST, "MAX CABIN ALT", "red"], [on(now.cpcsFail), "AUTO CTRL FAIL", "amber"],
      [on(now.cpcsDiffers), "MISCOMPARE", "amber"]]),
    line([[32, 498], [698, 498]], { width: 2 }), words("OXY QTY 1", 176, 520),
    line([[178, 760], [178, 540]], { width: 2 }), box(178, 560, 14, 90, { width: 2 }),
    tip(174, 760 - oxygen * 2, 90, "white", 18), value(oxygen.toFixed(0), 92, 620, 56, "%"),
    notes(600, 600, 156, [[true, on(now.oxygenOff) ? "PAX OFF" : flows ? "PAX ON" : "PAX AUTO",
      "cyan"], [on(now.crewLow), "CREW PRSS LOW", "red"], [on(now.paxLow), "PAX PRSS LOW", "red"],
    [on(now.oxygenBlind), "OXY QTY 1 FAIL", "amber"], [on(now.oxygenLittle), "OXY QTY LOW", "amber"]]),
  ];
}
