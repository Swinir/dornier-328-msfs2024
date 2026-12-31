/** The recorder of the engines' limits and what the key EXCEED shows of it: AOM volume 2, PDF pages 577 and 578. It
 * keeps the last event only, until the aircraft is switched off. An event starts by itself when a gauge of the engine
 * display turns red, or with the switch on EXCEED, and holds the highest value of each from 10 seconds before until 9
 * seconds after. The seconds beside a value are those in which it was red, at most 5 minutes. */
import { oilHeat, oilPress } from "../eicas/engine.ts";
import { generator, heat, torque } from "../eicas/gauges.ts";
import { Held, RUNS } from "../eicas/plane.ts";
import { NL, spool } from "../kit/spool.ts";
import { line, type Parts, box, words } from "./parts.ts";
import type { Now } from "./sources.ts";

const BEFORE = 10, AFTER = 9, MOST = 300;
const NAMES = ["TQ", "ITT", "NH", "NL", "NP", "OIL P", "OIL T"] as const;
type Name = typeof NAMES[number];
type Values = Readonly<Record<Name, number>>;
interface Peak { top: number; long: number }
export interface Event {
  readonly date: string; readonly time: string; readonly trigger: string;
  readonly sides: readonly [Record<Name, Peak>, Record<Name, Peak>];
}

const two = (value: number): string => String(Math.floor(value)).padStart(2, "0");
/** Each name with what `make` gives for it. */
function each<V>(make: (name: Name) => V): Record<Name, V> {
  const found = {} as Record<Name, V>;
  for (const name of NAMES) found[name] = make(name);
  return found;
}

export class Recorder {
  /** The last event, with the one that goes on now. */
  last: Event | undefined;
  private readonly held = new Held();
  private readonly past: { at: number; values: readonly [Values, Values] }[] = [];
  private clock = 0;
  private until = -1;
  private rest = true;                                      // the switch: it springs back from EXCEED, its 0

  step(now: Now, seconds: number): void {
    this.clock += seconds;
    const read = ([1, 2] as const).map(n => ({ TQ: now[`tq${n}`], ITT: now[`itt${n}`], NH: now[`nh${n}`],
      NL: spool(now[`nh${n}`]), NP: now[`np${n}`], "OIL P": now[`oilPress${n}`], "OIL T": now[`oilHeat${n}`] }));
    const values = [read[0], read[1]] as const, red = values.map((one, i) => this.red(one, i, seconds));
    const names = red.reduce<string[]>((all, one, i) => all.concat(one.map(name => `${"LR"[i]} ${name}`)), []);
    const pushed = now.exceedSwitch < 0.5 && !this.rest;
    this.rest = now.exceedSwitch < 0.5;
    if ((names.length || pushed) && this.clock > this.until) this.begin(now, names[0] ?? "CREW");
    if (names.length || pushed) this.until = this.clock + AFTER;
    if (this.last && this.clock <= this.until) {
      this.add(values);
      red.forEach((one, i) => one.forEach(name => {
        const peak = this.last!.sides[i][name];
        peak.long = Math.min(MOST, peak.long + seconds);
      }));
    }
    if (this.clock - (this.past[this.past.length - 1]?.at ?? -1) >= 1) this.past.push({ at: this.clock, values });
    while (this.past.length && this.past[0].at < this.clock - BEFORE) this.past.shift();
  }

  /** What is red, by the rules of the engine display. An engine that stands has no oil pressure, and that is right. */
  private red(one: Values, i: number, seconds: number): Name[] {
    const { held } = this, name = "exceed" + i, nh = one.NH, slow = nh < RUNS;
    const low = held.time(name + "low", one.NL > NL.most, seconds) > NL.seconds || one.NL > NL.short;
    const found: Record<Name, boolean> = {
      TQ: torque({ tq: one.TQ }, held, name, seconds).colour === "red", NL: low, NP: one.NP > 102.5,
      ITT: heat({ itt: one.ITT, nh }, held, name, seconds).colour === "red", NH: generator({ nh }).colour === "red",
      "OIL P": oilPress({ oilPress: one["OIL P"], nh }, held, name, seconds).colour === "red" && !slow,
      "OIL T": oilHeat({ oilHeat: one["OIL T"] }, held, name, seconds).colour === "red",
    };
    return NAMES.filter(name => found[name]);
  }

  private begin(now: Now, trigger: string): void {
    const none = () => each((): Peak => ({ top: -Infinity, long: 0 }));
    this.last = { date: two(now.day) + two(now.month) + two(now.year % 100),
      time: two(now.time / 3600 % 24) + two(now.time / 60 % 60), trigger, sides: [none(), none()] };
    for (const { values } of this.past) this.add(values);
  }
  private add(values: readonly [Values, Values]): void {
    this.last?.sides.forEach((side, i) => NAMES.forEach(name => {
      side[name].top = Math.max(side[name].top, values[i][name]);
    }));
  }
}

const COLUMNS = [250, 345, 440, 535] as const, TOP = 210, ROW = 27;
/** The box over the map. */
export function exceedance({ date, time, trigger, sides }: Event): Parts {
  const places = (name: Name): number => name === "ITT" || name.startsWith("OIL") ? 0 : 1;
  return [
    box(118, TOP - 34, 494, 328, { fill: "black", width: 2 }),
    words(`DATE: ${date}`, 140, TOP - 10, { align: "left" }), words(`TIME: ${time}`, 590, TOP - 10, { align: "right" }),
    words("ENG 1", (COLUMNS[0] + COLUMNS[1]) / 2, TOP + 20), words("ENG 2", (COLUMNS[2] + COLUMNS[3]) / 2, TOP + 20),
    COLUMNS.map((x, i) => words(i % 2 ? "TIME" : "MAX", x + 20, TOP + 46, { align: "right" })),
    line([[130, TOP + 60], [600, TOP + 60]], { width: 2 }),
    NAMES.map((name, row): Parts => [words(name + ":", 140, TOP + 78 + row * ROW, { align: "left" }),
      sides.map((side, i) => {
        const { top, long } = side[name], y = TOP + 78 + row * ROW, colour = long ? "red" as const : "white" as const;
        return [words(top.toFixed(places(name)), COLUMNS[i * 2] + 20, y, { align: "right", colour }),
          words(`${Math.floor(long / 60)}:${two(long % 60)}`, COLUMNS[i * 2 + 1] + 20, y, { align: "right", colour })];
      })]),
    words(`TRIGGERED BY: ${trigger}`, 140, TOP + 276, { align: "left" }),
  ];
}
