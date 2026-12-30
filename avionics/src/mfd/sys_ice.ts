/** The ICE PROTECT page. AOM volume 2, PDF pages 429 to 435 and 601. */
import { told } from "../kit/air.ts";
import type { Colour } from "../kit/colours.ts";
import { line, note, type Part, type Parts, ring, shape, tip, words } from "./parts.ts";
import { type Now, on, pair } from "./sources.ts";

/** Percent of ice on the airframe at which the detector speaks, as the lamp in data/model-behaviours.json. */
const ICE = 1;

/** What works is 1 and green, what has failed is 2 and amber: kit/air.ts. */
const shown = (part: number): Colour | undefined => part > 1.5 ? "amber" : part > 0.5 ? "green" : undefined;

/** A rubber boot with round corners, filled while it is full of air or has failed. */
function boot(x: number, y: number, wide: number, high: number, part: number): Part {
  const [w, h, cut] = [wide / 2, high / 2, 6];
  return shape([[x - w + cut, y - h], [x + w - cut, y - h], [x + w, y - h + cut], [x + w, y + h - cut],
    [x + w - cut, y + h], [x - w + cut, y + h], [x - w, y + h - cut], [x - w, y - h + cut]],
  shown(part) ? { colour: shown(part), fill: shown(part)! } : { fill: "black" });
}

/** The four panes from above: two in front, one at each side. */
function panes(now: Now): Parts {
  const heats = pair(now, "screenOff").map(off => on(off) ? 0 : 1);
  const front = told(now) ? pair(now, "frontPane") : heats, side = told(now) ? pair(now, "sidePane") : heats;
  return [-1, 1].map((way, i) => {
    const at = (x: number, y: number) => [355 + way * x, y] as const,
      how = (part: number) => shown(part) ? { colour: shown(part) } : {};
    return [shape([at(0, 98), at(50, 124), at(34, 164), at(0, 144)], how(front[i])),
      shape([at(54, 128), at(76, 206), at(46, 196), at(38, 168)], how(side[i])),
      front[i] > 1.5 && note("FAIL", ...at(127, 106), "amber"),
      side[i] > 1.5 && note("FAIL", ...at(127, 158), "amber")];
  });
}

export function iceProtect(now: Now): Parts {
  const cycle = Math.round(now.iceCycle), single = on(now.iceSingle), runs = pair(now, "burning"), y = 490, pipe = 588;
  const airfoil = single ? "SINGLE" : cycle < 1 ? "SLOW" : cycle > 1 ? "FAST" : "OFF";
  const valves = pair(now, "bootsOff").map(off => !on(off)), air = [0, 1].map(i => on(runs[i]) && valves[i]);
  const works = airfoil !== "OFF" && air.some(Boolean), flow: Colour = works ? "green" : "white", ours = told(now);
  const [outer, second, third, middle, inner] = ours ? [now.boot1, now.boot2, now.boot3, now.boot4, now.boot5]
    : [works, works, works, works, works].map(Number);
  const failed = on(now.airfoilFail) && airfoil !== "OFF";
  const intakes = ours ? pair(now, "intakeBoot") : [0, 1].map(i => Number(on(pair(now, "intake")[i]) && on(runs[i])));
  return [
    words("LH", 48, 58), words("RH", 682, 58),
    (ours ? on(now.detected) : now.ice > ICE || on(now.iceTest)) && note("ICE DETECTED", 355, 68, "cyan"),
    on(now.detectorFail) && note("ICE DETECTOR FAIL", 355, 42, "amber"), panes(now), words("WSHLD", 355, 214),
    words("PROP DE-ICER", 355, 268), words("ENGINE DE-ICER", 355, 326), words("AIRFOIL DE-ICER", 355, 402),
    note(failed ? airfoil + " FAIL" : airfoil, 355, 430, failed ? "amber" : "cyan", 84),
    line([[68, y], [650, y]], { colour: flow }), line([[355, y], [355, 706], [240, 706]], { colour: flow }),
    line([[355, 706], [470, 706]], { colour: flow }), line([[212, pipe], [498, pipe]], { colour: flow }),
    tip(340, pipe, 90, flow), tip(370, pipe, 270, flow),
    [0, 1].map(i => {
      const way = i ? 1 : -1, x = (far: number): number => 355 + way * far, side = (i + 1) as 1 | 2;
      const intake = on(now[`intake${side}`]), heat = Math.round(now[`propHeat${side}`]) !== 1;
      const bleed: Colour = on(runs[i]) ? "green" : "white", colour: Colour = valves[i] ? "green" : "white";
      return [
        on(now[`propFail${side}`]) ? note("FAIL", x(136), 268, "amber", 52)
          : note(heat ? "ON" : "OFF", x(136), 268, "cyan", 52),
        intakes[i] > 1.5 ? note("FAIL", x(66), 352, "amber", 52)
          : note(intake ? "ON" : "OFF", x(66), 352, "cyan", 52),
        line([[x(143), 370], [x(143), pipe], [x(300), pipe]], { colour: bleed }),
        boot(x(127), 350, 28, 56, intakes[i]), boot(x(159), 350, 28, 56, intakes[i]),
        boot(x(100), y, 64, 30, inner), boot(x(198), y, 64, 30, middle), boot(x(292), y, 64, 30, outer),
        words("BLEED", x(276), 556), tip(x(284), pipe, i ? 270 : 90, bleed),
        // without our systems the engines' air is taken to be weak at a standstill only
        ours && on(now[`iceBlind${side}`]) ? note("SENS FAIL", x(216), pipe, "amber")
          : (ours ? on(now[`iceLow${side}`]) : !on(runs[i])) && note("PRSS LOW", x(216), pipe, "amber"),
        ring(x(80), pipe, 24, { colour, fill: "black" }), words("SOV", x(80), pipe, { colour }),
        // the outer half of one side fills with the inner half of the other: PDF page 448
        boot(x(58), 706, 52, 26, i ? second : third), boot(x(124), 706, 56, 26, i ? third : second),
      ];
    }),
    boot(355, 650, 28, 52, second), boot(355, 712, 28, 56, third),
  ];
}
