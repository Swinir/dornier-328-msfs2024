/** The engines, each with its start, its control, its propeller and its oil. The simulator turns them; our systems
 * control them (systems/core/src/engines.rs), and the values come from systems/sim/src/engines/results.rs. */
import { plugs, powered } from "../kit/breakers.ts";
import { angle, degrees, hourly, type Now, on, type Part, percent, psi, type Reading, type Scheme, type Wire, yes }
  from "../kit/scheme.ts";
import { both, mirror, mirrored, type Side, SIDES, spanned, WORDS } from "../kit/sides.ts";

/** Percent of speed under which a shaft counts as standing, and of torque that counts. */
const TURNS = 1;
/** Percent NH under which the electronic control sleeps and its button says FAIL: control.rs. */
const AWAKE = 25;
const SELECTOR = [["START", "OFF", "VENT"], ["VENT", "OFF", "START"]] as const;
const button = (name: string, pushed: string, out: string) => (now: Now): string => on(now(name)) ? pushed : out;

function engine(side: Side): readonly Part[] {
  const name = SIDES[side], at = mirror(side), of = (key: string) => (now: Now): number => now(`ENG_${key}_${name}`);
  const feeds = side ? ["R4", "D21"] : ["I1", "D15"];
  const [nh, np, torque, itt, blade] = [of("NH"), of("NP"), of("TORQUE"), of("ITT"), of("BLADE")];
  const [oil, heat, level, governor] = [of("OIL_PRESS"), of("OIL_HEAT"), of("OIL_LEVEL"), of("PROP_PRESS")];
  const burns = (now: Now): boolean => on(of("BURNS")(now)), ecu = `ENG_ECU_${name}_WORKS`;
  const burn = (now: Now): number => now(`FUEL_BURN_${name}_KGH`);
  return [
    { id: "starter" + side, name: "Starter " + name, kind: "source", at: [at(0), 0],
      about: "The generator, used as a motor, turns the engine until it runs by itself.",
      read: (now): Reading => on(now(`ENGINE_START_${name}_START`)) ? { power: "live", values: ["Turns"] }
        : { power: "dead", values: ["Off"] },
      rows: [["Selector", now => SELECTOR[side][Math.round(now("START_SELECTOR_" + name))] ?? "OFF"],
        ...plugs(side ? "D19" : "D17")] },
    { id: "spark" + side, name: "Ignition " + name, kind: "source", at: [at(1), 0],
      about: "Two igniters light the fuel.",
      read: (now): Reading => on(of("IGNITING")(now)) ? { power: "live", values: ["Sparks"] }
        : { power: "dead", values: ["Off"] },
      rows: [["Sparks", now => yes(of("IGNITING")(now))], ...plugs(side ? "D20" : "D16")] },
    { id: "core" + side, name: "Gas generator " + name, kind: "bus", at: [at(0.5), 1], span: spanned(side, -0.43, 1.43),
      about: `The ${WORDS[side]} engine's compressors, its flame and the turbines that drive them. NH is the speed of`
        + " the inner shaft, ITT the heat between the turbines.",
      read: (now): Reading => ({ power: burns(now) ? "live" : nh(now) > TURNS ? "ready" : "dead",
        values: ["NH " + percent(nh(now)), degrees(itt(now))] }),
      rows: [["NH", now => percent(nh(now))], ["ITT", now => degrees(itt(now))], ["Fuel burns", now =>
        burns(now) ? "Yes" : "No"]] },
    { id: "control" + side, name: "ECU " + name, kind: "unit", at: [at(0), 2],
      about: "The electronic control sets the fuel. Without it the mechanical one does, and the crew must look after"
        + " the limits.",
      read: (now): Reading => ({ power: on(now(ecu)) ? "live" : "dead",
        values: [on(now(ecu)) ? "Works" : on(now("ECU_" + name)) ? "MAN" : "Off"],
        fault: on(now(`ECU_${name}_FAIL`)) && !on(now("ECU_" + name)) && powered(...feeds)(now)
          && nh(now) > AWAKE ? "Failed" : undefined }),
      rows: [["Its button", button("ECU_" + name, "MAN", "AUTO")], ...plugs(...feeds)] },
    { id: "flow" + side, name: "Fuel " + name, kind: "unit", at: [at(1), 2], about: "What the engine burns.",
      read: (now): Reading => burn(now) > TURNS ? { power: "live", values: [hourly(burn(now))] }
        : { power: "dead", values: ["None"] },
      rows: [["Burns", now => hourly(burn(now))], ["Whole wing, by its gauge", now =>
        now(`FUEL_QTY_${name}_KG`).toFixed(0) + " kg"]] },
    { id: "gears" + side, name: "Gearbox " + name, kind: "bus", at: [at(0.5), 3], span: spanned(side, -0.43, 1.43),
      about: "The power turbine drives the propeller through it. The torque tells the power.",
      read: (now): Reading => ({ power: torque(now) > TURNS ? "live" : np(now) > TURNS ? "ready" : "dead",
        values: ["Torque " + percent(torque(now)), "NP " + percent(np(now))] }),
      rows: [["Torque", now => percent(torque(now))], ["Propeller, NP", now => percent(np(now))]] },
    { id: "propeller" + side, name: "Prop " + name, kind: "unit", at: [at(1), 4],
      about: "Six blades that turn in the hub. A governor holds the speed with oil; without oil they go into the wind.",
      read: (now): Reading => ({ power: np(now) > TURNS ? "live" : "dead",
        values: [on(of("FEATHERED")(now)) ? "Feathered" : angle(blade(now))],
        fault: on(of("PROP_LOW")(now)) ? "Oil low" : undefined }),
      rows: [["Blades at", now => angle(blade(now))], ["Feathered", now => yes(of("FEATHERED")(now))],
        ["Governor's oil", now => psi(governor(now))],
        ["MAN FEATHER", button("FEATHER_" + name, "In", "Out")], ...plugs(side ? "D22" : "D14")] },
    { id: "pump" + side, name: "Aux pump " + name, kind: "unit", at: [at(0), 4],
      about: "An electric pump that turns the blades into the wind when the engine gives no oil.",
      read: (now): Reading => on(of("PROP_PUMP")(now)) ? { power: "live", values: ["Runs"] }
        : { power: "dead", values: ["Off"] },
      rows: [["Runs", now => yes(of("PROP_PUMP")(now))]] },
    { id: "oil" + side, name: "Oil " + name, kind: "unit", at: [at(0.5), 5],
      about: "For engine, gearbox and propeller.",
      read: (now): Reading => ({ power: oil(now) > TURNS ? "live" : "dead",
        values: [psi(oil(now)), degrees(heat(now))] }),
      rows: [["Pressure", now => psi(oil(now))], ["Temperature", now => degrees(heat(now))],
        ["Level", now => percent(level(now))]] },
  ];
}

const middle: readonly Part[] = [
  { id: "sync", name: "Prop sync", kind: "unit", at: [2, 3],
    about: "The synchrophaser holds both propellers at one speed and brings their"
    + " blades into step, which makes the cabin quieter.",
    read: (now): Reading => on(now("ENG_SYNC")) ? { power: "live", values: ["In step"] }
      : { power: "dead", values: ["Off"] },
    rows: [["In step", now => yes(now("ENG_SYNC"))], ...plugs("D18")] },
  { id: "autofeather", name: "Autofeather", kind: "unit", at: [2, 4], about: "For take-off: when one engine loses its"
    + " power, it feathers that propeller by itself, and never both.",
    read: (now): Reading => on(now("FEATHER_AUTO_ARM")) ? { power: "live", values: ["Armed"] }
      : { power: "dead", values: [on(now("FEATHER_AUTO")) ? "On" : "Off"] },
    rows: [["Armed", now => yes(now("FEATHER_AUTO_ARM"))], ["Its button", button("FEATHER_AUTO", "In", "OFF")]] },
];

const wires = (side: Side): readonly Wire[] => {
  const link = (from: string, to: string, ...way: Wire["way"]): Wire =>
    ({ from: from + side, to: to + side, way: mirrored(side, ...way) });
  return [
    link("starter", "core", [0, 0], [0, 1]), link("spark", "core", [1, 0], [1, 1]),
    link("control", "core", [0, 2], [0, 1]), link("flow", "core", [1, 2], [1, 1]),
    link("core", "gears", [0.5, 1], [0.5, 3]), link("gears", "propeller", [1, 3], [1, 4]),
    link("pump", "propeller", [0, 4], [1, 4]), link("oil", "gears", [0.5, 5], [0.5, 3]),
    { from: "autofeather", to: "propeller" + side, way: mirrored(side, [2, 4], [1, 4]) },
  ];
};

export const engines: Scheme = {
  columns: 5, rows: 6, flows: true, words: ["Works", "Turns", "Off"], parts: [...both(engine), ...middle],
  wires: both(wires),
};
