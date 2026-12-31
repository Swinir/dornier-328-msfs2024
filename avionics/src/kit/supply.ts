/** Where a screen gets its power: the buses that our systems simulate (systems/sim/src/writes.rs) and the circuit
 * breakers of the overhead panel. Bus and breaker of each screen are from the list in AOM volume 2, PDF pages 288 to
 * 296.
 *
 * A supply is a source of the unit "supply", so a display may also read it: ["BUS_1:A07 ESS:A23", "supply"] is 1 while
 * bus 1 has volts and breaker A7 is in, or the essential bus and breaker A23. Those beside the seats are called
 * WALL_L_F1 or WALL_R_N1, those behind the seat REAR_U1. INV_BUS_1_LOW are the 26 V of inverter 1. DISPLAY is a small
 * bus of battery 2 that keeps the big screens alive while an engine starts on ground power; that a screen's breaker cuts
 * it too is an estimate. */
import type { Source } from "./display.ts";

/** Volts under which a screen goes dark. Estimate: starting the second engine takes a bus down to 14 V, and the
 * screens live through that. */
const LEAST = 12;
/** Counts up while our systems run. Without them the simulator's own circuit decides, so that a module that does not
 * load leaves the screens readable. */
const RUNNING = "L:DO328_SYSTEMS_STEPS", OTHERWISE = "CIRCUIT GENERAL PANEL ON";

/** Whether our systems run. */
export const running = (ask: (name: string, unit: string) => number): boolean => ask(RUNNING, "number") > 0;

/** A value that our systems work out, in the display's unit, and what the simulator says instead while they do not run. */
export const ours = (name: string, otherwise: string, unit: string): readonly [string, "number", readonly Source[]] =>
  [`L:DO328_${name}`, "number", [[otherwise, unit]]];

/** 1 while our flight guidance runs. The module runs without it as long as it is not linked to the simulator. */
export const GUIDES = "L:DO328_FGC_RUNS";
/** A value of our flight guidance or of its knobs, and what the simulator says instead while the guidance does not run.
 * The unit "guidance" tells sim.ts what to look at. */
export const guided = (name: string, otherwise: string, unit: string):
  readonly [string, "guidance", readonly Source[]] => [`L:DO328_${name}`, "guidance", [[otherwise, unit]]];

export function fed(supply: string, ask: (name: string, unit: string) => number): number {
  if (!running(ask)) return ask(OTHERWISE, "bool") > 0.5 ? 1 : 0;
  return supply.split(" ").some(feed => {
    const [bus, breaker] = feed.split(":");
    return ask(`L:DO328_${bus.startsWith("INV_") ? bus : "DC_" + bus}_VOLTS`, "number") >= LEAST
      && !(breaker && ask(`L:DO328_BREAKER_${breaker}`, "number") > 0.5);              // 1: pulled
  }) ? 1 : 0;
}
