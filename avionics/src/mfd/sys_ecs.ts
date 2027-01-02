/** The ECS page: bleed air, packs and temperatures. AOM volume 2, PDF pages 117 to 127, 599 and 961 to 967. */
import { told } from "../kit/air.ts";
import type { Colour } from "../kit/colours.ts";
import { clamp } from "../kit/numbers.ts";
import { box, line, note, notes, type Parts, tip, value, valve, words } from "./parts.ts";
import { type Now, on, pair } from "./sources.ts";

/** Temperatures outside of these are not shown, PDF page 121. */
const SHOWN = [12, 35] as const;
/** High pressure air is taken below this speed of the gas generator, in percent: estimate. */
const IDLE = 75;
/** The temperature inside while our systems do not run: with a pack on, the knob's setting between 16 and 30 degrees,
 * else a mean of that and the air outside. Estimate. */
const inside = (now: Now, knob: number, packs: boolean): number =>
  packs ? 16 + clamp(knob, 0, 100) * 0.14 : (22 + now.outside) / 2;

function degrees(heat: number, manual: boolean, y: number): Parts {
  const seen = !manual && heat >= SHOWN[0] && heat <= SHOWN[1];
  return value(seen ? heat.toFixed(0) : "---", 354, y, 54, "\u00b0C");
}

/** A high pressure valve, drawn the other way round than the rest: green is shut, white open, and amber one that does
 * not shut when it is to: AOM volume 2, PDF page 966. */
const highPressure = (state: number, open: boolean): Colour => state > 1.5 ? "amber" : open ? "white" : "green";

/** Which valves are open and what they feed. */
interface Bleed {
  cross: boolean; taps: boolean[]; taken: boolean[]; high: boolean[]; open: boolean[]; packs: boolean[];
}

function estimated(now: Now): Bleed {
  const runs = pair(now, "burning"), taps = pair(now, "bleed").map(on), cross = on(now.crossBleed),
    open = pair(now, "packOff").map(off => !on(off));
  const taken = taps.map((tap, i) => tap && on(runs[i]));
  return { cross, taps, taken, open, high: taken.map((flows, i) => flows && pair(now, "nh")[i] < IDLE),
    packs: open.map((it, i) => it && (taken[i] || cross && taken[1 - i])) };
}
/** From our systems. A failed valve stands the other way than it is told to. */
function found(now: Now): Bleed {
  const taps = pair(now, "mainValve").map((valve, i) => valve === 1 || valve > 1.5 && !on(pair(now, "bleed")[i]));
  const open = pair(now, "packOpen").map(on);
  return { cross: now.crossValve === 1 || now.crossValve > 1.5 && !on(now.crossBleed), taps,
    taken: taps.map((tap, i) => tap && on(pair(now, "burning")[i])), high: pair(now, "highValve").map(on), open,
    packs: open };
}

export function ecs(now: Now): Parts {
  const { cross, taps, taken, high, packs } = told(now) ? found(now) : estimated(now), any = packs.some(Boolean);
  const heat = told(now) ? [now.cockpitHeat, now.cabinHeat]
    : [now.cockpitKnob, now.cabinKnob].map(knob => inside(now, knob, any));
  const colour = (flows: boolean): Colour => flows ? "green" : "white";
  const asked = pair(now, "packOff").map(off => !on(off));
  const failed = (valve: number, x: number, y: number): Parts => valve > 1.5 ? note("FAIL", x, y, "amber") : [];
  return [
    // with the right bleed off the left pack is on high whatever is chosen: quick reference handbook, PDF page 227
    note(on(now.high) || told(now) && !on(pair(now, "bleed")[1]) ? "HIGH" : "ECONOMY", 104, 88, "cyan", 130),
    box(236, 50, 236, 214, { width: 2 }), line([[236, 157], [472, 157]], { width: 2 }),
    words("COCKPIT", 354, 70), degrees(heat[0], on(now.cockpitManual), 98),
    words("CABIN", 354, 177), degrees(heat[1], on(now.cabinManual), 205),
    line([[102, 364], [624, 364]], { colour: colour(any) }),
    line([[200, 364], [200, 206], [222, 206]], { colour: colour(any) }), tip(234, 206, 90, colour(any)),
    line([[514, 364], [514, 114], [488, 114]], { colour: colour(any) }), tip(474, 114, 270, colour(any)),
    line([[102, 474], [624, 474]], { colour: colour(cross && (taken[0] || taken[1])) }), words("X-BLEED", 363, 434),
    valve(363, 474, cross, "level", "green", 24), failed(now.crossValve, 292, 452),
    on(now.mixingFail) && [note("REC FAN FAIL", 354, 128, "amber"), note("REC FAN FAIL", 354, 238, "amber")],
    [0, 1].map(i => {
      const x = i ? 624 : 102, way = i ? -1 : 1;
      return [
        line([[x, 364], [x, 474]], { colour: colour(packs[i]) }),
        line([[x, 474], [x, 670]], { colour: colour(taken[i]) }),
        line([[x, 670], [x, 704]], { colour: colour(taken[i] && !high[i]) }),
        line([[x, 666], [x + way * 96, 666], [x + way * 96, 704]], { colour: colour(high[i]) }),
        // what is asked of the valve, not what it does: AOM volume 2, PDF page 134
        valve(x, 422, asked[i], "up", asked[i] ? "green" : "white", 24),
        words(i ? "RH PACK" : "LH PACK", x + way * 34, 422, { align: i ? "right" : "left" }),
        valve(x, 604, taps[i], "up", taps[i] ? "green" : "white", 24),
        valve(x + way * 50, 666, high[i], "level", highPressure(pair(now, "highValve")[i], high[i]), 20),
        words("LP", x, 720), words("HP", x + way * 96, 720), words(i ? "RH" : "LH", x + way * 48, 746),
        failed(pair(now, "mainValve")[i], x - way * 54, 604), failed(pair(now, "highValve")[i], x + way * 108, 640),
        notes(x, 278, 124, [[on(pair(now, "packFan")[i]), "HX FAN FAIL", "amber"],
          [on(pair(now, "packHot")[i]), "PACK OVHT", "amber"]]),
        notes(x, 520, 100, [[on(pair(now, "bleedPressed")[i]), "OVPRSS", "amber"],
          [on(pair(now, "bleedHot")[i]), "OVHT", "amber"], [on(pair(now, "bleedLeak")[i]), "LEAK", "amber"]]),
      ];
    }),
    words("BLEED", 363, 720),
  ];
}
