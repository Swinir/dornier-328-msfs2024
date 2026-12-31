import type { Source } from "./display.ts";

/** The elevator's trim tabs, in degrees; plus is nose up. AOM volume 2, PDF page 644, and flight_model.cfg. */
export const TAB = { down: 5, up: 15 } as const;

/** Degrees from the simulator's percent, which counts each way by itself from 0. */
export const tab = (percent: number): number => percent / 100 * (percent > 0 ? TAB.up : TAB.down);

/** The other way round. */
export const percentOf = (degrees: number): number => degrees * 100 / (degrees > 0 ? TAB.up : TAB.down);

const signal = (inverter: 1 | 2, place: string): Source => [`INV_BUS_${inverter}_LOW:REAR_${place}`, "supply"];
/** Whether the signal of each trim has power: 26 V of an inverter, by the list in AOM volume 2, PDF page 280. The
 * elevator has one for each side. A trim without a signal has no pointer: page 644. */
export const SIGNALS = {
  aileronSignal: signal(1, "S2"), rudderSignal: signal(2, "T2"),
  elevatorSignal1: signal(1, "S1"), elevatorSignal2: signal(2, "T1"),
} as const;
/** All of them, for the made-up flights. */
export const SIGNALLED = { aileronSignal: 1, rudderSignal: 1, elevatorSignal1: 1, elevatorSignal2: 1 } as const;
