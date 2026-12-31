/** Direct current: generators, batteries, ground power, and the buses down to the small ones. How they hang together
 * and why is in systems/core/src/electrics.rs; the values come from systems/sim/src/writes.rs and tablet.rs. */
import { amperes, isOut, plugs } from "../../kit/breakers.ts";
import { amps, type Contact, degrees, type Now, on, type Part, percent, type Reading, volts, type Wire, yes }
  from "../../kit/scheme.ts";
import { type Side, SIDES } from "../../kit/sides.ts";

/** Six sources stand side by side in five columns: those of the sides are wider than the two in the middle. */
const ACROSS = [[-0.43, 0.37], [0.43, 1.29], [1.35, 1.97], [2.03, 2.65], [2.71, 3.57], [3.63, 4.43]] as const;

/** A battery's current, which runs both ways. */
const flow = (one: number): string => amps(Math.abs(one)) + (one > 0.5 ? " out" : one < -0.5 ? " in" : "");
const short = (one: number): string => one < -0.5 ? flow(one) : amps(one);

function generator(side: Side): Part {
  const name = SIDES[side], main = side + 1;
  return {
    id: "gen" + main, name: "GEN " + name, kind: "source", at: [side * 4, 0], span: ACROSS[side * 5],
    about: `Turns the ${side ? "right" : "left"} engine for its start, then feeds main bus ${main}. It joins the bus by`
      + " itself once the engine is fast enough.",
    read: (now): Reading => on(now(`GEN_${name}_STARTING`))
      ? { power: "live", values: ["Start", amps(Math.abs(now(`GEN_${name}_AMPS`)))] }
      : on(now(`GEN_${name}_ONLINE`))
        ? { power: "live", values: [volts(now(`DC_MAIN_${main}_VOLTS`)), amps(now(`GEN_${name}_AMPS`))],
          fault: on(now(`GEN_${name}_OVHT`)) ? "Too hot" : undefined }
      : { power: "dead", values: ["Off"], fault: on(now(`GEN_${name}_TRIPPED`)) ? "Tripped" : undefined },
    rows: [["Current", now => amps(now(`GEN_${name}_AMPS`))], ["On its bus", now => yes(now(`GEN_${name}_ONLINE`))],
      ["Turns its engine", now => yes(now(`GEN_${name}_STARTING`))],
      ["Winding", now => degrees(now(`GEN_${name}_HEAT`))],
      ["Tripped", now => on(now(`GEN_${name}_TRIPPED`)) ? "Yes, push its button out and in" : "No"]],
  };
}

function battery(number: 1 | 2): Part {
  const heat = `WARN_${number === 1 ? "L" : "R"}_OIL_PRS_LOWER_BAT${number}_OVHT`, bat = "BAT_" + number;
  return {
    id: "bat" + number, name: "BAT " + number, kind: "source", at: [number * 2 - 1, 0],
    span: ACROSS[number === 1 ? 1 : 4],
    about: `Feeds main bus ${number} while no generator does, and is charged by it afterwards.`,
    read: (now): Reading => ({
      power: on(now(bat + "_CLOSED")) ? "live" : on(now(`DC_HOT_${number}_LIVE`)) ? "ready" : "dead",
      values: [volts(now(`DC_HOT_${number}_VOLTS`)), ...on(now(bat + "_CLOSED")) ? [short(now(bat + "_AMPS"))] : []],
      fault: on(now(heat)) ? "Too hot" : on(now(`ELEC_${bat}_FAIL`)) ? "Cut off" : undefined,
    }),
    rows: [["Voltage", now => volts(now(`DC_HOT_${number}_VOLTS`))],
      ["Current", now => flow(now(bat + "_AMPS"))],
      ["Charge left", now => percent(now(bat + "_CHARGE"))], ["Temperature", now => degrees(now(bat + "_HEAT"))]],
  };
}

const ground: Part = {
  id: "extDc", name: "EXT DC", kind: "source", at: [1.66, 0], span: ACROSS[2],
  about: "The ground unit. While it feeds the aircraft, it joins both main buses and takes the batteries off.",
  read: (now): Reading => on(now("ELEC_EXT_DC_ON"))
    ? { power: "live", values: [amps(now("EXT_DC_AMPS"))] }
    : on(now("ELEC_EXT_DC_AVAIL")) ? { power: "ready", values: ["Ready"] } : { power: "dead", values: ["No plug"] },
  rows: [["Plugged in", now => yes(now("ELEC_EXT_DC_ON") + now("ELEC_EXT_DC_AVAIL"))],
    ["Current", now => amps(now("EXT_DC_AMPS"))]],
};
const STATES = ["Off", "Starts", "Runs", "Runs down"];
const auxiliary: Part = {
  id: "apu", name: "APU", kind: "source", at: [2.34, 0], span: ACROSS[3],
  about: "The generator of the auxiliary power unit in the tail. It turns the unit for its start. Then, with GEN APU in,"
    + " it feeds the main bus whose engine generator is missing.",
  read: (now): Reading => on(now("GEN_APU_STARTING")) || on(now("GEN_APU_ONLINE"))
    ? { power: "live", values: [on(now("GEN_APU_STARTING")) ? "Start" : amps(now("GEN_APU_AMPS"))] }
    : { power: on(now("APU_START_READY")) ? "ready" : "dead", values: [on(now("APU_START_READY")) ? "Ready" : "Off"],
      fault: on(now("GEN_APU_OVHT")) ? "Too hot" : on(now("GEN_APU_TRIPPED")) ? "Tripped" : undefined },
  rows: [["The unit", now => STATES[now("APU_STATE")] ?? STATES[0]], ["Its speed", now => percent(now("APU_SPEED"))],
    ["Current", now => amps(now("GEN_APU_AMPS"))], ["Feeds", now => FEEDS[now("GEN_APU_BUS")] ?? FEEDS[0]],
    ["Tripped", now => on(now("GEN_APU_TRIPPED")) ? "Yes, push its button out and in" : "No"],
    ...plugs("Y1", "Y2", "Y3")],
};

interface Bus { id: string; key: string; name: string; at: readonly [number, number]; about: string;
  span?: readonly [number, number]; fault?: (now: Now) => string | undefined; more?: Part["rows"] }

function bus({ id, key, name, at, about, span, fault, more = [] }: Bus): Part {
  const top = key.startsWith("MAIN");
  return {
    id, name, kind: "bus", at, span, about, breakers: key,
    pulled: now => now(`DC_${key}_BREAKERS_OUT`),
    read: (now): Reading => ({
      power: on(now(`DC_${key}_LIVE`)) ? "live" : "dead", fault: fault?.(now),
      values: top ? [volts(now(`DC_${key}_VOLTS`))] : [volts(now(`DC_${key}_VOLTS`)), amps(now(`DC_${key}_LOAD_AMPS`))],
    }),
    rows: [["Voltage", now => volts(now(`DC_${key}_VOLTS`))],
      ...top ? [] : [["Its consumers take", (now: Now) => amps(now(`DC_${key}_LOAD_AMPS`))] as const], ...more],
  };
}
const blown = (key: string) => (now: Now) => on(now(`DC_${key}_FUSE_BLOWN`)) ? "Fuse blown" : undefined;
const main = (number: 1 | 2): Part => bus({
  id: "main" + number, key: "MAIN_" + number, name: "Main bus " + number, at: [number === 1 ? 0.7 : 3.3, 1],
  span: number === 1 ? [-0.43, 1.8] : [2.2, 4.43],
    about: "Joins the generator and the battery of its side with the buses"
    + " below. The control unit cuts it off when it has a short circuit.",
  fault: now => on(now(`DC_MAIN_${number}_CUT_OFF`)) ? "Cut off" : undefined,
});
const pack = (key: string): Part["rows"] => [["Its own pack gives", now => amps(Math.max(0, now(`PACK_${key}_AMPS`)))],
  ["Charge of the pack", now => percent(now(`PACK_${key}_CHARGE`))]];
const FEEDS = ["Nothing", "Main bus 1", "Main bus 2", "TRU"], WAYS = ["Nothing", "Bus 1", "Essential bus"];

export const parts: readonly Part[] = [
  generator(0), battery(1), ground, auxiliary, battery(2), generator(1), main(1), main(2),
  bus({ id: "extra1", key: "NON_ESS_1", name: "Non-ess 1", at: [0, 2], fault: blown("NON_ESS_1"),
    about: "For what can be missed: cabin lights, fans and the like. It needs a generator or the ground unit." }),
  bus({ id: "bus1", key: "BUS_1", name: "Bus 1", at: [1, 2], fault: blown("BUS_1"),
    about: "The left side's own consumers." }),
  bus({ id: "essential", key: "ESS", name: "Essential", at: [2, 2], fault: blown("ESS"),
    about: "What the flight needs. It hangs on the better of the two main buses, or on the TRU.",
    more: [["Fed by", now => FEEDS[now("DC_ESS_FEED")] ?? FEEDS[0]]] }),
  bus({ id: "bus2", key: "BUS_2", name: "Bus 2", at: [3, 2], fault: blown("BUS_2"),
    about: "The right side's own consumers." }),
  bus({ id: "extra2", key: "NON_ESS_2", name: "Non-ess 2", at: [4, 2], fault: blown("NON_ESS_2"),
    about: "For what can be missed, and for inverter 2. It needs a generator or the ground unit." }),
  bus({ id: "emergency", key: "EMERG", name: "Emergency", at: [0, 3], more: pack("EMERG"),
    about: "The standby instruments. When bus 1 is dead, a small battery pack of its own takes over." }),
  bus({ id: "hydraulic", key: "HYD_SUB", name: "Hyd sub", at: [1, 3], about: "Controls of the hydraulics.",
    more: [["Fed by", now => WAYS[now("DC_HYD_SUB_FEED")] ?? WAYS[0]]] }),
  bus({ id: "backup", key: "BACKUP", name: "Backup", at: [3, 3], more: pack("BACKUP"),
    about: "Keeps the control unit of the buses awake, with a small battery pack of its own." }),
];

const relay = (id: string, name: string, about: string, variable: string, more: Contact["rows"] = []): Contact => ({
  id, name, about, kind: "relay", passes: now => on(now(variable)),
  rows: [["Position", now => on(now(variable)) ? "Closed" : "Open"], ...more],
});
const fuse = (id: string, key: string, name: string): Contact => ({
  id, name, kind: "fuse", about: "150 A. Only a mechanic replaces it.", passes: now => !on(now(`DC_${key}_FUSE_BLOWN`)),
  rows: [["State", now => on(now(`DC_${key}_FUSE_BLOWN`)) ? "Blown" : "Good"],
    ["Current", now => amps(now(`DC_${key}_FEED_AMPS`))]],
});
export function breaker(id: string, place: string, name: string, leg = 0): Contact {
  const out = isOut(place);
  return { id, name, leg, kind: "breaker", about: `Circuit breaker ${place}, ${amperes(place)} A.`,
    passes: now => !out(now), rows: [["Position", now => out(now) ? "Pulled" : "In"]] };
}
/** A relay that stands on one of several ways. */
const choice = (id: string, name: string, about: string, variable: string, way: number, leg = 0): Contact => ({
  id, name, about, leg, kind: "relay", passes: now => Math.round(now(variable)) === way,
  rows: [["Position", now => Math.round(now(variable)) === way ? "Closed" : "Open"]],
});
const LINE = "Joins the generator to its bus once it gives the right voltage.";
const AUXILIARY = "Closes with GEN APU in and the unit up to speed, on a main bus that no engine generator feeds.";
const BETTER = "The control unit hangs the essential bus on the better main bus.";

export const wires: readonly Wire[] = [
  { from: "gen1", to: "main1", way: [[0, 0], [0, 1]],
    contact: relay("genRelay1", "Line relay, GEN LH", LINE, "GEN_LH_ONLINE") },
  { from: "bat1", to: "main1", way: [[1, 0], [1, 1]],
    contact: relay("batRelay1", "Battery relay 1", "Closes with the BAT 1 button in.", "BAT_1_CLOSED") },
  { from: "extDc", to: "main1", way: [[1.45, 0], [1.45, 1]],
    contact: relay("extRelay", "Ground power relay", "Closes with the EXT DC button in.", "ELEC_EXT_DC_ON") },
  { from: "apu", to: "main1", way: [[2.15, 0], [2.15, 0.5], [1.75, 0.5], [1.75, 1]],
    contact: choice("apuRelay1", "APU generator to main bus 1", AUXILIARY, "GEN_APU_BUS", 1, 1) },
  { from: "apu", to: "main2", way: [[2.5, 0], [2.5, 1]],
    contact: choice("apuRelay2", "APU generator to main bus 2", AUXILIARY, "GEN_APU_BUS", 2) },
  { from: "bat2", to: "main2", way: [[3, 0], [3, 1]],
    contact: relay("batRelay2", "Battery relay 2", "Closes with the BAT 2 button in.", "BAT_2_CLOSED") },
  { from: "gen2", to: "main2", way: [[4, 0], [4, 1]],
    contact: relay("genRelay2", "Line relay, GEN RH", LINE, "GEN_RH_ONLINE") },
  { from: "main1", to: "main2", way: [[1.7, 1], [2.3, 1]],
    contact: relay("tie", "DC tie", "Joins both main buses: on the batteries alone, on ground power, or with the TIE"
      + " button in.", "DC_TIE_CLOSED",
    [["Current", now => amps(Math.abs(now("DC_TIE_AMPS")))]]) },
  { from: "main1", to: "extra1", way: [[0, 1], [0, 2]], contact: relay("extraRelay1", "Relay of non-ess bus 1",
    "Opens when its side has no generator.", "DC_NON_ESS_1_CLOSED") },
  { from: "main1", to: "bus1", way: [[1, 1], [1, 2]], contact: fuse("fuse1", "BUS_1", "Fuse of bus 1") },
  { from: "main1", to: "essential", way: [[1.72, 1], [1.72, 2]],
    contact: choice("essential1", "Essential bus from main bus 1", BETTER, "DC_ESS_FEED", 1) },
  { from: "main2", to: "essential", way: [[2.28, 1], [2.28, 2]],
    contact: choice("essential2", "Essential bus from main bus 2", BETTER, "DC_ESS_FEED", 2) },
  { from: "main2", to: "bus2", way: [[3, 1], [3, 2]], contact: fuse("fuse2", "BUS_2", "Fuse of bus 2") },
  { from: "main2", to: "extra2", way: [[4, 1], [4, 2]], contact: relay("extraRelay2", "Relay of non-ess bus 2",
    "Opens when its side has no generator.", "DC_NON_ESS_2_CLOSED") },
  { from: "bus1", to: "emergency", way: [[0.75, 2], [0.75, 2.5], [0, 2.5], [0, 3]],
    contact: breaker("a5", "A5", "Breaker of the emergency bus", 1) },
  { from: "bus1", to: "hydraulic", way: [[1, 2], [1, 3]], contact: choice("hydraulic1", "Hydraulic sub-bus from bus 1",
    "Takes over when the essential bus is dead.", "DC_HYD_SUB_FEED", 1) },
  { from: "essential", to: "hydraulic", way: [[1.72, 2], [1.72, 2.5], [1.28, 2.5], [1.28, 3]],
    contact: choice("hydraulic2", "Hydraulic sub-bus from the essential bus", "Its usual way.",
      "DC_HYD_SUB_FEED", 2, 1) },
  { from: "essential", to: "backup", way: [[2.28, 2], [2.28, 2.5], [3, 2.5], [3, 3]],
    contact: breaker("a18", "A18", "Breaker of the backup bus", 1) },
];
