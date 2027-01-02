/** What the app reads from the simulator and writes to it: our variables L:DO328_..., those of its own that the page
 * for the ground names, orders, and the settings that the simulator stores for apps. */
import type { Now } from "./kit/scheme.ts";
import { DIRT, type Dirt, PEDALS, STATE_FAILURES, STATE_OFF } from "./pages/aircraft.ts";
import { KEPT_LEVERS, LEVERS_GIVEN } from "./pages/levers.ts";
import { BY_EVENT, FLOWN } from "./pages/autopilot.ts";
import { RATE } from "./pages/failures.ts";
import type { Desk } from "./pages/brief.ts";
import { GIVEN, type Order } from "./pages/ground.ts";
import { LOADED } from "./pages/load.ts";
import { AROUND } from "./pages/runway.ts";
import { address } from "./simbrief.ts";

declare const SimVar: {
  GetSimVarValue(name: string, unit: string): number | null;
  SetSimVarValue(name: string, unit: string, value: number): Promise<unknown>;
};
declare function GetStoredData(key: string): string | null;
declare function SetStoredData(key: string, value: string): unknown;

/** What the simulator stores for the next flights, by variable: clean or dirty, the failures by chance, how the pitch is told. */
const KEPT: Readonly<Record<string, string>> = { ["L:" + DIRT]: "do328.dirt", ["L:" + RATE]: "do328.failures",
  ["L:" + BY_EVENT]: "do328.pitch", ["L:" + PEDALS]: "do328.pedals",
  ["L:" + STATE_OFF]: "do328.state", ["L:" + STATE_FAILURES]: "do328.state-failures", ...KEPT_LEVERS };

export const now: Now = name => {
  const [variable, unit] = GIVEN[name] ?? LOADED[name] ?? AROUND[name] ?? FLOWN[name] ?? LEVERS_GIVEN[name] ?? ["L:DO328_" + name, "number"];
  return SimVar.GetSimVarValue(variable, unit) || 0;
};

export const storedDirt = (): Dirt => GetStoredData(KEPT["L:" + DIRT]) === "1" ? 1 : 0;
export function setDirt(dirt: Dirt): void {
  void SimVar.SetSimVarValue("L:" + DIRT, "number", dirt);
}
/** Sets what was kept from the last flight, also when nobody opens the app. */
export function setKept(): void {
  setDirt(storedDirt());
  for (const one of ["L:" + RATE, "L:" + BY_EVENT, "L:" + PEDALS, "L:" + STATE_OFF,
    "L:" + STATE_FAILURES, ...Object.keys(KEPT_LEVERS)]) {
    void SimVar.SetSimVarValue(one, "number", Number(GetStoredData(KEPT[one])) || 0);
  }
}
/** Gives the simulator an order, and keeps it for the next flights if it is a choice. */
export function give({ variable, unit, value }: Order): void {
  if (KEPT[variable]) SetStoredData(KEPT[variable], String(value));
  void SimVar.SetSimVarValue(variable, unit, value);
}

/** Milliseconds to wait for SimBrief, and where the pilot's number is kept. */
const PATIENCE = 20000, PILOT = "do328.simbrief";
export const desk: Desk = {
  pilot: () => (GetStoredData(PILOT) || "").replace(/\D/g, ""),
  keep: pilot => { SetStoredData(PILOT, pilot); },
  // an unknown number comes with status 400, and its reason in the answer as always. An answer that is no JSON is
  // an answer all the same: it says nothing this page can read, and is not a lost network
  ask: pilot => new Promise((found, failed) => {
    const late = setTimeout(() => failed(new Error("late")), PATIENCE);
    void fetch(address(pilot)).then(answer => answer.json().catch(() => ({})) as Promise<unknown>)
      .then(found, failed).then(() => { clearTimeout(late); });
  }),
};
