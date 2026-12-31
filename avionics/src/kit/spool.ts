/** The low pressure spool, which the simulator does not have. */
import { clamp } from "./numbers.ts";

/** Percent NL, an estimate from the high pressure spool, which it follows closely. */
export const spool = (nh: number): number => clamp(nh * 1.35 - 33.3, 0, 110);
/** Percent NL that are allowed, and those allowed for some seconds: AOM volume 1, PDF page 85. */
export const NL = { most: 104.4, short: 105.9, seconds: 20 } as const;
