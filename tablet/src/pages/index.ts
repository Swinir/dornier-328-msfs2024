/** The pages, in the order of the buttons. A new system: describe it as electrics/ does and give it here as `scheme`
 * in place of `waiting`. */
import type { Scheme } from "../kit/scheme.ts";
import { electrics } from "./electrics/index.ts";

export interface Page {
  readonly id: string;
  readonly name: string;
  /** The button's drawing, as SVG paths in a square of 24. */
  readonly icon: readonly string[];
  readonly scheme?: Scheme;
  /** What the page will show once its system sends its state. */
  readonly waiting?: string;
}

export const PAGES: readonly Page[] = [
  { id: "electrics", name: "Electrics", icon: ["M13 2 L5 14 L11 14 L10 22 L19 9 L13 9 Z"], scheme: electrics },
  { id: "fuel", name: "Fuel", icon: ["M12 3 C16 9 18 12 18 15 A6 6 0 0 1 6 15 C6 12 8 9 12 3 Z"],
    waiting: "tanks, pumps, valves and the flow to each engine" },
  { id: "hydraulics", name: "Hydraulics",
    icon: ["M7 3 L17 3 L17 12 L7 12 Z", "M12 12 L12 21", "M8 21 L16 21", "M7 8 L17 8"],
    waiting: "pumps, pressures, and what they move" },
  { id: "air", name: "Air", icon: ["M3 9 L14 9 A3 3 0 1 0 11 6", "M3 14 L18 14 A3 3 0 1 1 15 17"],
    waiting: "bleed air, packs, cabin pressure and temperatures" },
  { id: "engines", name: "Engines",
    icon: ["M12 9 A3 3 0 1 0 12 15 A3 3 0 1 0 12 9", "M12 9 L12 2", "M12 15 L12 22", "M9 12 L2 12", "M15 12 L22 12"],
    waiting: "both engines, their control units and propellers" },
  { id: "aircraft", name: "Aircraft", icon: ["M12 2 L12 22", "M3 12 L21 12", "M8 20 L16 20"] },
];
