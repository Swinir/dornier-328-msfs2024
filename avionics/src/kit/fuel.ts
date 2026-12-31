/** What the screens read of our fuel system (systems/sim/src/fuel/results.rs), and what they read instead while that
 * does not run: the simulator's own tanks, pumps and pressures. */
import type { Source } from "./display.ts";

type Two = 1 | 2;
const HAND = ["LH", "RH"];

/** The tanks of flight_model.cfg: 1 and 2 are the inner ones, then the outer ones, then the feeders. */
export const tank = (which: "inner" | "outer" | "feeder", n: Two, unit: "pounds" | "kilograms"): Source =>
  [`FUELSYSTEM TANK WEIGHT:${n + { inner: 0, outer: 2, feeder: 4 }[which]}`, unit];

/** The fuel of one side as its gauge has it. */
export const quantity = (n: Two, unit: "pounds" | "kilograms"): Source =>
  [`L:DO328_FUEL_QTY_${HAND[n - 1]}_${unit === "pounds" ? "LB" : "KG"}`, "number",
    [tank("inner", n, unit), tank("outer", n, unit), tank("feeder", n, unit)]];

/** A result of the fuel system for one side: the # in the name becomes LH or RH. */
export const result = (name: string, n: Two, ...instead: Source[]): Source =>
  [`L:DO328_FUEL_${name.replace("#", HAND[n - 1])}`, "number", instead];

/** Where a figure of `quantity` comes from: FUEL_QTY_#_SHOWN. */
export const CALCULATED = 1, NOTHING = 2;

/** psi at the engine's inlet, whether its shut-off valve is open, and whether its electric pump runs. */
export const inlet = (n: Two): Source => result("PRSS_#", n, [`FUELSYSTEM ENGINE PRESSURE:${n}`, "psi"]);
export const shutOff = (n: Two): Source => result("FLOW_#_BAR", n, [`GENERAL ENG FUEL VALVE:${n}`, "bool"]);
export const electric = (n: Two): Source => result("ELPMP_#_RUNS", n, [`FUELSYSTEM PUMP SWITCH:${n + 2}`, "bool"]);
/** The fuel flow as the gauges show it: the two engines read a little differently, core/src/engines/gauges.rs. */
export const burn = (n: Two, unit: "pounds per hour" | "kilograms per hour"): Source =>
  result(`BURN_#_${unit === "pounds per hour" ? "PPH" : "KGH"}`, n, [`ENG FUEL FLOW PPH:${n}`, unit]);

/** Degrees Celsius that the fuel may have in the tanks: AOM volume 2, PDF page 653, and the quick reference handbook,
 * page 148. PDF page 374 has -38. */
export const TANK_HEAT = { low: -40, high: 55 } as const;
