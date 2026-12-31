/** Alternating current: the alternators and their buses, the transformer rectifier unit that turns it into direct
 * current for the essential bus, and the inverters, which go the other way. */
import { plugs } from "../../kit/breakers.ts";
import { amps, type Contact, hertz, mains, on, type Part, type Reading, type Wire } from "../../kit/scheme.ts";
import { type Side, SIDES } from "../../kit/sides.ts";
import { breaker } from "./direct.ts";

const SWITCH = ["LH", "NORM", "RH"];

function alternator(side: Side): Part {
  const name = SIDES[side];
  return {
    id: "alt" + (side + 1), name: "ALT " + name, kind: "source", at: [side * 2, 4],
    about: `Turned by the ${side ? "right" : "left"} propeller's gearbox, so its frequency follows the propeller.`,
    read: (now): Reading => on(now(`ALT_${name}_ONLINE`))
      ? { power: on(now(`ALT_${name}_CLOSED`)) ? "live" : "ready", values: [hertz(now(`ALT_${name}_HERTZ`))] }
      : { power: "dead", values: ["Off"] },
    rows: [["Frequency", now => hertz(now(`ALT_${name}_HERTZ`))],
      ["Feeds its bus", now => on(now(`ALT_${name}_CLOSED`)) ? "Yes" : "No"],
      ["Its button shows", now => on(now(`ELEC_ALT_${name}_OFF`)) ? "OFF" : on(now(`ELEC_ALT_${name}_FAIL`)) ? "FAIL"
        : "No light"]],
  };
}
const mainsBus = (number: 1 | 2): Part => ({
  id: "ac" + number, name: "AC bus " + number, kind: "bus", at: [number * 2 - 2, 5],
  about: "115 V, with a frequency that follows the propellers: about 400 Hz in the cruise.",
  read: (now): Reading => ({ power: on(now(`AC_BUS_${number}_VOLTS`)) ? "live" : "dead",
    values: [mains(now(`AC_BUS_${number}_VOLTS`))] }),
  rows: [["Voltage", now => mains(now(`AC_BUS_${number}_VOLTS`))]],
});
const inverter = (number: 1 | 2): Part => ({
  id: "inv" + number, name: "INV " + number, kind: "unit", at: [number + 2, 4],
  about: `Makes alternating current of 400 Hz from the ${number === 1 ? "essential bus" : "non-essential bus 2"}.`,
  read: (now): Reading => on(now(`INV_${number}_ONLINE`))
    ? { power: "live", values: ["On", amps(now(`INV_${number}_AMPS`))] }
    : { power: "dead", values: ["Off"], fault: on(now(`ELEC_INV_${number}_FAIL`)) ? "No output" : undefined },
  rows: [["Takes", now => amps(now(`INV_${number}_AMPS`))],
    ["Its button shows", now => on(now(`ELEC_INV_${number}_OFF`)) ? "OFF" : on(now(`ELEC_INV_${number}_FAIL`)) ? "FAIL"
      : "No light"]],
});
const inverterBus = (number: 1 | 2): Part => ({
  id: "invBus" + number, name: "Inv bus " + number, kind: "bus", at: [number + 2, 5],
  span: number === 1 ? [2.57, 3.34] : [3.66, 4.43],
  about: "Two buses in one frame, 115 V and 26 V, for instruments and avionics.", breakers: "INV_BUS_" + number,
  pulled: now => now(`INV_BUS_${number}_BREAKERS_OUT`),
  read: (now): Reading => ({ power: on(now(`INV_BUS_${number}_VOLTS`)) ? "live" : "dead",
    values: [mains(now(`INV_BUS_${number}_VOLTS`)), mains(now(`INV_BUS_${number}_LOW_VOLTS`))] }),
  rows: [["High voltage", now => mains(now(`INV_BUS_${number}_VOLTS`))],
    ["Low voltage", now => mains(now(`INV_BUS_${number}_LOW_VOLTS`))]],
});

export const parts: readonly Part[] = [
  { id: "tru", name: "TRU", kind: "unit", at: [2, 3],
    about: "The transformer rectifier unit. With both generators lost it feeds the essential bus from an alternator.",
    read: (now): Reading => on(now("TRU_ONLINE")) ? { power: "live", values: ["On", amps(now("TRU_AMPS"))] }
      : { power: "dead", values: ["Off"], fault: Math.round(now("DC_ESS_FEED")) === 3 ? "No output" : undefined },
    rows: [["Switch", now => SWITCH[Math.round(now("ELEC_TRU"))] ?? "NORM"],
      ["Current", now => amps(now("TRU_AMPS"))]] },
  alternator(0),
  { id: "extAc", name: "EXT AC", kind: "source", at: [1, 4],
    about: "The ground unit for alternating current. It feeds both buses, and only while the other ground unit is on.",
    read: (now): Reading => on(now("ELEC_EXT_AC_ON")) ? { power: "live", values: ["On"] }
      : on(now("ELEC_EXT_AC_AVAIL")) ? { power: "ready", values: ["Ready"] } : { power: "dead", values: ["Unplugged"] },
    rows: [["Feeds the buses", now => on(now("ELEC_EXT_AC_ON")) ? "Yes" : "No"], ...plugs("Z1")] },
  alternator(1), inverter(1), inverter(2), mainsBus(1),
  { id: "acTie", name: "AC tie", kind: "unit", at: [1, 5],
    about: "Joins both buses when only one has power, with the TIE button in. Two alternators never work on one bus.",
    read: (now): Reading => on(now("ELEC_AC_TIE_LEVEL")) ? { power: "live", values: ["Closed"] }
      : { power: "dead", values: ["Open"] },
    rows: [["Position", now => on(now("ELEC_AC_TIE_LEVEL")) ? "Closed" : "Open"]] },
  mainsBus(2), inverterBus(1), inverterBus(2),
];

const relay = (id: string, name: string, about: string, variable: string, wanted = 1, leg = 0): Contact => ({
  id, name, about, leg, kind: "relay", passes: now => Math.round(now(variable)) === wanted,
  rows: [["Position", now => Math.round(now(variable)) === wanted ? "Closed" : "Open"]],
});
const PICK = "The TRU switch picks the alternator that feeds the unit.";

export const wires: readonly Wire[] = [
  { from: "tru", to: "essential", way: [[2, 3], [2, 2]], contact: relay("truRelay", "Essential bus from the TRU",
    "Closes with the TRU switch out of NORM while the alternator works, and then the main buses let go.",
      "DC_ESS_FEED", 3) },
  { from: "alt1", to: "tru", way: [[0.28, 4], [0.28, 3.5], [1.72, 3.5], [1.72, 3]],
    contact: relay("truLeft", "TRU switch, LH", PICK, "ELEC_TRU", 0, 1) },
  { from: "alt2", to: "tru", way: [[2, 4], [2, 3]], contact: relay("truRight", "TRU switch, RH", PICK, "ELEC_TRU", 2) },
  { from: "alt1", to: "ac1", way: [[0, 4], [0, 5]],
    contact: relay("altRelay1", "Line relay, ALT LH", "Joins the alternator to its bus.", "ALT_LH_CLOSED") },
  { from: "alt2", to: "ac2", way: [[2, 4], [2, 5]],
    contact: relay("altRelay2", "Line relay, ALT RH", "Joins the alternator to its bus.", "ALT_RH_CLOSED") },
  { from: "extAc", to: "acTie", way: [[1, 4], [1, 5]],
    contact: relay("extAcRelay", "Ground power relay, AC", "Closes with the EXT AC button in.", "ELEC_EXT_AC_ON") },
  { from: "ac1", to: "acTie", way: [[0, 5], [1, 5]] }, { from: "ac2", to: "acTie", way: [[2, 5], [1, 5]] },
  { from: "essential", to: "inv1", way: [[2.28, 2], [2.28, 2.5], [2.5, 2.5], [2.5, 4], [3, 4]],
    contact: breaker("a22", "A22", "Breaker of inverter 1", 2) },
  { from: "extra2", to: "inv2", way: [[4, 2], [4, 4]], contact: breaker("m9", "M9", "Breaker of inverter 2") },
  { from: "inv1", to: "invBus1", way: [[3, 4], [3, 5]] }, { from: "inv2", to: "invBus2", way: [[4, 4], [4, 5]] },
  { from: "invBus1", to: "invBus2", way: [[3, 5], [4, 5]], contact: relay("invTie", "Inverter bus tie",
    "Closes when only one inverter works, which then feeds both sides.", "INV_TIE_CLOSED") },
];
