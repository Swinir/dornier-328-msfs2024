/** Which system page a message belongs to, and the call that opens it: after the crew has answered a red word or an
 * amber message with the master button, or when the auxiliary power unit starts or stops, the key SYSTEM of both
 * multifunction displays gets a frame and opens that page. AOM volume 2, PDF pages 586, 646 and 647; which amber
 * messages do it the manual does not list: all that have a page, estimate. */
import type { Source } from "../kit/display.ts";
import { type Page, PAGES } from "../kit/pages.ts";

/** The first that fits counts. Messages of the avionics have no page. */
const BELONGS: readonly (readonly [Page, RegExp])[] = [
  ["APU", /^APU|FUEL APU/], ["FUEL", /FUEL|FEED TANK/],
  ["HYDR", /^HYD |HANDPMP|BRK|ANTI SKID|NWS|PROXI|GEAR UPLOCK/],
  ["FLIGHT CONTROL", /FLAP|RUDDER|TRIM|PUSH|SHAKER|DISCONNECT/],
  ["ELECTR", /DC GEN|[LR#] ALT FAIL|AC VOLT|BATT|DC BUS|ESS BUS|^INV|NON-ESS/],
  ["CPCS OXYGEN", /CPCS|CAB DIFF|OXY|LAND ELEV/], ["ICE PROTECT", /ICE|HEAT/],
  ["ECS", /BLEED|PACK|HX FAN|REC FAN|AIR COND/], ["ENGINE", /ENGINE|ENG ECU|PROP|AUTOFEATHER/], ["DOORS", /^DOOR/],
];
export const pageOf = (words: string): Page | undefined => BELONGS.find(([, one]) => one.test(words))?.[0];

const own = (name: string): Source => [`L:DO328_${name}`, "number"];
/** The words of the red panel that the manual marks (PDF page 647), and their pages. */
const RED: Readonly<Record<string, readonly [name: string, page: Page]>> = {
  redFire1: ["WARN_LH_FIRE_LH_ENG_FIRE", "ENGINE"], redFire2: ["WARN_RH_FIRE_RH_ENG_FIRE", "ENGINE"],
  redOil1: ["WARN_L_OIL_PRS_L_OIL_PRS", "ENGINE"], redOil2: ["WARN_R_OIL_PRS_R_OIL_PRS", "ENGINE"],
  redBattery1: ["WARN_L_OIL_PRS_LOWER_BAT1_OVHT", "ELECTR"], redBattery2: ["WARN_R_OIL_PRS_LOWER_BAT2_OVHT", "ELECTR"],
  redCabin: ["WARN_CAB_ALT_CAB_ALT", "CPCS OXYGEN"], redDoors: ["WARN_DOORS_DOORS", "DOORS"],
  redApu: ["WARN_OXYGEN_LOWER_APU_FIRE", "APU"],
};
const KEYS = ["redFire1", "redFire2", "redOil1", "redOil2", "redBattery1", "redBattery2", "redCabin", "redDoors",
  "redApu"] as const;
type Red = typeof KEYS[number];
/** `redMaster`: the red light in the master button, which goes out when it is pushed. */
export type Reds = Readonly<Record<Red | "redMaster", number>>;
const made: Record<string, Source> = { redMaster: own("MASTER_WARNING") };
for (const key of KEYS) made[key] = own(RED[key][0]);
export const REDS = made as Readonly<Record<keyof Reds, readonly [string, "number"]>>;
export const NO_REDS: Reds = { redMaster: 0, redFire1: 0, redFire2: 0, redOil1: 0, redOil2: 0, redBattery1: 0,
  redBattery2: 0, redCabin: 0, redDoors: 0, redApu: 0 };

/** The variable that tells the call to the other screens. */
export const CALL = "L:DO328_PAGE_CALL";
export type Shade = "cyan" | "amber" | "red";
const SHADES: readonly Shade[] = ["cyan", "amber", "red"];
export interface Call { readonly page: Page; readonly colour: Shade }

/** A call as one number, `count` so that two alike differ, and back. */
export const coded = ({ page, colour }: Call, count: number): number =>
  count % 1000 * 1000 + SHADES.indexOf(colour) * 100 + PAGES.indexOf(page) + 1;
export function read(code: number): Call | undefined {
  const page = PAGES[Math.round(code) % 100 - 1], colour = SHADES[Math.floor(Math.round(code) % 1000 / 100)];
  return page && colour && { page, colour };
}

export class Calls {
  private readonly lit = new Set<Red>();                     // the newest last
  private master = false;
  private moves = false;
  private count = 0;

  /** `answered` is the message that the crew has just acknowledged. The answer is the number to send. */
  step(now: Reds & { readonly apuMoves: number }, answered?: string): number | undefined {
    for (const key of KEYS) {
      if (now[key] <= 0.5) this.lit.delete(key);
      else this.lit.add(key);
    }
    const master = now.redMaster > 0.5, moves = now.apuMoves > 0.5, call = this.find(this.master && !master, answered)
      ?? (moves && !this.moves ? { page: "APU", colour: "cyan" } as const : undefined);
    this.master = master;
    this.moves = moves;
    return call && coded(call, ++this.count);
  }

  private find(quiet: boolean, answered?: string): Call | undefined {
    const red = quiet ? Array.from(this.lit).pop() : undefined;
    if (red) return { page: RED[red][1], colour: "red" };
    const page = answered && pageOf(answered);
    return page ? { page, colour: "amber" } : undefined;
  }
}
