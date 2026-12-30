/** The air: from the engines' compressors through the packs into cockpit and cabin, and out by the outflow valves. How
 * it works is in systems/core/src/air.rs, the values come from systems/sim/src/air/results.rs. */
import { plugs, powered } from "../kit/breakers.ts";
import { type Contact, degrees, feet, fine, type Now, on, type Part, percent, type Reading, type Row, type Scheme,
  type Wire, yes } from "../kit/scheme.ts";
import { both, mirror, mirrored, type Side, SIDES, spanned, WORDS } from "../kit/sides.ts";

/** psi in a duct that count, and kilograms a second in a pack. */
const PUSH = 1, FLOWS = 0.005;
/** A valve's variable: 0 shut, 1 open, 2 failed. */
const FAILED = 2, is = (value: number): number => Math.round(value);
const minute = (value: number): string => (value * 60).toFixed(1) + " kg/min";
const button = (name: string) => (now: Now): string => on(now(name)) ? "OFF" : "In";

const valve = (id: string, name: string, about: string, variable: string, rows: readonly Row[] = []): Contact =>
  ({ id, name, about, kind: "valve", passes: now => is(now(variable)) === 1,
    fault: now => is(now(variable)) === FAILED,
    rows: [["Position", now => ["Shut", "Open", "Failed"][is(now(variable))] ?? "Shut"], ...rows] });

function supply(side: Side): readonly Part[] {
  const name = SIDES[side], at = mirror(side), bleed = "BLEED_" + name, pack = "PACK_" + name;
  return [
    { id: "engine" + side, name: "Engine " + name, kind: "source", at: [at(0), 0],
      about: `The ${WORDS[side]} engine gives air from its low pressure port. When it turns slowly, a valve opens the`
        + " high pressure port.",
      read: (now): Reading => ({ power: is(now(bleed + "_MAIN")) === 1 ? "live" : "dead",
        values: [is(now(bleed + "_MAIN")) !== 1 ? "Shut" : is(now(bleed + "_HP")) === 1 ? "High port" : "Low port"],
        fault: on(now(bleed + "_OVHT")) ? "Too hot" : on(now(bleed + "_OVPRSS")) ? "Too much"
          : is(now(bleed + "_HP")) === FAILED ? "HP valve" : undefined }),
      rows: [["Gives", now => minute(now(bleed + "_FLOW"))],
        ["High pressure valve", now => ["Shut", "Open", "Failed"][is(now(bleed + "_HP"))] ?? "Shut"]] },
    { id: "duct" + side, name: "Duct " + name, kind: "bus", at: [at(0.5), 1], span: spanned(side, -0.43, 1.43),
      about: "The hot air on its way. A loop beside it feels a leak.",
      read: (now): Reading => ({ power: now(bleed + "_PSI") > PUSH ? "live" : "dead",
        values: [fine(now(bleed + "_PSI")), degrees(now(bleed + "_HEAT"))],
        fault: on(now(bleed + "_LEAK")) ? "Leak" : undefined }),
      rows: [["Pressure", now => fine(now(bleed + "_PSI"))], ["Temperature", now => degrees(now(bleed + "_HEAT"))],
        ...plugs(side ? "E17" : "E15")] },
    { id: "pack" + side, name: "Pack " + name, kind: "unit", at: [at(1), 2],
      about: "Cools the air: a heat exchanger, then a compressor and a turbine. On the ground a fan cools the"
        + " exchanger.",
      read: (now): Reading => ({ power: now(pack + "_FLOW") > FLOWS ? "live" : "dead",
        values: [now(pack + "_FLOW") > FLOWS ? minute(now(pack + "_FLOW")) : "Off"],
        fault: on(now(pack + "_OVHT")) ? "Too hot" : on(now(pack + "_FAN_FAIL")) ? "Fan stands" : undefined }),
      rows: [["Flow", now => minute(now(pack + "_FLOW"))], ["Compressor", now => degrees(now(pack + "_HEAT"))],
        ["Its button", button("AIR_" + pack)], ...plugs(...side ? ["R2"] : ["E2", "L2"])] },
  ];
}

function room(side: Side): readonly Part[] {
  const [name, key, fan, valve, place, off] = side
    ? ["Cockpit", "COCKPIT", "FRONT", "OUTFLOW_FRONT", "R1", "fwd"] as const
    : ["Cabin", "CABIN", "REAR", "OUTFLOW_REAR", "L3", "aft"] as const, at = mirror(side);
  return [
    { id: "room" + side, name, kind: "unit", at: [at(1), 3], about: side
      ? "Gets its air from the right pack; what is too much for it goes to the cabin."
      : "Gets its air from both packs.",
      read: (now): Reading => ({ power: now("PACK_LH_FLOW") + now("PACK_RH_FLOW") > FLOWS ? "live" : "dead",
        values: [degrees(now(key + "_TEMP"))] }),
      rows: [["Inside", now => degrees(now(key + "_TEMP"))], ["Air from the pack", now =>
        degrees(now(key + "_SUPPLY_TEMP"))]] },
    { id: "fan" + side, name: (side ? "Front" : "Rear") + " fan", kind: "unit", at: [at(0), 3],
      about: "Moves the air round inside, so that the packs need less.",
      read: (now): Reading => ({ power: on(now(`FAN_${fan}_RUNS`)) ? "live" : "dead",
        values: [on(now(`FAN_${fan}_RUNS`)) ? "Runs" : powered(place)(now) ? "Off" : "No power"],
        fault: !on(now(`FAN_${fan}_RUNS`)) && on(now("REC_FAN_FAIL")) && powered(place)(now) ? "Stands" : undefined }),
      rows: [["Runs", now => yes(now(`FAN_${fan}_RUNS`))], ["RECIRC button", button("AIR_RECIRC")], ...plugs(place)] },
    { id: "outflow" + side, name: "Outflow " + off, kind: "unit", at: [at(1), 4], about: side
      ? "The crew moves it with the knob when the automatic control is off." : "The automatic control holds the cabin's"
        + " pressure with it.",
      read: (now): Reading => ({ power: now(valve) > 0.5 ? "live" : "dead", values: [percent(now(valve))] }),
      rows: [["Open", now => percent(now(valve))]] },
  ];
}

/** The controller of the cabin pressure has a second feed from bus 2, with no breaker to pull. */
const controlled = (now: Now): boolean => powered("D5")(now) || on(now("DC_BUS_2_LIVE"));
const middle: readonly Part[] = [
  { id: "apu", name: "APU", kind: "source", at: [2, 0], about: "The auxiliary power unit in the tail. On the ground it"
    + " can give the air while the engines stand.",
    read: (now): Reading => on(now("BLEED_APU")) ? { power: "live", values: ["Gives air"] }
      : { power: "dead", values: ["No air"] },
    rows: [["Its air is in the ducts", now => yes(now("BLEED_APU"))]] },
  { id: "pressure", name: "Cabin pressure", kind: "bus", at: [2, 5], span: [0.57, 3.43],
    about: "The height that the air inside is like, and how much more it presses than the air outside.",
    read: (now): Reading => ({ power: now("CABIN_PSI") > 0.05 ? "live" : "ready",
      values: [feet(now("CABIN_HEIGHT")), fine(now("CABIN_PSI"))],
      fault: on(now("WARN_CAB_ALT_CAB_ALT")) ? "Cabin too high, " + feet(now("CABIN_HEIGHT"))
        : on(now("CPCS_AUTO_FAIL")) && controlled(now) ? "Automatic control failed" : undefined }),
    rows: [["Cabin height", now => feet(now("CABIN_HEIGHT"))],
      ["On the screens", now => feet(now("CABIN_ALT"))], ["Climbs", now => feet(now("CABIN_RATE")) + "/min"],
      ["Over the outside", now => fine(now("CABIN_PSI"))],
      ["Control", now => on(now("PRESS_AUTO_MAN")) ? "MAN" : on(now("CPCS_AUTO_FAIL")) ? "AUTO, failed" : "AUTO"],
      ["Both sensors agree", now => on(now("CPCS_MISCOMPARE")) ? "No" : "Yes"], ...plugs("D5", "D26")] },
];

const wires = (side: Side): readonly Wire[] => {
  const name = SIDES[side], places = (...way: Wire["way"]) => mirrored(side, ...way);
  return [
    { from: "engine" + side, to: "duct" + side, way: places([0, 0], [0, 1]), contact: valve("main" + side,
      "Main bleed valve " + name, "Lets the engine's air into the duct and holds its pressure down. Heat or too much"
        + " pressure shuts it.", `BLEED_${name}_MAIN`, side ? [] : plugs("E1")) },
    { from: "duct" + side, to: "pack" + side, way: places([1, 1], [1, 2]), contact: valve("packValve" + side,
      "Pack valve " + name, "Sets how much air the pack takes.", `PACK_${name}_OPEN`, plugs("E3")) },
    { from: "pack" + side, to: "room" + side, way: places([1, 2], [1, 3]) },
    { from: "fan" + side, to: "room" + side, way: places([0, 3], [1, 3]) },
    { from: "room" + side, to: "outflow" + side, way: places([1, 3], [1, 4]) },
    { from: "outflow" + side, to: "pressure", way: places([1, 4], [1, 5]) },
  ];
};

export const air: Scheme = {
  columns: 5, rows: 6, flows: true, words: ["Flows", "Ready", "Off"],
  parts: [...both(side => [...supply(side), ...room(side)]), ...middle],
  wires: [...both(wires),
    { from: "pack1", to: "room0", way: [[2.72, 2], [2.72, 2.5], [1.28, 2.5], [1.28, 3]] },
    { from: "duct0", to: "duct1", way: [[0.5, 1], [3.5, 1]], contact: valve("cross", "Crossbleed valve",
      "Joins both ducts, so that one engine can feed both packs.", "BLEED_CROSS", plugs("E16")) },
    { from: "apu", to: "duct0", way: [[1.72, 0], [1.72, 0.5], [1.28, 0.5], [1.28, 1]] }],
};
