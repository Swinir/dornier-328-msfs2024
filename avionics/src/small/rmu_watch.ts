/** What a radio management unit keeps an eye on whatever page it shows: the colours of the engine pages, which count
 * seconds as those of the engine screen do, the cautions of its second page, and whether that screen is dark (AOM
 * volume 2, PDF pages 220 and 685 to 687). */
import { oilHeat, oilPress } from "../eicas/engine.ts";
import { generator, heat, propeller, torque } from "../eicas/gauges.ts";
import { Held } from "../eicas/plane.ts";
import type { Side } from "../eicas/sources.ts";
import type { Colour } from "../kit/colours.ts";
import { acquired, generator as drawn, turned, unit } from "../kit/health.ts";
import { failed } from "../kit/limiter.ts";
import { Limiter } from "../kit/limiter.ts";
import type { Page } from "./rmu_memory.ts";
import { type Now, of, type Two } from "./rmu_sources.ts";

const BOTH: readonly Two[] = [1, 2];
const KEYS = ["tq", "np", "itt", "nh", "oilHeat", "oilPress"] as const;
export type Colours = Readonly<Record<typeof KEYS[number], Colour>>;

export class Watch {
  colours: readonly Colours[] = [];
  cautions: readonly string[] = [];
  /** A caution has come since the second engine page was last open: MSG flashes. That the page answers it is an
   * estimate. */
  news = false;
  private readonly held = new Held();
  private readonly limiter = new Limiter();

  step(now: Now, seconds: number, page?: Page): this {
    const sides = BOTH.map(n => {
      const side: Record<string, number> = { sync: 0 };
      for (const key of KEYS) side[key] = of(now, key, n);
      return side as unknown as Side;
    });
    this.colours = sides.map((one, i) => ({
      tq: torque(one, this.held, String(i), seconds).colour, np: propeller(one, sides[1 - i]).colour,
      itt: heat(one, this.held, String(i), seconds).colour, nh: generator(one).colour,
      oilHeat: oilHeat(one, this.held, String(i), seconds).colour,
      oilPress: oilPress(one, this.held, String(i), seconds).colour,
    }));
    const { text, colour } = this.limiter.step(now, now.ias), before = this.cautions;
    this.cautions = [
      ...(now.cabinFail > 0.5 ? ["CPCS AUTO FAIL"] : []),
      ...(now.standbyPitot > 0.5 && !(now.standbyPitotFail > 0.5) ? [] : ["PITOT S HEAT FAIL"]),
      ...BOTH.filter(n => of(now, "vaneFed", n) < 0.5 || failed(of(now, "vaneFail", n))).map(n => `${"LR"[n - 1]} AOA FAIL`),
      ...BOTH.filter(n => of(now, "batteryFail", n) > 0.5).map(n => `BATT ${n} FAIL`),
      ...(text === "RUDDER LIMITED" && colour === "amber" ? [text] : []),
    ];
    this.news = page !== "engine2" && (this.news || this.cautions.some(one => !before.includes(one)));
    return this;
  }
}

/** Whether no screen shows the engines: the middle one is dark and no MFD stands in for it, its symbol generator is
 * gone, or a channel that it takes its data from. */
export function dark(now: Now): boolean {
  const alone = failed(now.reversionFail) || now.standIn1 !== 2 && now.standIn2 !== 0;
  return now.eicasFed < 0.5 && alone || !drawn(now, unit(turned(now, "sourceSg"), 1)) 
    || BOTH.some(n => !acquired(now, n));
}
