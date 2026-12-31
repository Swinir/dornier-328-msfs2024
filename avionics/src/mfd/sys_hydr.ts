/** The HYDR page. AOM volume 2, PDF pages 400 to 412, 589 and 712. Our systems work out what it shows; where they do not
 * run, pressure and temperature follow from the pumps' switches and their electricity, estimates. */
import type { Colour } from "../kit/colours.ts";
import { type Brake, brakes, HOT, hot, told } from "../kit/hydraulics.ts";
import { clamp } from "../kit/numbers.ts";
import { band, box, line, note, notes, type Parts, tip, value, valve, words } from "./parts.ts";
import { type Now, on } from "./sources.ts";

/** Pounds a square inch: what a pump holds, and the limits of the white range. PDF page 404. */
const NOMINAL = 3000, GOOD = [1813, 3191] as const;
/** Why the standby pump runs, as its note says: PDF page 405. */
const RUNS = ["", "PMP ON", "PMP MAN", "PMP CONT"];

export function hydraulics(now: Now) {
  if (told(now)) {
    return { main: on(now.hydMainRuns), standby: on(now.hydStandbyRuns), press: now.hydPsi,
      brakes: now.hydBrakePsi, spoilersOnly: on(now.hydRollOnly), heat: clamp(now.hydHeat, -60, 200) };
  }
  const main = !on(now.mainOff) && Math.max(now.phase1, now.phase2) > 98, wanted = Math.round(now.standby);
  const standby = now.hydraulicBus > 18 && (wanted > 1 || wanted === 1 && !main && !on(now.ground));
  const press = main || standby ? NOMINAL : 0;
  // the valve keeps the roll spoilers' share when the pressure is low, or by its switch
  const spoilersOnly = now.priority > 1.5 || now.priority > 0.5 && press < GOOD[0];
  return { main, standby, press, brakes: NOMINAL, spoilersOnly, heat: clamp(now.outside + (press ? 45 : 0), -60, 200) };
}

/** The notes over the standby and the main pump. */
function pumps(now: Now): Parts {
  const { main, standby } = hydraulics(now);
  if (!told(now)) {
    return [notes(124, 496, 104, [[now.standby < 0.5, "PMP OFF", "cyan"], [now.standby > 1.5, "PMP MAN", "cyan"],
      [standby && now.standby < 1.5, "PMP CONT", "cyan"]]),
    notes(264, 496, 104, [[on(now.mainOff), "PMP INOP", "cyan"], [!on(now.mainOff) && !main, "PMP FAIL", "amber"]])];
  }
  const why = RUNS[clamp(Math.round(now.hydStandbyRuns), 0, 3)], fails = on(now.hydStandbyFail);
  return [
    notes(124, 484, 104, [[fails, "SYS FAIL", "amber"], [!fails && why !== "", why, "cyan"],
      [on(now.hydStandbyOff), "PMP OFF", "cyan"]]),
    notes(264, 484, 104, [[on(now.hydPumpInop), "PMP INOP", "cyan"], [on(now.hydPumpFail), "PMP FAIL", "amber"]]),
    notes(194, 520, 104, [[on(now.hydQtyFail), "QTY FAIL", "amber"], [on(now.hydQtyLow), "QTY LOW", "amber"]]),
    notes(420, 520, 104, [[on(now.hydAuxFail), "QTY FAIL", "amber"], [on(now.hydAuxLow), "QTY LOW", "amber"]]),
  ];
}

/** What stands on the right. */
function users(now: Now): Parts {
  const ours = told(now), off = ours ? on(now.skidInop) : on(now.skidOff);
  return notes(572, 204, 230, [
    [on(now.skidFail), "ANTI SKID FAIL", "amber"], [off, "ANTI SKID INOP", "cyan"],
    [on(now.bypassFail), "NWS BYPASS FAIL", "amber"], [on(now.steeringFail), "NWS FAIL", "amber"],
    [on(now.steeringOff), "NWS INOP", "cyan"],
    [on(now.hydCover), "HANDPMP COVER OPEN", "amber"], [on(now.levelSwitch), "PROXI LEV FAIL", "amber"],
    [on(now.lockSwitch), "PROXI LOCK FAIL", "amber"], [on(now.weightSwitch), "PROXI WOW FAIL", "amber"],
    [on(now.bypassSwitch), "PROXI BYPASS FAIL", "amber"], [on(now.switchUnit), "PROXI SYS FAIL", "amber"],
  ]);
}

/** What the system drives, in a cyan frame. */
const user = (text: string, x: number, y: number, wide: number, high: number): Parts =>
  [box(x - wide / 2, y - high / 2, wide, high, { colour: "cyan", width: 2, fill: "black" }),
    words(text, x, y - (text.split("\n").length - 1) * 12)];

/** One brake: AOM volume 2, PDF page 714. The magenta line goes from the pointer to where it would be in a minute, and a
 * probe without a signal has neither pointer nor figure; dashes for it are an estimate. */
function brake(x: number, now: Brake, outside: -1 | 1): Parts {
  const y = (degrees: number): number => 742 - clamp(degrees / 250, 0, 1) * 102,
    { heat, trend, dead } = now, colour: Colour = hot(now) ? "amber" : "white", side = x + outside * 8;
  return [box(x - 6, 640, 12, 102, { width: 2 }),
    line([[x - 6, y(HOT)], [x + 6, y(HOT)]], { width: 2, colour: "amber" }),
    !dead && [tip(side, y(heat), outside < 0 ? 90 : 270, colour, 12),
      Math.abs(y(heat) - y(heat + trend)) > 1
        && line([[side, y(heat)], [side, y(heat + trend)]], { width: 4, colour: "magenta" })],
    value(dead ? "---" : clamp(heat, 0, 800).toFixed(0), x + outside * 80, 690, 52, "\u00b0C", colour)];
}

export function hydr(now: Now): Parts {
  const { main, standby, press, brakes: stored, spoilersOnly, heat } = hydraulics(now), flow: Colour = press ? "green" : "white";
  const heats = brakes(now), parked = on(now.parking), beyond: Colour = spoilersOnly || !press ? "white" : "green";
  const psi: Colour = press > GOOD[0] && press < GOOD[1] ? "white" : "amber";
  const warm = band(heat, [[100.1, "white"], [135.1, "amber"]], "red");
  // dashed until the hand pump's cover is open: PDF page 712
  const aux = on(now.hydCover) ? {} : { dash: [10, 8] };
  const y = (share: number): number => 432 - clamp(share, 0, 1) * 132;
  return [
    line([[104, 122], [104, 172], [400, 172], [400, 100]], { colour: beyond }),
    line([[264, 100], [264, 206]], { colour: beyond }),
    line([[264, 206], [264, 452]], { colour: flow }), line([[167, 246], [264, 246]], { colour: flow }),
    line([[264, 452], [264, 545]], { colour: main ? "green" : "white" }),
    line([[124, 545], [124, 452], [264, 452]], { colour: standby ? "green" : "white" }),
    // the auxiliary system's own reservoir and hand pump
    line([[420, 545], [420, 100]], aux), line([[420, 160], [582, 160], [582, 100]], aux),
    user("LDG GEAR\nFLAPS\nNWS", 104, 86, 126, 76), user("NORMAL\nBRAKES", 264, 74, 110, 52),
    user(`P-BRK\n${parked ? "ON" : "OFF"}`, 418, 74, 110, 52), user("EMERG\nLDG GEAR", 582, 74, 126, 52),
    value(stored.toFixed(0), 264, 134, 64, "PSI", stored >= GOOD[0] && stored < GOOD[1] ? "white" : "amber"),
    on(now.hydAccuLow) && note("ACCU PRSS LOW", 440, 134, "amber"),
    valve(264, 206, !spoilersOnly, "up", spoilersOnly ? "white" : "green", 26),
    user("ROLL\nSPOILER", 104, 246, 126, 52),
    words("PRSS", 232, 282), words("TEMP", 298, 282),
    box(253, 300, 22, 132, { width: 2, fill: "black" }), line([[264, 300], [264, 432]], { width: 2 }),
    [GOOD[0], GOOD[1]].map(limit => line([[253, y(limit / 4000)], [264, y(limit / 4000)]], { width: 2 })),
    [100, 135].map(limit => line([[264, y((limit + 60) / 220)], [275, y((limit + 60) / 220)]], { width: 2 })),
    tip(250, y(press / 4000), 90, psi), tip(278, y((heat + 60) / 220), 270, warm),
    value(press.toFixed(0), 142, 366, 64, "PSI", psi), value(heat.toFixed(0), 332, 366, 52, "\u00b0C", warm),
    pumps(now),
    words("STBY", 124, 562), words("MAIN", 264, 562), words("AUX", 420, 562),
    users(now),
    line([[32, 588], [698, 588]], { width: 2 }), words("LH", 48, 608), words("RH", 682, 608),
    words("BRAKE TEMP", 365, 608),
    heats.some(hot) && note("BRK TEMP HIGH", 365, 638, "amber"),
    brake(152, heats[0], -1), brake(188, heats[1], 1), brake(522, heats[2], -1), brake(558, heats[3], 1),
  ];
}
