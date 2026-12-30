/** The electrics as one schematic. Power falls from the sources at the top to the consumers' buses; the alternating
 * current stands below, because the two meet at the rectifier and the inverters only. */
import type { Scheme } from "../../kit/scheme.ts";
import * as alternating from "./alternating.ts";
import * as direct from "./direct.ts";

export const electrics: Scheme = {
  columns: 5, rows: 6, parts: [...direct.parts, ...alternating.parts], wires: [...direct.wires, ...alternating.wires],
  words: ["Live", "Ready", "No power"],
};
