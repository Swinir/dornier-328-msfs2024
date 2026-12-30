/** The ELECTR page. AOM volume 2, PDF pages 239 to 245 and 597. The simulator's aircraft has one direct current bus
 * and no alternating current: that half follows from the engines and the switches, an estimate. */
import type { Colour } from "../kit/colours.ts";
import { clamp } from "../kit/numbers.ts";
import { line, note, notes, type Part, type Parts, ring, shape, tip, value, words } from "./parts.ts";
import { type Now, on, pair } from "./sources.ts";

/** Volts between which a bus is healthy, PDF pages 243 to 245. */
const DC = [18, 32] as const, AC = [98, 132] as const, LOW = [16, 30] as const;
/** The most amperes of a generator. */
const LOAD = 400;
/** The propeller speed in percent that the alternators need, estimate. */
const SPINS = 60;
type Limits = readonly [number, number];
const good = (volts: number, [low, high]: Limits): boolean => volts > low && volts <= high;

export interface Power {
  readonly alternators: readonly boolean[];
  readonly phases: readonly number[];                       // volts of both alternating current buses
  readonly inverters: readonly boolean[];
  readonly tru: boolean;                                    // the transformer rectifier unit
}
export function power(now: Now): Power {
  const spins = pair(now, "np"), runs = pair(now, "burning"), off = pair(now, "altOff");
  const alternators = [0, 1].map(i => on(runs[i]) && spins[i] > SPINS && !on(off[i])), tie = on(now.acTie);
  const phases = [0, 1].map(i => alternators[i] || tie && alternators[1 - i] ? 115 : 0);
  const feeds = Math.round(now.tru), tru = feeds < 1 ? phases[0] > 0 : feeds > 1 ? phases[1] > 0 : phases.some(Boolean);
  return { alternators, phases, tru, inverters: pair(now, "invOff").map(one => !on(one) && good(now.bus, DC)) };
}

/** A bus: two lines, green with a healthy voltage. */
const bus = (x: number, y: number, long: number, healthy: boolean): Parts => [0, 7].map(down =>
  line([[x - long / 2, y + down], [x + long / 2, y + down]], { colour: healthy ? "green" : "amber", width: 3 }));
const volts = (now: number, x: number, y: number, limits: Limits, places = 0, wide = 48): Parts =>
  value(now.toFixed(places), x, y, wide, "V", good(now, limits) ? "white" : "amber");
/** A switch between two halves: upright green when open, along the line in white when closed. */
function tie(x: number, y: number, closed: boolean): Parts {
  const colour: Colour = closed ? "white" : "green";
  return [shape([[x - 13, y - 13], [x + 13, y - 13], [x + 13, y + 13], [x - 13, y + 13]], { colour, fill: "black" }),
    line(closed ? [[x - 12, y], [x + 12, y]] : [[x, y - 12], [x, y + 12]], { colour, width: 3 })];
}

function direct(now: Now): Parts {
  const dc = clamp(now.bus, 0, 99), healthy = good(dc, DC), extra = pair(now, "extraOff");
  const [turning, amps, switched, runs] = [pair(now, "generating"), pair(now, "amps"), pair(now, "generator"),
    pair(now, "burning")];
  return [
    words("DC-POWER", 342, 44),
    ["NON-ESS1", "1", "2", "NON-ESS2"].map((name, i) => {
      const x = [88, 206, 478, 596][i], fed = healthy && !(i === 0 && on(extra[0]) || i === 3 && on(extra[1]));
      return [words(name, x, 62), bus(x, 78, i % 3 ? 62 : 92, fed), line([[x, 86], [x, 158]])];
    }),
    words("ESSENTIAL", 342, 94), bus(342, 110, 96, healthy), line([[206, 113], [280, 113]]), tip(290, 113, 90),
    line([[478, 113], [404, 113]]), tip(394, 113, 270),
    volts(dc, 148, 134, DC, 1, 58), volts(dc, 526, 134, DC, 1, 58),
    line([[88, 158], [596, 158]], { width: 5 }), tie(342, 158, on(now.dcTie)),
    [0, 1].map(i => {
      const x = i ? 596 : 88, load = Math.max(0, amps[i]);
      return [line([[x, 158], [x, 306]]), value(load.toFixed(0), x, 218, 56, "A", load > LOAD ? "amber" : "white"),
        // not a failure on the ground with a standing engine
        notes(x, 248, 0, [[!on(turning[i]) && on(switched[i]) && (on(runs[i]) || !on(now.ground)), "FAIL", "amber"]]),
        words(i ? "GEN RH" : "GEN LH", x, 322)];
    }),
    pair(now, "battery").map((closed, i) => [line([[i ? 478 : 206, on(closed) ? 158 : 250], [i ? 478 : 206, 306]]),
      words(`BATT ${i + 1}`, i ? 478 : 206, 322)]),
    on(now.ground) && [line([[300, 158], [300, 306]]), note(on(now.external) ? "ON" : "OFF", 300, 278, "cyan", 46),
      words("EXT", 300, 322)],
  ];
}

function alternating(now: Now): Parts {
  const { alternators, phases, inverters, tru } = power(now), y = 446;
  const wire: Part[] = [line([[130, 544], [394, 544]]), line([[554, 544], [424, 544]])];
  return [
    line([[32, 346], [698, 346]], { width: 2 }), words("AC-POWER", 342, 368),
    [0, 1].map(i => {
      const x = i ? 596 : 88, healthy = good(phases[i], AC);
      return [words(`BUS ${i + 1}`, x, 380), bus(x, 397, 76, healthy), line([[x, 405], [x, 526]]),
        [0, 1, 2].map(phase => volts(phases[i], i ? 500 : 178, 374 + phase * 26, AC)),
        !alternators[i] && note("FAIL", x, 484, "amber")];
    }),
    line([[88, y], [596, y]]), tie(342, y, on(now.acTie)), wire,
    words("ALT LH", 88, 544), words("ALT RH", 596, 544),
    // the transformer rectifier feeds the essential direct current bus
    shape([[388, 528], [430, 528], [430, 560], [388, 560]], { fill: "black", colour: tru ? "green" : "white" }),
    words("TRU", 409, 544), line([[409, 528], [409, 516]], { colour: tru ? "green" : "white" }),
    tip(409, 505, 0, tru ? "green" : "white"), words("ESS-DC", 409, 490), !tru && note("FAIL", 350, 578, "amber"),
    [0, 1].map(i => {
      const x = i ? 608 : 76, near = i ? 490 : 186, runs = inverters[i];
      // either inverter feeds both of the low voltage buses
      const low = inverters.some(Boolean) ? 26 : 0;
      return [volts(runs ? 115 : 0, x, 630, AC), bus(x, 650, 76, runs), volts(low, near, 630, LOW, 0, 40),
        bus(near, 650, 66, good(low, LOW)), line([[near, 658], [near, 676]]), line([[x, 658], [x, 722]]),
        !runs && note("FAIL", x, 704, "amber"), words(`INV ${i + 1}`, x, 738)];
    }),
    line([[76, 676], [608, 676]]), [186, 490].map(x => ring(x, 676, 2, { fill: "white" })),
  ];
}
export const electr = (now: Now): Parts => [direct(now), alternating(now)];
