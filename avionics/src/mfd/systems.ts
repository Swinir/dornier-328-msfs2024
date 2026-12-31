/** The system pages by name. AOM volume 2, PDF pages 585 to 611. */
import { stands } from "../kit/hydraulics.ts";
import type { Page } from "../kit/pages.ts";
import type { Choices } from "./choices.ts";
import type { Parts } from "./parts.ts";
import type { Now } from "./sources.ts";
import { apu } from "./sys_apu.ts";
import { cabin } from "./sys_cabin.ts";
import { doors } from "./sys_doors.ts";
import { ecs } from "./sys_ecs.ts";
import { electr } from "./sys_electr.ts";
import { engine } from "./sys_engine.ts";
import { flightControl } from "./sys_flight.ts";
import { fuel } from "./sys_fuel.ts";
import { hydr } from "./sys_hydr.ts";
import { iceProtect } from "./sys_ice.ts";
import { heat, maintenance, sensors } from "./sys_maint.ts";

const DRAWN: Readonly<Record<Page, (now: Now, chosen: Choices) => Parts>> = {
  "FLIGHT CONTROL": flightControl, HYDR: hydr, ENGINE: engine, FUEL: fuel, ELECTR: electr, ECS: ecs,
  "ICE PROTECT": iceProtect, "CPCS OXYGEN": cabin, DOORS: doors, "SYS MAINT": maintenance, "SENSOR DATA": sensors, APU: apu,
};

/** The chosen page, or nothing for the navigation formats. */
export function system(now: Now, chosen: Choices): Parts | undefined {
  heat(now, chosen);
  chosen.limiter.step(now, now.ias);                        // it remembers, so it looks with any page open
  // the sensors' page is for the ground only, PDF page 488
  if (chosen.page === "SENSOR DATA" && !stands(now)) chosen.page = undefined;
  return chosen.page && DRAWN[chosen.page](now, chosen);
}
