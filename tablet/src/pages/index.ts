/** The pages, in the order of the buttons. A new system: describe it as fuel.ts does and give it here. */
import type { Scheme } from "../kit/scheme.ts";
import { air } from "./air.ts";
import { electrics } from "./electrics/index.ts";
import { engines } from "./engines.ts";
import { fuel } from "./fuel.ts";
import { hydraulics } from "./hydraulics.ts";

export interface Page {
  readonly id: string;
  readonly name: string;
  /** The button's drawing, as SVG paths in a square of 24. */
  readonly icon: readonly string[];
  /** Without one the page has a form of its own, made in frame.ts. */
  readonly scheme?: Scheme;
}

export const PAGES: readonly Page[] = [
  { id: "electrics", name: "Electrics", icon: ["M13 2 L5 14 L11 14 L10 22 L19 9 L13 9 Z"], scheme: electrics },
  { id: "fuel", name: "Fuel", icon: ["M12 3 C16 9 18 12 18 15 A6 6 0 0 1 6 15 C6 12 8 9 12 3 Z"],
    scheme: fuel },
  { id: "hydraulics", name: "Hydraulics",
    icon: ["M7 3 L17 3 L17 12 L7 12 Z", "M12 12 L12 21", "M8 21 L16 21", "M7 8 L17 8"],
    scheme: hydraulics },
  { id: "air", name: "Air", icon: ["M3 9 L14 9 A3 3 0 1 0 11 6", "M3 14 L18 14 A3 3 0 1 1 15 17"],
    scheme: air },
  { id: "engines", name: "Engines",
    icon: ["M12 9 A3 3 0 1 0 12 15 A3 3 0 1 0 12 9", "M12 9 L12 2", "M12 15 L12 22", "M9 12 L2 12", "M15 12 L22 12"],
    scheme: engines },
  { id: "autopilot", name: "Autopilot",
    icon: ["M12 4 A8 8 0 1 0 12 20 A8 8 0 1 0 12 4", "M4 12 L9 12", "M15 12 L20 12", "M12 12 L12 7"] },
  { id: "ground", name: "Ground",
    icon: ["M3 8 L14 8 L14 17 L3 17 Z", "M14 11 L18 11 L21 14 L21 17 L14 17", "M7 17 L7 20", "M17 17 L17 20"] },
  { id: "load", name: "Load", icon: ["M8 9 L16 9 L20 21 L4 21 Z", "M12 3 A3 3 0 1 0 12 9 A3 3 0 1 0 12 3"] },
  { id: "runway", name: "Runway",
    icon: ["M8 3 L4 21", "M16 3 L20 21", "M12 4 L12 8", "M12 11 L12 14", "M12 17 L12 21"] },
  { id: "failures", name: "Failures", icon: ["M12 3 L22 20 L2 20 Z", "M12 9 L12 14", "M12 16.8 L12 17.4"] },
  { id: "aircraft", name: "Aircraft", icon: ["M12 2 L12 22", "M3 12 L21 12", "M8 20 L16 20"] },
];
