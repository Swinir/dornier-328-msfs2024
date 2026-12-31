/** What keeps a message away: a part that stands still because its engine or its bus does is no news. The tables are
 * those of AOM volume 2, PDF pages 86 to 89, word by word as the window writes them. Lines that no message of ours has
 * yet are there too (WAITING). The phases of the flight are another thing: they stand with each message as `held`, and
 * leave what is already there, while a line of these tables takes its message away.
 *
 * Two headings of page 88 cannot be read for sure. That they are the essential bus and DC bus 2 is our reading, by the
 * units that hang on them (quick reference handbook, PDF pages 95 to 105). */
import { on } from "./message.ts";
import { type Plane, RUNS } from "./plane.ts";
import type { Side } from "./sources.ts";

/** Volts under which a bus of direct or of alternating current has failed, PDF pages 239 to 241. */
export const DIRECT = 18, ALTERNATING = 98;

export interface Hold {
  /** What the table's column is called, for the tests. */
  readonly name: string;
  readonly when: (plane: Plane) => boolean;
  readonly words: readonly string[];
}
const gas = (one: Side) => one.nh < RUNS, turns = (one: Side) => one.np < RUNS;
const land = ({ ground }: Plane) => on(ground), air = ({ ground }: Plane) => !on(ground);
const all = ({ sides }: Plane, test: (one: Side) => boolean) => sides.every(test);
/** A column for each side; # stands for the side's letter, or its number where a figure belongs. */
const both = (name: string, when: (plane: Plane, one: Side) => boolean, words: readonly string[]): Hold[] =>
  ([0, 1] as const).map(i => ({ name: `${name} ${i + 1}`, when: plane => when(plane, plane.sides[i]),
    words: words.map(one => one.replace("#", "LR"[i]).replace("%", String(i + 1))) }));

/** An engine is off: on the ground, then in the air. Both by NH, or by NP for what the propeller drives. */
const ENGINES: readonly Hold[] = [
  ...both("ground, NH", (plane, one) => land(plane) && gas(one), ["# DC GEN OVHT", "NON-ESS % FAIL"]),
  { name: "ground, left NP", when: plane => land(plane) && turns(plane.sides[0]),
    words: ["ICE DETECTED", "ICE DETECTOR FAIL"] },
  { name: "ground, both NH", when: plane => land(plane) && all(plane, gas), words: [
    "ANTI SKID INOP", "ANTI SKID FAIL", "L PACK INOP", "R PACK INOP", "NWS INOP", "NWS FAIL", "NWS BYPASS FAIL",
    "PROXI SYSTEM", "PROXI HYD SINGLE", "AIR COND ON", "PUSH RESET FAIL", "PITOT HEAT OFF", "FMS DEGRAD",
    "RUD EXP DEFL FAIL", "GND SPOILER OFF"] },
  { name: "ground, both NP", when: plane => land(plane) && all(plane, turns),
    words: ["HYD MAIN PRSS LOW", "HYD STBY PMP OFF", "HYD MAIN PMP INOP"] },
  { name: "ground, pitot heat off", when: plane => land(plane) && plane.sides.some(one => !on(one.pitot)),
    words: ["L AOA FAIL", "R AOA FAIL", "L SHAKER FAIL", "R SHAKER FAIL", "PUSHER FAIL"] },
  ...both("air, NH", (plane, one) => air(plane) && gas(one),
    ["# DC GEN FAIL", "# FUEL SOV CLSD", "# FUEL PRSS LOW", "# ENG DEICE FAIL", "# ENG ECU FAIL"]),
  { name: "air, both NH", when: plane => air(plane) && all(plane, gas), words: ["FUEL JETPMP FAIL", "BLEED SOV FAIL"] },
  ...both("air, NP", (plane, one) => air(plane) && turns(one), ["# ELEV HEAT FAIL", "# ALT FAIL", "# PROP OIL PRSS"]),
  { name: "air, both NP", when: plane => air(plane) && all(plane, turns), words: ["WSHLD HEAT FAIL"] },
  { name: "air, one NP", when: plane => air(plane) && plane.sides.some(turns), words: ["AUTOFEATHER BUTTON"] },
];

/** A bus is dead: its own message is enough. The second list of each has what the pages leave out although it hangs on
 * that bus alone: estimates, so that a dead bus makes one line. */
const dead = (name: string, volts: (plane: Plane) => number, least: number, words: readonly string[],
  more: readonly string[] = []): Hold => ({ name, when: plane => volts(plane) < least, words: [...words, ...more] });
/** A unit with two supplies is no news only while both its buses are dead: an estimate too. */
const pair = (name: string, one: (plane: Plane) => number, other: (plane: Plane) => number,
  words: readonly string[]): Hold => ({ name, when: plane => Math.max(one(plane), other(plane)) < DIRECT, words });
const bus = (i: 0 | 1) => ({ sides }: Plane) => sides[i].busVolts, extra = (i: 0 | 1) => ({ sides }: Plane) =>
  sides[i].extraVolts, essential = ({ essentialVolts }: Plane) => essentialVolts;
const BUSES: readonly Hold[] = [
  pair("ESS BUS, NON-ESS 1", essential, extra(0), ["AHRS 1 FAIL"]),
  pair("DC BUS 2, NON-ESS 1", bus(1), extra(0), ["AHRS 2 FAIL"]),
  pair("DC BUS 1, ESS BUS", bus(0), essential, ["RMU 1 FAIL"]),
  pair("DC BUS 2, ESS BUS", bus(1), essential, ["RMU 2 FAIL"]),
  pair("ESS BUS, NON-ESS 2", essential, extra(1), ["RAD ALT 1-2 FAIL", "CAT 2 RAD ALT"]),
  dead("NON-ESS 1", extra(0), DIRECT, ["REC FAN FAIL", "EFIS FAN FAIL", "GPWS FAIL"],
    ["AHRS 1 ON AUX", "AHRS 2 NO AUX"]),
  dead("DC BUS 1", bus(0), DIRECT, ["L PACK INOP", "OXY QTY FAIL", "R FUEL QTY FAIL",
    "FMS CDU INOP", "ADF 1 INOP", "ADF INOP", "VHF COM 1 INOP"], ["DAU 1B FAIL", "VHF COM 2 INOP"]),
  dead("ESS BUS", essential, DIRECT, ["PITOT 1 HEAT FAIL", "GND SPOIL NOT STOW",
    "L FUEL SOV FAIL", "R FUEL SOV FAIL", "TAT HEAT FAIL", "GPWS FAIL", "CPCS MISCOMPARE", "HYD MAIN QTY FAIL",
    "HYD AUX QTY FAIL", "PROXI SYSTEM", "PROXI HYD SINGLE", "L AOA FAIL", "ADC 1 FAIL", "BUS CTRL 1 FAIL", "FGC FAIL",
    "RAD ALT INOP", "FWC 1 FAIL", "DISP CTRL 1 INOP", "FMS INOP", "CHECK DU 1", "CHECK DU 2", "CHECK DU 3",
    "DME 1 INOP", "DME INOP", "VOR/LOC 1 INOP", "VHF COM 1 INOP", "PROXI GNDSPLR FAIL", "ATC 1 INOP", "ATC INOP",
    "TCAS FAIL", "PITOT HEAT OFF", "R SHAKER ONSIDE", "R ALTIM ACCURACY", "GND SPOILER OFF"],
    ["RAD ALT 1 INOP", "SG 1 FAIL", "AHRS 1 NO AUX", "DAU 1A FAIL", "DAU 2A FAIL", "TONE GEN 1 INOP",
      "AHRS 1 BASIC"]),
  dead("DC BUS 2", bus(1), DIRECT, ["R PACK INOP", "GND SPOIL NOT STOW",
    "PITOT S HEAT FAIL", "SMOKE LAV", "SMOKE LAV FAIL", "L FUEL QTY FAIL", "PROXI HYD SINGLE", "DOOR SWITCH FAIL",
    "ADC 2 FAIL", "BUS CTRL 2 FAIL", "FWC 2 FAIL", "CHECK DU 4", "CHECK DU 5", "PROXI GNDSPLR FAIL", "PITOT HEAT OFF",
    "L ALTIM ACCURACY"], ["SG 2 FAIL", "AHRS 2 ON AUX", "DAU 2B FAIL", "AHRS 2 BASIC"]),
  dead("NON-ESS 2", extra(1), DIRECT, ["REC FAN FAIL", "AVIONIC FAN FAIL",
    "RAD ALT 2 INOP", "DISP CTRL 2 INOP", "ATC 2 INOP", "ADF 2 INOP", "DME 2 INOP", "VOR/LOC 2 INOP", "R AOA FAIL",
    "PITOT 2 HEAT FAIL", "PITOT HEAT OFF", "L SHAKER ONSIDE"], ["TONE GEN 2 INOP"]),
  dead("INV BUS 1", ({ sides }) => sides[0].inverterVolts, ALTERNATING, ["GPWS FAIL", "TCAS FAIL"]),
  dead("INV BUS 2", ({ sides }) => sides[1].inverterVolts, ALTERNATING, ["FDR FAIL"]),
];
export const HOLDS: readonly Hold[] = [...ENGINES, ...BUSES];

/** Lines of the tables for which there is no message yet. */
export const WAITING: readonly string[] = ["NWS BYPASS FAIL", "PUSH RESET FAIL", "FMS DEGRAD", "RUD EXP DEFL FAIL",
  "GND SPOILER OFF", "L SHAKER FAIL", "R SHAKER FAIL", "PUSHER FAIL", "ADF INOP", "GND SPOIL NOT STOW", "FGC FAIL",
  "RAD ALT INOP", "DME INOP", "PROXI GNDSPLR FAIL", "ATC INOP", "R SHAKER ONSIDE", "L SHAKER ONSIDE",
  "R ALTIM ACCURACY", "L ALTIM ACCURACY", "SMOKE LAV", "SMOKE LAV FAIL"];

/** Whether the line with these words is kept away now, for each line once: the tables are searched only here. */
export function holding(words: string): (plane: Plane) => boolean {
  const found = HOLDS.filter(one => one.words.includes(words)).map(one => one.when);
  return plane => found.some(when => when(plane));
}
