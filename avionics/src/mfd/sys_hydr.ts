/** The HYDR page. AOM volume 2, PDF pages 400 to 412 and 589. The simulator's aircraft has no hydraulics: pressure and
 * temperature follow from the pumps' switches and their electricity, estimates. */
import type { Colour } from "../kit/colours.ts";
import { clamp } from "../kit/numbers.ts";
import { band, box, line, note, notes, type Parts, tip, value, valve, words } from "./parts.ts";
import { type Now, on } from "./sources.ts";
import { power } from "./sys_electr.ts";

/** Pounds a square inch: what a pump holds, and the limits of the white range. PDF page 404. */
const NOMINAL = 3000, GOOD = [1813, 3191] as const;
/** Degrees at which a brake is hot, estimate. */
export const HOT = 400;

export function hydraulics(now: Now) {
  const main = !on(now.mainOff) && power(now).phases.some(Boolean), wanted = Math.round(now.standby);
  const standby = now.bus > 18 && (wanted > 1 || wanted === 1 && !main && !on(now.ground));
  const press = main || standby ? NOMINAL : 0;
  // the valve keeps the roll spoilers' share when the pressure is low, or by its switch
  const spoilersOnly = now.priority > 1.5 || now.priority > 0.5 && press < GOOD[0];
  return { main, standby, press, spoilersOnly, heat: clamp(now.outside + (press ? 45 : 0), -60, 200) };
}

/** The four brakes, estimates from the two of the simulator: the inner ones get a little less air and are warmer. */
export const brakes = (now: Now): readonly [number, number, number, number] =>
  [now.brake1, now.brake1 * 1.06, now.brake2 * 1.06, now.brake2].map(heat => clamp(heat, -60, 1200)) as
    [number, number, number, number];

/** What the system drives, in a cyan frame. */
const user = (text: string, x: number, y: number, wide: number, high: number): Parts =>
  [box(x - wide / 2, y - high / 2, wide, high, { colour: "cyan", width: 2, fill: "black" }),
    words(text, x, y - (text.split("\n").length - 1) * 12)];

function brake(x: number, heat: number, outside: -1 | 1): Parts {
  const y = (degrees: number): number => 742 - clamp(degrees / 600, 0, 1) * 102,
    colour: Colour = heat > HOT ? "amber" : "white";
  return [box(x - 6, 640, 12, 102, { width: 2 }),
    line([[x - 6, y(HOT)], [x + 6, y(HOT)]], { width: 2, colour: "amber" }),
    tip(x + outside * 8, y(heat), outside < 0 ? 90 : 270, colour, 12),
    value(heat.toFixed(0), x + outside * 80, 690, 52, "\u00b0C", colour)];
}

export function hydr(now: Now): Parts {
  const { main, standby, press, spoilersOnly, heat } = hydraulics(now), flow: Colour = press ? "green" : "white";
  const heats = brakes(now), parked = on(now.parking), beyond: Colour = spoilersOnly || !press ? "white" : "green";
  const psi: Colour = press > GOOD[0] && press < GOOD[1] ? "white" : "amber";
  const warm = band(heat, [[100.1, "white"], [135.1, "amber"]], "red");
  const y = (share: number): number => 432 - clamp(share, 0, 1) * 132;
  return [
    line([[104, 122], [104, 172], [400, 172], [400, 100]], { colour: beyond }),
    line([[264, 100], [264, 206]], { colour: beyond }),
    line([[264, 206], [264, 452]], { colour: flow }), line([[167, 246], [264, 246]], { colour: flow }),
    line([[264, 452], [264, 545]], { colour: main ? "green" : "white" }),
    line([[124, 545], [124, 452], [264, 452]], { colour: standby ? "green" : "white" }),
    // the auxiliary system's own reservoir and hand pump
    line([[420, 545], [420, 100]], { dash: [10, 8] }), line([[420, 160], [582, 160], [582, 100]], { dash: [10, 8] }),
    user("LDG GEAR\nFLAPS\nNWS", 104, 86, 126, 76), user("NORMAL\nBRAKES", 264, 74, 110, 52),
    user(`P-BRK\n${parked ? "ON" : "OFF"}`, 418, 74, 110, 52), user("EMERG\nLDG GEAR", 582, 74, 126, 52),
    value(String(NOMINAL), 264, 134, 64, "PSI"),
    valve(264, 206, !spoilersOnly, "up", spoilersOnly ? "white" : "green", 26),
    user("ROLL\nSPOILER", 104, 246, 126, 52),
    words("PRSS", 232, 282), words("TEMP", 298, 282),
    box(253, 300, 22, 132, { width: 2, fill: "black" }), line([[264, 300], [264, 432]], { width: 2 }),
    [GOOD[0], GOOD[1]].map(limit => line([[253, y(limit / 4000)], [264, y(limit / 4000)]], { width: 2 })),
    [100, 135].map(limit => line([[264, y((limit + 60) / 220)], [275, y((limit + 60) / 220)]], { width: 2 })),
    tip(250, y(press / 4000), 90, psi), tip(278, y((heat + 60) / 220), 270, warm),
    value(press.toFixed(0), 142, 366, 64, "PSI", psi), value(heat.toFixed(0), 332, 366, 52, "\u00b0C", warm),
    notes(124, 496, 104, [[now.standby < 0.5, "PMP OFF", "cyan"], [now.standby > 1.5, "PMP MAN", "cyan"],
      [standby && now.standby < 1.5, "PMP CONT", "cyan"]]),
    notes(264, 496, 104, [[on(now.mainOff), "PMP INOP", "cyan"], [!on(now.mainOff) && !main, "PMP FAIL", "amber"]]),
    words("STBY", 124, 562), words("MAIN", 264, 562), words("AUX", 420, 562),
    notes(572, 204, 230, [[!on(now.antiSkid), "ANTI SKID INOP", "cyan"], [on(now.steeringOff), "NWS INOP", "cyan"]]),
    line([[32, 588], [698, 588]], { width: 2 }), words("LH", 48, 608), words("RH", 682, 608),
    words("BRAKE TEMP", 365, 608),
    Math.max(...heats) > HOT && note("BRK TEMP HIGH", 365, 638, "amber"),
    brake(152, heats[0], -1), brake(188, heats[1], 1), brake(522, heats[2], -1), brake(558, heats[3], 1),
  ];
}
