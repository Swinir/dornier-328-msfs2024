/** What the app reads from the simulator and writes to it: our variables L:DO328_..., and the settings that the
 * simulator stores for apps. */
import type { Now } from "./kit/scheme.ts";
import { DIRT, type Dirt } from "./pages/aircraft.ts";

declare const SimVar: {
  GetSimVarValue(name: string, unit: string): number | null;
  SetSimVarValue(name: string, unit: string, value: number): Promise<unknown>;
};
declare function GetStoredData(key: string): string | null;
declare function SetStoredData(key: string, value: string): unknown;

/** The key of the choice between clean and dirty. */
const KEY = "do328.dirt";

export const now: Now = name => SimVar.GetSimVarValue("L:DO328_" + name, "number") || 0;

export const storedDirt = (): Dirt => GetStoredData(KEY) === "1" ? 1 : 0;
export function keepDirt(dirt: Dirt): void {
  SetStoredData(KEY, String(dirt));
  setDirt(dirt);
}
export function setDirt(dirt: Dirt): void {
  void SimVar.SetSimVarValue("L:" + DIRT, "number", dirt);
}
