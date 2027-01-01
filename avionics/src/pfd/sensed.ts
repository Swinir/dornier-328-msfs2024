/** What the units behind this screen tell it: the simulator's one set of values as each pilot's own air data computer,
 * attitude unit, radio altimeter and receivers give it, with what has failed. The simulator's own failures of its
 * instruments (PARTIAL PANEL ...) count beside ours. Then the comparison of what both pilots see: AOM volume 2, PDF
 * pages 547 to 551. */
import { apart, type Apart, measured, type Shown, WRONG } from "../kit/apart.ts";
import { FREE, HOLD, measured as far } from "../kit/dme.ts";
import { acquired, attitude, generator, NORMAL, REVERSION, turned, type Two, type Unit, unit, units, working, works }
  from "../kit/health.ts";
import { OPEN, probed, PROBES } from "../kit/probes.ts";
import { Flash } from "./flash.ts";
import type { Guide } from "./radio.ts";
import type { Now } from "./sources.ts";

const NEEDED = ["adc", "adcWrong", "ahrsMain", "ahrsAux", "ahrs", "ahrsWrong", "iac", "sg", "dauA", "dauB", "control",
  "radar", "radarWrong", "nav", "navWrong", "dme", "adf", "engineApart", "probe"] as const satisfies readonly Unit[];
export const UNITS = { ...units(...NEEDED), ...REVERSION, ...HOLD, ...PROBES } as const;
export const WHOLE: Readonly<Record<keyof typeof UNITS, number>> = { ...working(...NEEDED), ...NORMAL, ...FREE, ...OPEN };

/** The needles that a wrong receiver adds to: 127 is 2.5 dots of a localizer, 119 two of a glide slope (radio.ts). */
const LATERAL = WRONG.lateral / 2.5 * 127, SLOPE = WRONG.slope / 2 * 119;
const either = (one: number, broken: boolean): number => one > 0.5 || broken ? 1 : 0;

/** The values as the units of this side give them. Both receivers stay: a pilot can look at either. */
export function sensed(read: Now, side: number) {
  const air = unit(turned(read, "sourceAdc"), side), turn = unit(turned(read, "sourceAtt"), side);
  const own: Two = side === 2 ? 2 : 1, cross: Two = own === 1 ? 2 : 1;
  const airGone = !works(read, "adc", air), turnGone = !attitude(read, turn);
  const speed = works(read, "adcWrong", air) ? 0 : WRONG.speed, tilt = !works(read, "ahrsWrong", turn);
  const high = ([1, 2] as const).map(n => works(read, "adcWrong", n) ? 0 : WRONG.altitude);
  // a blocked probe or static port of an air data computer, and the altimeter that goes by each
  const probe = probed(read, air), off = ([1, 2] as const).map(n => probed(read, n)?.off ?? 0);
  // a pilot's own radio altimeter, or the other one when that has failed: estimate
  const radar = works(read, "radar", own) ? own : cross, fed = works(read, "radar", radar);
  const radio = ([1, 2] as const).map(n => {
    const lives = works(read, "nav", n), wrong = !works(read, "navWrong", n);
    return { has: lives ? read[`has${n}`] : 0, dme: far(read, n, lives && read[`has${n}`] > 0.5),
      cdi: read[`cdi${n}`] + (wrong ? LATERAL : 0), gsi: read[`gsi${n}`] + (wrong ? SLOPE : 0),
      adfSignal: works(read, "adf", n) ? read[`adfSignal${n}`] : 0 };
  });
  const now: Now = {
    ...read, failSpeed: either(read.failSpeed, airGone), failAltitude: either(read.failAltitude, airGone),
    failVertical: either(read.failVertical, airGone), failAttitude: either(read.failAttitude, turnGone),
    failHeading: either(read.failHeading, turnGone),
    ias: (probe?.ias ?? read.ias) + speed, mach: works(read, "probe", air) ? probe?.mach ?? read.mach : NaN,
    altitude1: read.altitude1 + high[0] + off[0], altitude2: read.altitude2 + high[1] + off[1],
    vertical: probe?.still ? 0 : read.vertical,
    // the simulator counts nose down and left wing down as positive
    pitch: read.pitch - (tilt ? WRONG.pitch : 0), bank: read.bank - (tilt ? WRONG.bank : 0),
    heading: read.heading + (tilt ? WRONG.heading : 0), radio: measured(read, radar, read.radio),
    has1: radio[0].has, has2: radio[1].has, hasDme1: radio[0].dme === undefined ? 0 : 1,
    hasDme2: radio[1].dme === undefined ? 0 : 1, dme1: radio[0].dme ?? 0, dme2: radio[1].dme ?? 0, cdi1: radio[0].cdi,
    cdi2: radio[1].cdi, gsi1: radio[0].gsi, gsi2: radio[1].gsi, adfSignal1: radio[0].adfSignal,
    adfSignal2: radio[1].adfSignal,
  };
  return { now, air, turn, fed, radar, drawn: generator(read, unit(turned(read, "sourceSg"), side)) };
}
export type Sensed = ReturnType<typeof sensed>;

/** What this pilot sees, for the comparison. `primary` is the source of the course; a radio counts with a localizer. */
export function shown({ now, air, turn, fed, radar }: Sensed, primary: Guide): Shown & { units: readonly string[] } {
  const level = now.failAttitude > 0.5, dark = now.failSpeed > 0.5 || now.failPitot > 0.5;
  const beam = primary.ok && primary.loc;
  return {
    units: ["A" + air, "T" + turn, "N" + primary.nav, "R" + radar],
    pitch: level ? undefined : -now.pitch, bank: level ? undefined : -now.bank,
    heading: now.failHeading > 0.5 ? undefined : now.heading, speed: dark ? undefined : now.ias,
    altitude: now.failAltitude > 0.5 ? undefined : now[`altitude${air}`],
    lateral: beam ? primary.lateral : undefined, slope: beam ? primary.slope : undefined,
    height: fed && now.radio <= 2500 ? now.radio : undefined,
  };
}
/** By which unit each value comes: the places in `units`. */
const FROM: Readonly<Record<keyof Apart, number>> = { IAS: 0, ALT: 0, ATT: 1, HDG: 1, LOC: 2, GS: 2, RA: 3 };
/** What stays in a steep attitude: page 551. */
const STAY: readonly string[] = ["ATT", "IAS", "ALT"];
export type Caution = keyof Apart | "ENG" | "FWC";

/** The amber words of the comparison: each flashes for five seconds and stays. Values from one unit never disagree. */
export class Comparison {
  private readonly flashes = new Map<Caution, Flash>();

  update(read: Now, mine: ReturnType<typeof shown>, others: ReturnType<typeof shown>, declutter: boolean,
    seconds: number): readonly Caution[] {
    const found = apart(mine, others), all = Object.keys(found) as (keyof Apart)[];
    const there = all.filter(key => found[key] && mine.units[FROM[key]] !== others.units[FROM[key]]) as Caution[];
    // the engine screen has found two channels that disagree on an engine: eicas/monitor.ts
    if (([1, 2] as const).some(n => !works(read, "engineApart", n) && acquired(read, n) && works(read, "dauA", n)
      && works(read, "dauB", n))) there.push("ENG");
    if (read.warningsApart > 0.5) there.push("FWC");               // the warning computers: handbook, page 272
    return ([...all, "ENG", "FWC"] as const).filter(key => {
      const flash = this.flashes.get(key) ?? new Flash();
      this.flashes.set(key, flash);
      return flash.lit(there.includes(key) && (!declutter || STAY.includes(key)), seconds);
    });
  }
}
