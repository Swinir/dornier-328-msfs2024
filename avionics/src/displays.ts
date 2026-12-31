/** Every kind of screen by the name of its page. The number tells the pair's units apart: 1 is the captain's. */
import type { Display } from "./kit/display.ts";
import { eicas } from "./eicas/eicas.ts";
import { mfd } from "./mfd/mfd.ts";
import { pfd } from "./pfd/pfd.ts";
import { altimeter } from "./small/altimeter.ts";
import { clearance } from "./small/clearance.ts";
import { clock } from "./small/clock.ts";
import { fms } from "./small/fms.ts";
import { landing } from "./small/landing.ts";
import { rmu } from "./small/rmu.ts";
import { standby } from "./small/standby.ts";
import { volts } from "./small/volts.ts";

// any: the shell hands each display only what that display made itself
type Displays = Readonly<Record<string, (side: number, page?: any) => Display<any, any, any>>>;
/** The ones that a page holds together: all but the flight management unit, whose page is its own (tools/build.mjs). */
export const TOGETHER: Displays = { altimeter, clearance, clock, eicas, landing, mfd, pfd, rmu, standby, volts };
export const DISPLAYS: Displays = /* @__PURE__ */ Object.assign({ fms }, TOGETHER);
