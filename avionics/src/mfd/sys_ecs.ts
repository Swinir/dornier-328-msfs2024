/** The ECS page: bleed air, packs and temperatures. AOM volume 2, PDF pages 117 to 127, 599 and 961 to 967. */
import type { Colour } from "../kit/colours.ts";
import { clamp } from "../kit/numbers.ts";
import { box, line, note, type Parts, tip, value, valve, words } from "./parts.ts";
import { type Now, on, pair } from "./sources.ts";

/** Temperatures outside of these are not shown, PDF page 121. */
const SHOWN = [12, 35] as const;
/** High pressure air is taken below this speed of the gas generator, in percent: estimate. */
const IDLE = 75;
/** The simulator has no temperatures inside: with a pack on, the knob's setting between 16 and 30 degrees, else a mean
 * of that and the air outside. Estimate. */
const inside = (now: Now, knob: number, packs: boolean): number =>
  packs ? 16 + clamp(knob, 0, 100) * 0.14 : (22 + now.outside) / 2;

function degrees(heat: number, manual: boolean, y: number): Parts {
  const seen = !manual && heat >= SHOWN[0] && heat <= SHOWN[1];
  return value(seen ? heat.toFixed(0) : "---", 354, y, 54, "\u00b0C");
}

export function ecs(now: Now): Parts {
  const runs = pair(now, "burning"), taps = pair(now, "bleed"), off = pair(now, "packOff"), cross = on(now.crossBleed);
  const taken = [0, 1].map(i => on(taps[i]) && on(runs[i])),
    supply = [0, 1].map(i => taken[i] || cross && taken[1 - i]);
  const packs = [0, 1].map(i => supply[i] && !on(off[i])), any = packs.some(Boolean);
  const colour = (flows: boolean): Colour => flows ? "green" : "white";
  return [
    note(on(now.high) ? "HIGH" : "ECONOMY", 104, 88, "cyan", 130),
    box(236, 50, 236, 214, { width: 2 }), line([[236, 157], [472, 157]], { width: 2 }),
    words("COCKPIT", 354, 70), degrees(inside(now, now.cockpitKnob, any), on(now.cockpitManual), 98),
    words("CABIN", 354, 177), degrees(inside(now, now.cabinKnob, any), on(now.cabinManual), 205),
    line([[102, 364], [624, 364]], { colour: colour(any) }),
    line([[200, 364], [200, 206], [222, 206]], { colour: colour(any) }), tip(234, 206, 90, colour(any)),
    line([[514, 364], [514, 114], [488, 114]], { colour: colour(any) }), tip(474, 114, 270, colour(any)),
    line([[102, 474], [624, 474]], { colour: colour(cross && (taken[0] || taken[1])) }), words("X-BLEED", 363, 434),
    valve(363, 474, cross, "level", "green", 24),
    [0, 1].map(i => {
      const x = i ? 624 : 102, way = i ? -1 : 1, high = taken[i] && pair(now, "nh")[i] < IDLE, open = !on(off[i]);
      return [
        line([[x, 364], [x, 474]], { colour: colour(packs[i]) }),
        line([[x, 474], [x, 670]], { colour: colour(taken[i]) }),
        line([[x, 670], [x, 704]], { colour: colour(taken[i] && !high) }),
        line([[x, 666], [x + way * 96, 666], [x + way * 96, 704]], { colour: colour(high) }),
        valve(x, 422, open, "up", open ? "green" : "white", 24),
        words(i ? "RH PACK" : "LH PACK", x + way * 34, 422, { align: i ? "right" : "left" }),
        valve(x, 604, on(taps[i]), "up", on(taps[i]) ? "green" : "white", 24),
        valve(x + way * 50, 666, high, "level", high ? "green" : "white", 20),
        words("LP", x, 720), words("HP", x + way * 96, 720), words(i ? "RH" : "LH", x + way * 48, 746),
      ];
    }),
    words("BLEED", 363, 720),
  ];
}
