/** The fuel, from the wings down to the engines. Each side is a mirror of the other; the crossfeed valve joins them.
 * How it works is in systems/core/src/fuel.rs, the values come from systems/sim/src/fuel/results.rs. */
import { plugs, powered } from "../kit/breakers.ts";
import { type Contact, degrees, fine, hourly, kilos, type Now, on, type Part, type Reading, type Row, type Scheme,
  type Wire, yes } from "../kit/scheme.ts";
import { both, mirror, mirrored, type Side, SIDES, spanned, WORDS } from "../kit/sides.ts";

/** Kilograms under which a tank counts as empty, psi under which nothing pushes, kilograms an hour that count, and
 * percent of NH from which an engine drives its pump. */
const SOME = 0.5, PUSH = 1, BURNS = 1, TURNS = 50;
const SHOWN = ["Gauged", "Counted down", "Nothing"], SELECTOR = ["LH", "OFF", "RH"];

/** Something is drawn from this side's tanks. */
const pushes = (side: string) => (now: Now): boolean =>
  now(`FUEL_JETPMP_${side}_PRSS`) > PUSH || now(`FUEL_ELPMP_${side}_PRSS`) > PUSH;

function tanks(side: Side): readonly Part[] {
  const name = SIDES[side], at = mirror(side), full = (kind: string) => `FUEL_TANK_${name}_${kind}_KG`;
  const tank = (id: string, kind: string, place: number, about: string, low?: string): Part => ({
    id: id + side, name: `${kind[0]}${kind.slice(1).toLowerCase()} ${name}`, kind: "source",
    at: [at(place), low ? 1 : 0], about,
    read: (now): Reading => {
      const there = now(full(kind));
      return { power: there < SOME ? "dead" : pushes(name)(now) ? "live" : "ready", values: [kilos(there)],
        fault: low && on(now(low)) ? "Low, " + kilos(there) : undefined };
    },
    rows: [["In this tank", now => kilos(now(full(kind)))],
      ["Whole wing, by its gauge", now => kilos(now(`FUEL_QTY_${name}_KG`))],
      ["Temperature", now => degrees(now(`FUEL_TANK_${name}_TEMP`))]],
  });
  return [
    tank("inner", "INNER", 1, `The largest tank of the ${WORDS[side]} wing. It runs into the outer one.`),
    tank("outer", "OUTER", 0, "It runs into the feeder tank at the wing's end."),
    tank("feeder", "FEEDER", 0.5, "Both pumps stand in it. The other two tanks keep it full.",
      `FUEL_FEEDER_LOW_${name}`),
  ];
}

function pumps(side: Side): readonly Part[] {
  const name = SIDES[side], at = mirror(side), jet = "FUEL_JETPMP_" + name, electric = "FUEL_ELPMP_" + name;
  const fed = powered(side ? "C25" : "C14");
  const pump = (id: string, words: string, place: number, about: string, variable: string, off: (now: Now) => string,
    rows: Part["rows"], failed: (now: Now) => string | undefined): Part => ({
    id: id + side, name: `${words} ${name}`, kind: "unit", at: [at(place), 2], about,
    read: (now): Reading => now(variable + "_PRSS") > PUSH
      ? { power: "live", values: [fine(now(variable + "_PRSS"))], fault: failed(now) }
      : { power: "dead", values: [off(now)], fault: failed(now) },
    rows: [["Pressure", now => fine(now(variable + "_PRSS"))], ...rows],
  });
  return [
    pump("jet", "Jet pump", 0, `A stream from the ${WORDS[side]} engine's own pump drives it, so it works as long as`
      + " the engine turns.", jet, now => now("ENG_NH_" + name) > TURNS ? "Off" : "Engine off",
      [["Its button", now => on(now(jet)) ? "OFF" : "In"], ...plugs(side ? "C24" : "C15")],
      now => on(now(jet + "_FAIL")) && now("ENG_NH_" + name) > TURNS ? "No pressure" : undefined),
    pump("electric", "El. pump", 1, "For the start, for crossfeed, and when the jet pump is weak. AUTO switches it on"
      + " by itself.", electric, now => fed(now) ? "Off" : "No power",
      [["Switched on", now => yes(now(electric + "_RUNS"))], ["By hand", now => yes(now(electric))],
        ["AUTO", now => on(now("FUEL_ELPMP_AUTO_" + name)) ? "OFF" : "In"], ...plugs(side ? "C25" : "C14")],
      now => !fed(now) ? undefined : on(now(electric + "_RUNS")) && now(electric + "_PRSS") <= PUSH
        || on(now(electric + "_FAIL")) ? "No pressure"
        : on(now(`FUEL_ELPMP_AUTO_${name}_FAIL`)) ? "AUTO failed" : undefined),
  ];
}

function line(side: Side): readonly Part[] {
  const name = SIDES[side], at = mirror(side), pipe = `FUEL_PIPE_${name}_PSI`, burn = `FUEL_BURN_${name}_KGH`;
  return [
    { id: "pipe" + side, name: "Feed line " + name, kind: "bus", at: [at(0.5), 3], span: spanned(side, -0.43, 1.43),
      about: "What both pumps push into. A heater keeps ice out of the fuel.",
      read: (now): Reading => ({ power: now(pipe) > PUSH ? "live" : "dead",
        values: [fine(now(pipe)), degrees(now(`FUEL_FEED_${name}_TEMP`))] }),
      rows: [["Pressure", now => fine(now(pipe))],
        ["Behind the heater", now => degrees(now(`FUEL_FEED_${name}_TEMP`))]] },
    { id: "engine" + side, name: "Engine " + name, kind: "unit", at: [at(0.5), 4],
      about: "It needs 5 psi at its inlet. With less it lives for a moment on what stands in the line.",
      read: (now): Reading => ({ power: now(burn) > BURNS ? "live" : now(`FUEL_PRSS_${name}`) > PUSH ? "ready" : "dead",
        values: [now(burn) > BURNS ? hourly(now(burn)) : "Off"],
        fault: on(now(`FUEL_FLOW_${name}_BAR`)) && on(now("FUEL_PRSS_LOW_" + name)) ? "Low pressure"
          : on(now("FUEL_FILTER_" + name)) || on(now("FUEL_LP_FILTER_" + name)) ? "Filter blocked" : undefined }),
      rows: [["Burns", now => hourly(now(burn))], ["Pressure at the inlet", now => fine(now("FUEL_PRSS_" + name))],
        ["HP filter", now => on(now("FUEL_FILTER_" + name)) ? "Blocked, passed by" : "Clear"],
        ["LP filter", now => on(now("FUEL_LP_FILTER_" + name)) ? "Blocked" : "Clear"]] },
  ];
}

const gauge = (side: string): readonly Row[] => [[side, now => kilos(now(`FUEL_QTY_${side}_KG`))],
  [side + " is", now => SHOWN[Math.round(now(`FUEL_QTY_${side}_SHOWN`))] ?? SHOWN[0]]];
const middle: readonly Part[] = [
  { id: "gauges", name: "Gauges", kind: "unit", at: [2, 0], about: "What the screens show for each wing. When a gauge"
    + " fails, the crew can enter a figure, and the fuel burnt is taken off it.",
    read: (now): Reading => ({ power: "ready", values: [now("FUEL_QTY_LH_KG").toFixed(0), kilos(now("FUEL_QTY_RH_KG"))],
      fault: SIDES.some(side => on(now(`FUEL_QTY_${side}_FAIL`))) ? "Gauge failed" : undefined }),
    rows: both(side => gauge(SIDES[side])) },
  { id: "refuel", name: "Refuelling", kind: "source", at: [2, 1], about: "The truck's hose at the right wing. Each"
    + " valve shuts by itself at half of the chosen amount.",
    read: (now): Reading => SIDES.some(side => on(now(`FUEL_REFUEL_${side}_OPEN`)))
      ? { power: "live", values: ["To " + kilos(now("FUEL_PRESEL_KG"))] }
      : { power: "dead", values: ["Off"] },
    rows: [["Chosen amount", now => kilos(now("FUEL_PRESEL_KG"))],
      ["LH takes no more", now => yes(now("FUEL_REFUEL_LH_HIGH"))],
      ["RH takes no more", now => yes(now("FUEL_REFUEL_RH_HIGH"))]] },
];

const valve = (id: string, name: string, about: string, passes: string, fault?: string, rows: Contact["rows"] = [],
): Contact => ({ id, name, about, kind: "valve", passes: now => on(now(passes)),
  fault: now => !!fault && on(now(fault)), rows: [["Position", now => on(now(passes)) ? "Open" : "Shut"], ...rows] });

const wires = (side: Side): readonly Wire[] => {
  const name = SIDES[side], places = (...way: Wire["way"]) => mirrored(side, ...way);
  return [
    { from: "inner" + side, to: "outer" + side, way: places([1, 0], [0, 0]) },
    { from: "outer" + side, to: "feeder" + side, way: places([0.25, 0], [0.25, 1]) },
    { from: "feeder" + side, to: "jet" + side, way: places([0.25, 1], [0.25, 2]) },
    { from: "feeder" + side, to: "electric" + side, way: places([0.75, 1], [0.75, 2]) },
    { from: "jet" + side, to: "pipe" + side, way: places([0, 2], [0, 3]) },
    { from: "electric" + side, to: "pipe" + side, way: places([1, 2], [1, 3]) },
    { from: "pipe" + side, to: "engine" + side, way: places([0.5, 3], [0.5, 4]),
      contact: valve("shutOff" + side, "Shut-off valve " + name, "The condition lever opens and shuts it; the fire"
        + " button shuts it too.", `FUEL_FLOW_${name}_BAR`, `FUEL_SOV_${name}_FAIL`, plugs(side ? "C23" : "C16")) },
    { from: "refuel", to: "feeder" + side, way: places([2, 1], [0.5, 1]),
      contact: valve("refuelValve" + side, "Refuelling valve " + name, "Fuel fills the feeder first, then the outer and"
        + " the inner tank.", `FUEL_REFUEL_${name}_OPEN`, undefined,
        plugs(side ? "C1" : "Z6")) },
  ];
};

export const fuel: Scheme = {
  columns: 5, rows: 5, flows: true, words: ["Flows", "Full", "Off or empty"],
  parts: [...both(side => [...tanks(side), ...pumps(side), ...line(side)]), ...middle],
  wires: [...both(wires), { from: "pipe0", to: "pipe1", way: [[0.5, 3], [3.5, 3]],
    contact: valve("crossfeed", "Crossfeed valve", "Open, one side's pumps can feed both engines. The selector names"
      + " the engine that is to be fed by the other side.", "FUEL_XFEED_FLOW_LEVEL", "FUEL_XFEED_FAIL",
      [["Selector", now => SELECTOR[Math.round(now("FUEL_XFEED"))] ?? "OFF"], ...plugs("C13", "C26")]) }],
};
