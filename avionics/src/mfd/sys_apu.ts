/** The page of the auxiliary power unit. The key is in AOM volume 2, PDF page 488; its picture is not in the manual, so
 * all that stands here is an estimate in the style of the ENGINE page. The limits are those of
 * systems/core/src/apu.rs. */
import type { Colour } from "../kit/colours.ts";
import { clamp } from "../kit/numbers.ts";
import { band, box, line, note, notes, type Parts, tip, value, valve, words } from "./parts.ts";
import { type Now, on } from "./sources.ts";
import { KILOGRAMS } from "./sys_engine.ts";

/** Degrees at which its control shuts it down, in a start and running, and percent of its speed. */
const HOT = { start: 974, run: 720 } as const, FAST = 108, READY = 95;
const STARTS = 1, STATES = ["OFF", "START", "RUN", "STOP"] as const;
const X = 200;

/** A flat scale with its pointer below. */
const scale = (y: number, share: number, limit: number, colour: Colour): Parts => {
  const long = 220, place = (part: number): number => X - long / 2 + clamp(part, 0, 1) * long;
  return [line([[place(0), y - 9], [place(0), y], [place(1), y], [place(1), y - 9]], { width: 2 }),
    line([[place(limit), y - 9], [place(limit), y]], { width: 3, colour: "red" }), tip(place(share), y + 4, 0, colour, 13)];
};

/** Why its control shut it down, by the number the systems give: quick reference handbook, PDF page 57. */
const TRIPS: Readonly<Record<number, string>> = { 1: "OVERSPEED", 2: "OVERSPEED EGT", 3: "OIL PRESS LOW" };

export function apu(now: Now): Parts {
  const state = clamp(Math.round(now.apuState), 0, 3), least = state === STARTS ? HOT.start : HOT.run;
  const heat = band(now.apuHeat, [[least, "white"]], "red"), speed = band(now.apuSpeed, [[FAST, "white"]], "red");
  const ready = state === 2 && now.apuSpeed >= READY, feeds = on(now.apuOnline), blows = on(now.apuAir);
  const stuck = now.apu > 1.5, air = now.apuAirValve > 1.5, flow: Colour = blows ? "green" : "white";
  return [
    words("APU", 365, 52), note(ready ? "READY" : STATES[state], 365, 84, "cyan", 90),
    notes(365, 116, 110, [[on(now.redApu), "APU FIRE", "red"], [on(now.apuFail), "APU FAIL", "amber"]]),
    now.apuTrip in TRIPS && note(TRIPS[now.apuTrip], 365, 776, "amber"),
    words("SPEED", X, 160), value(now.apuSpeed.toFixed(0), X, 190, 76, "%", speed), scale(230, now.apuSpeed / 120, 0.9, speed),
    words("EGT", X, 290), value(now.apuHeat.toFixed(0), X, 320, 76, "\u00b0C", heat),
    scale(360, now.apuHeat / 1100, least / 1100, heat),
    words("FF KG/HR", X, 420), value((now.apuFlow * KILOGRAMS).toFixed(0), X, 450, 76),
    line([[X, 480], [X, 690]], { colour: on(now.apu) ? "green" : "white" }),
    valve(X, 580, now.apu === 1, "up", stuck ? "amber" : on(now.apu) ? "green" : "white", 25),
    stuck && note("FAIL", X + 74, 580, "amber"), words("FUEL", X, 710),
    line([[365, 150], [365, 758]], { width: 2 }),
    box(490, 160, 100, 44, { colour: "cyan", width: 2 }), words("DC BUS", 540, 182),
    line([[540, 204], [540, 330]], { colour: feeds ? "green" : "white" }),
    value(Math.max(0, now.apuAmps).toFixed(0), 540, 262, 60, "A"), words("GEN", 540, 348),
    notes(540, 382, 80, [[on(now.apuGenFail), "FAIL", "amber"], [on(now.apuGenHot), "OVHT", "amber"],
      [!feeds && !on(now.apuGenFail), "OFF", "cyan"]]),
    line([[540, 500], [540, 690]], { colour: flow }), tip(540, 490, 0, flow, 18), words("BLEED", 540, 466),
    valve(540, 580, now.apuAirValve === 1, "up", air ? "amber" : flow, 25), air && note("FAIL", 614, 580, "amber"),
    on(now.apuLeak) && note("LEAK", 540, 650, "amber"), words("APU", 540, 710),
  ];
}
