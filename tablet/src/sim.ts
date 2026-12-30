/** What the app reads from the simulator and writes to it: our variables L:DO328_..., those of its own that the page
 * for the ground names, orders, and the settings that the simulator stores for apps. */
import { heard } from "./keys.ts";
import type { Now } from "./kit/scheme.ts";
import { DIRT, type Dirt } from "./pages/aircraft.ts";
import { GIVEN, type Order } from "./pages/ground.ts";
import { SEEN } from "./pages/probe.ts";

declare const SimVar: {
  GetSimVarValue(name: string, unit: string): number | null;
  SetSimVarValue(name: string, unit: string, value: number): Promise<unknown>;
};
declare function GetStoredData(key: string): string | null;
declare function SetStoredData(key: string, value: string): unknown;

/** The key of the choice between clean and dirty. */
const KEY = "do328.dirt";

export const now: Now = name => {
  if (name.startsWith("KEY_")) return heard[name] ?? 0;
  const [variable, unit] = GIVEN[name] ?? SEEN[name] ?? ["L:DO328_" + name, "number"];
  return SimVar.GetSimVarValue(variable, unit) || 0;
};

export const storedDirt = (): Dirt => GetStoredData(KEY) === "1" ? 1 : 0;
export function setDirt(dirt: Dirt): void {
  void SimVar.SetSimVarValue("L:" + DIRT, "number", dirt);
}
/** Gives the simulator an order. The choice between clean and dirty is also kept for the next flights. */
export function give({ variable, unit, value }: Order): void {
  if (variable === "L:" + DIRT) SetStoredData(KEY, String(value));
  void SimVar.SetSimVarValue(variable, unit, value);
}
