/** The ELECTR page. AOM volume 2, PDF pages 239 to 245 and 597. What it shows is simulated in systems/. */
import type { Colour } from "../kit/colours.ts";
import { clamp } from "../kit/numbers.ts";
import { line, note, notes, type Part, type Parts, ring, shape, tip, value, words } from "./parts.ts";
import { type Now, on, pair } from "./sources.ts";

/** Volts between which a bus is healthy, PDF pages 243 to 245. */
const DC = [18, 32] as const, AC = [98, 132] as const, LOW = [16, 30] as const;
/** The most amperes of a generator. */
const LOAD = 400;
type Limits = readonly [number, number];
const good = (volts: number, [low, high]: Limits): boolean => volts > low && volts <= high;

/** The transformer rectifier unit is asked for and gives nothing. */
export const truFails = (now: Now): boolean => Math.round(now.truSwitch) !== 1 && !on(now.tru);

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
  const [extra, bus12, main] = [pair(now, "extra"), pair(now, "bus"), pair(now, "main")];
  const [amps, failed, empty] = [pair(now, "amps"), pair(now, "genFail"), pair(now, "batFail")];
  const hot = pair(now, "genHot"), boils = pair(now, "redBattery");
  return [
    words("DC-POWER", 342, 44),
    ["NON-ESS1", "1", "2", "NON-ESS2"].map((name, i) => {
      const x = [88, 206, 478, 596][i], fed = [extra[0], bus12[0], bus12[1], extra[1]][i];
      return [words(name, x, 62), bus(x, 78, i % 3 ? 62 : 92, good(fed, DC)), line([[x, 86], [x, 158]])];
    }),
    words("ESSENTIAL", 342, 94), bus(342, 110, 96, good(now.essential, DC)), line([[206, 113], [280, 113]]), tip(290, 113, 90),
    line([[478, 113], [404, 113]]), tip(394, 113, 270),
    main.map((dc, i) => volts(clamp(dc, 0, 99), i ? 526 : 148, 134, DC, 1, 58)),
    line([[88, 158], [596, 158]], { width: 5 }), tie(342, 158, on(now.dcTie)),
    [0, 1].map(i => {
      const x = i ? 596 : 88, load = Math.max(0, amps[i]);
      return [line([[x, 158], [x, 306]]), value(load.toFixed(0), x, 218, 56, "A", load > LOAD ? "amber" : "white"),
        notes(x, 248, 0, [[on(failed[i]), "FAIL", "amber"], [on(hot[i]), "OVHT", "amber"]]),
        words(i ? "GEN RH" : "GEN LH", x, 322)];
    }),
    pair(now, "battery").map((closed, i) => [line([[i ? 478 : 206, on(closed) ? 158 : 250], [i ? 478 : 206, 306]]),
      notes(i ? 478 : 206, 264, 0, [[on(boils[i]), "OVHT", "red"], [on(empty[i]), "FAIL", "amber"]]),
      words(`BATT ${i + 1}`, i ? 478 : 206, 322)]),
    on(now.ground) && [line([[300, 158], [300, 306]]), note(on(now.external) ? "ON" : "OFF", 300, 278, "cyan", 46),
      words("EXT", 300, 322)],
  ];
}

function alternating(now: Now): Parts {
  const [failed, phases, inverters] = [pair(now, "altFail"), pair(now, "phase"), pair(now, "inverter")];
  const [highs, lows] = [pair(now, "high"), pair(now, "low")], tru = on(now.tru), y = 446;
  const wire: Part[] = [line([[130, 544], [394, 544]]), line([[554, 544], [424, 544]])];
  return [
    line([[32, 346], [698, 346]], { width: 2 }), words("AC-POWER", 342, 368),
    [0, 1].map(i => {
      const x = i ? 596 : 88, healthy = good(phases[i], AC);
      return [words(`BUS ${i + 1}`, x, 380), bus(x, 397, 76, healthy), line([[x, 405], [x, 526]]),
        [0, 1, 2].map(phase => volts(phases[i], i ? 500 : 178, 374 + phase * 26, AC)),
        notes(x, 470, 0, [[phases[i] < AC[0], "AC VOLT FAIL", "amber"], [on(failed[i]), "FAIL", "amber"]])];
    }),
    line([[88, y], [596, y]]), tie(342, y, on(now.acTie)), wire,
    words("ALT LH", 88, 544), words("ALT RH", 596, 544),
    // alternating ground power, only to be seen on the ground: AOM volume 2, PDF page 244
    on(now.ground) && [words("EXT", 342, 478), note(on(now.externalAc) ? "ON" : "OFF", 342, 502, "cyan", 46)],
    // the transformer rectifier feeds the essential direct current bus
    shape([[388, 528], [430, 528], [430, 560], [388, 560]], { fill: "black", colour: tru ? "green" : "white" }),
    words("TRU", 409, 544), line([[409, 528], [409, 516]], { colour: tru ? "green" : "white" }),
    tip(409, 505, 0, tru ? "green" : "white"), words("ESS-DC", 409, 490), truFails(now) && note("FAIL", 350, 578, "amber"),
    [0, 1].map(i => {
      const x = i ? 608 : 76, near = i ? 490 : 186, runs = on(inverters[i]), low = lows[i];
      return [volts(highs[i], x, 630, AC), bus(x, 650, 76, good(highs[i], AC)), volts(low, near, 630, LOW, 0, 40),
        bus(near, 650, 66, good(low, LOW)), line([[near, 658], [near, 676]]), line([[x, 658], [x, 722]]),
        !runs && note("FAIL", x, 704, "amber"), words(`INV ${i + 1}`, x, 738)];
    }),
    line([[76, 676], [608, 676]]), [186, 490].map(x => ring(x, 676, 2, { fill: "white" })),
  ];
}
export const electr = (now: Now): Parts => [direct(now), alternating(now)];
