/** What the units behind this screen tell it: the simulator's one set of values as this side's air data computer,
 * attitude unit and receivers give it, with what has failed. AOM volume 2, PDF pages 563, 564 and 573; the units are
 * those of kit/health.ts, the primary display's part is pfd/sensed.ts. */
import { WRONG } from "../kit/apart.ts";
import { FREE, HOLD, measured } from "../kit/dme.ts";
import { acquired, attitude, generator, NORMAL, REVERSION, turned, type Unit, unit, units, working, works }
  from "../kit/health.ts";
import { OPEN, probed, PROBES } from "../kit/probes.ts";
import type { Now } from "./sources.ts";

const NEEDED = ["adc", "adcWrong", "ahrsMain", "ahrsAux", "ahrs", "ahrsWrong", "iac", "sg", "fwc", "dauA", "dauB", "nav",
  "dme", "adf", "probe"] as const satisfies readonly Unit[];
export const UNITS = { ...units(...NEEDED), ...REVERSION, ...HOLD, ...PROBES } as const;
export const WHOLE: Readonly<Record<keyof typeof UNITS, number>> = { ...working(...NEEDED), ...NORMAL, ...FREE, ...OPEN };

export function sensed(read: Now, side: number) {
  const air = unit(turned(read, "sourceAdc"), side), turn = unit(turned(read, "sourceAtt"), side);
  const tilt = works(read, "ahrsWrong", turn) ? 0 : WRONG.heading;
  const radio = ([1, 2] as const).map(n => {
    const lives = works(read, "nav", n);
    return { has: lives ? read[`has${n}`] : 0, dme: measured(read, n, lives && read[`has${n}`] > 0.5),
      adfSignal: works(read, "adf", n) ? read[`adfSignal${n}`] : 0 };
  });
  // a blocked probe or static port: the true airspeed goes by the speed that it shows
  const probe = probed(read, air);
  const slowed = probe && read.ias > 0 ? probe.ias / read.ias : 1;
  const now: Now = {
    ...read, failHeading: attitude(read, turn) ? read.failHeading : 1, heading: read.heading + tilt,
    trueHeading: read.trueHeading + tilt, tas: read.tas * slowed + (works(read, "adcWrong", air) ? 0 : WRONG.speed),
    ias: probe?.ias ?? read.ias, altitude: read.altitude + (probe?.off ?? 0), vertical: probe?.still ? 0 : read.vertical,
    has1: radio[0].has, has2: radio[1].has, hasDme1: radio[0].dme === undefined ? 0 : 1,
    hasDme2: radio[1].dme === undefined ? 0 : 1, dme1: radio[0].dme ?? 0, dme2: radio[1].dme ?? 0,
    adfSignal1: radio[0].adfSignal, adfSignal2: radio[1].adfSignal,
  };
  return { now, drawn: generator(read, unit(turned(read, "sourceSg"), side)), airless: !works(read, "adc", air),
    /** The air temperature, and with it the true airspeed: quick reference handbook, PDF page 297. */
    cold: !works(read, "probe", air),
    /** Whether any data of the aircraft's systems arrive. */
    systems: acquired(read, 1) || acquired(read, 2) };
}
