/** What a radio management unit asks of the simulator. The names are in the 2024 SDK, "Event IDs", radio pages. */
import type { Orders } from "../kit/display.ts";
import { held, holding } from "../kit/dme.ts";
import { works } from "../kit/health.ts";
import { of, there, type Now, type Two } from "./rmu_sources.ts";
import type { Memory } from "./rmu_memory.ts";
import { ADF, COM, COM_NARROW, codeAfter, NAV, packed, round, tuned, tunedAdf } from "./rmu_tuning.ts";

type Order = Orders[number];
const hertz = (mhz: number) => Math.round(mhz * 1e6);
const own = (name: string, value: number): Order => [`L:DO328_${name}`, "number", value];

export const band = (now: Now, kind: "com" | "nav", n: Two) =>
  kind === "nav" ? NAV : of(now, "spacing", n) > 0.5 ? COM_NARROW : COM;

/** Whether this unit may tune a radio: it must answer (one that does not has dashes: AOM volume 2, PDF
 * page 217), and the clearance head locks the first ones in emergency. */
export function free(now: Now, kind: "com" | "nav" | "adf", n: Two): boolean {
  return there(now, kind, n) && !(kind !== "adf" && n === 1 && now.emergency > 0.5);
}

export function preset(now: Now, kind: "com" | "nav", n: Two, mhz: number): Order[] {
  if (!free(now, kind, n)) return [];
  const event = kind === "nav" ? `NAV${n}_STBY_SET_HZ` : n === 1 ? "COM_STBY_RADIO_SET_HZ" : "COM2_STBY_RADIO_SET_HZ";
  return [[`K:${event}`, "Hz", hertz(mhz)]];
}

export function active(now: Now, kind: "com" | "nav", n: Two, mhz: number): Order[] {
  if (!free(now, kind, n)) return [];
  const event = kind === "nav" ? `NAV${n}_RADIO_SET_HZ` : n === 1 ? "COM_RADIO_SET_HZ" : "COM2_RADIO_SET_HZ";
  return [[`K:${event}`, "Hz", hertz(mhz)]];
}

export const swap = (now: Now, kind: "com" | "nav", n: Two): Order[] =>
  free(now, kind, n) ? [[`K:${kind.toUpperCase()}${n}_RADIO_SWAP`, "number", 1]] : [];

/** The event counts in tenths of a hertz, packed. */
export const adf = (now: Now, n: Two, khz: number): Order[] => free(now, "adf", n)
  ? [[n === 1 ? "K:ADF_COMPLETE_SET" : "K:ADF2_COMPLETE_SET", "Frequency ADF BCD32", packed(khz * 10000)]] : [];

export const code = (value: number): Order[] => [["K:XPNDR_SET", "Frequency BCD16", packed(value)]];
export const spacing = (n: Two): Order[] => [[`K:COM_${n}_SPACING_MODE_SWITCH`, "number", 1]];
export const course = (n: Two, degrees: number): Order[] => [[`K:VOR${n}_SET`, "number", degrees]];
export const squelch = (now: Now, n: Two): Order[] => [own(`COM${n}_SQUELCH`, of(now, "squelch", n) > 0.5 ? 0 : 1)];
/** The traffic on the MFD of this unit's side: PDF page 882. */
export const absolute = (n: Two, on: boolean): Order[] => [own("TCAS_ABSOLUTE_" + n, on ? 1 : 0)];
export const view = (now: Now, n: Two, clicks: number): Order[] =>
  [own("TCAS_VIEW_" + n, round(Math.round(now.view) + clicks, 3))];

/** The transponder's modes. The simulator knows no traffic modes: TA ONLY and TA/RA are "altitude" plus a value of
 * ours. */
export const MODES = ["STANDBY", "ATC ON", "ATC ALT", "TA ONLY", "TA/RA"] as const;
const STATES = [1, 3, 4, 4, 4], TRAFFIC = [0, 0, 0, 1, 2];

export function modeOf(now: Now): number {
  if (now.state < 2.5 || now.state > 5.5) return 0;
  if (now.state < 3.5) return 1;
  return now.tcas > 1.5 ? 4 : now.tcas > 0.5 ? 3 : 2;
}
export const mode = (wanted: number): Order[] =>
  [["TRANSPONDER STATE:1", "enum", STATES[wanted]], own("TCAS_MODE", TRAFFIC[wanted])];

/** Whether the transponder that this unit shows answers. The simulator has one, which stands for whichever lives. */
export const answers = (now: Now, memory: Memory): boolean => works(now, "atc", memory.radio("code"));

/** One turn of the knobs with the cursor in a box of the radio page. */
export function turn(now: Now, memory: Memory, outer: number, inner: number): Order[] {
  const { cursor } = memory;
  switch (cursor) {
    case "com": case "nav": {
      const n = memory.radio(cursor);
      return preset(now, cursor, n, tuned(band(now, cursor, n), of(now, `${cursor}Next`, n), outer, inner));
    }
    case "comName": case "navName": {
      const kind = cursor === "comName" ? "com" : "nav", n = memory.radio(kind);
      // the line is then that of the held DME, which is tuned alone
      if (kind === "nav" && held(now, n)) {
        return works(now, "dme", n) ? holding(n, tuned(NAV, now[`hold${n}`], outer, inner)) : [];
      }
      const known = memory.stored[kind].filter(one => one !== undefined);
      if (!known.length) return [];
      const at = known.findIndex(one => Math.abs(one - of(now, `${kind}Next`, n)) < 0.0005);
      return preset(now, kind, n, known[at < 0 ? 0 : round(at + outer + inner, known.length)]);
    }
    case "adf": {
      const n = memory.radio("adf");
      return adf(now, n, tunedAdf(of(now, "adf", n) || ADF.low, outer, inner));
    }
    case "adfMode":
      memory.adfMode = round(memory.adfMode + outer + inner, 4);
      return [];
    case "code": return answers(now, memory) ? code(codeAfter(now.code, outer, inner)) : [];
    case "mode": {
      const at = answers(now, memory) ? modeOf(now) : 0;                               // the knob is dead in standby
      return at ? mode(Math.min(4, Math.max(1, at + outer + inner))) : [];
    }
    case "altitude": return absolute(memory.side, !(now.absolute > 0.5));
    case "view": return view(now, memory.side, outer + inner);
    default: return [];
  }
}
