/** The messages of the auxiliary power unit, and what they read: systems/sim/src/apu.rs and its bleed air in
 * systems/sim/src/air/results.rs. See cautions.ts. While our systems do not run, they stay
 * away. The phases in which they are held back are estimates. */
import type { Source } from "../kit/display.ts";
import { ours } from "../kit/supply.ts";
import { on, type Message } from "./message.ts";

const own = (name: string): Source => [`L:DO328_${name}`, "number"];
export const APU = {
  apuMoves: own("APU_MOVES"), apuFail: own("APU_FAIL"), apuValve: ours("APU_FUEL_SOV", "APU SWITCH", "bool"),
  apuGenFail: own("ELEC_GEN_APU_FAIL"), apuGenHot: own("GEN_APU_OVHT"),
  apuLeak: own("BLEED_APU_LEAK"), apuOpen: own("BLEED_APU_OPEN"),
} as const satisfies Readonly<Record<string, Source>>;
/** Made-up values: it stands. */
export const NO_APU: Readonly<Record<keyof typeof APU, number>> = {
  apuMoves: 0, apuFail: 0, apuValve: 0, apuGenFail: 0, apuGenHot: 0, apuLeak: 0, apuOpen: 0,
};

export const APU_CAUTIONS: readonly Message[] = [
  { words: "APU FAIL", held: "23", page: 657, when: plane => on(plane.apuFail) },
  { words: "APU GEN FAIL", held: "23", page: 657, when: plane => on(plane.apuGenFail) },
  { words: "APU GEN OVHT", held: "23", page: 657, when: plane => on(plane.apuGenHot) },
  { words: "APU BLEED LEAK", held: "23", page: 657, when: plane => on(plane.apuLeak) },
  { words: "APU BLEED SOV OPEN", held: "23", page: 657, when: plane => on(plane.apuOpen) },
  // 2: it has failed
  { words: "FUEL APU SOV FAIL", held: "23", page: 653, when: plane => plane.apuValve > 1.5 },
];
export const APU_ADVISORIES: readonly Message[] = [
  { words: "APU START/STOP", held: "", page: 679, when: plane => on(plane.apuMoves) },
];
