/** The messages of the smoke detectors in the lavatory and the baggage compartment, and what they read:
 * systems/sim/src/smoke.rs. The fires themselves are red words on the panel. See cautions.ts. */
import type { Source } from "../kit/display.ts";
import { on, type Message } from "./message.ts";

const own = (name: string): Source => [`L:DO328_${name}`, "number"];
export const SMOKE = {
  smokeLavatory: own("SMOKE_LAV"), smokeBaggage: own("SMOKE_CARGO"),
  blindLavatory: own("SMOKE_LAV_FAIL"), blindBaggage: own("SMOKE_CARGO_FAIL"),
} as const satisfies Readonly<Record<string, Source>>;
export const NO_SMOKE: Readonly<Record<keyof typeof SMOKE, number>> = {
  smokeLavatory: 0, smokeBaggage: 0, blindLavatory: 0, blindBaggage: 0,
};

/** The phases in which the last two are held back are an estimate. */
export const SMOKE_CAUTIONS: readonly Message[] = [
  { words: "SMOKE LAV", held: "", page: 651, when: plane => on(plane.smokeLavatory) },
  { words: "SMOKE CARGO", held: "", page: 651, when: plane => on(plane.smokeBaggage) },
  { words: "SMOKE LAV FAIL", held: "23", page: 651, when: plane => on(plane.blindLavatory) },
  { words: "SMOKE CARGO FAIL", held: "23", page: 651, when: plane => on(plane.blindBaggage) },
];
