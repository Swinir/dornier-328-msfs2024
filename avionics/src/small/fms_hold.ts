/** Holding patterns. Rules after Honeywell's manual of the same family (PDF pages 6-121 to 6-134); the layout of the
 * page is an estimate. At the place the unit stops going on through the plan until the pilot asks for the exit. It
 * gives the inbound course and the miles to the place all the time: the way round is for the pilot to fly, and no way
 * in is worked out. A hold at the present position is missing. */
import { course } from "../kit/geo.ts";
import { type Hold, legAt } from "../kit/holds.ts";
import { circle, heading } from "../kit/numbers.ts";
import type { Brain } from "./fms_brain.ts";
import { Page } from "./fms_page.ts";
import type { Plan } from "./fms_base.ts";
import type { LineKey, Now } from "./fms_sources.ts";
import type { Steer } from "./fms_steer.ts";

/** What the scratch pad holds between the key HOLD and the choice of the place. */
export const HOLD = "*HOLD*";
/** Knots shown when the plan has no speed. */
const SPEED = 200;
/** Seconds before the place from which the exit is offered. */
const SOON = 60;
const QUADRANTS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];


export class Holds {
  /** The pattern on the page, which is not in the plan yet or is being looked at. */
  draft: { readonly leg: number; hold: Hold; readonly there: boolean } | undefined;
  /** The place was reached, and we go round. */
  on = false;
  private leaving = false;
  private before = 0;

  /** Shows the pattern of a place, or a standard one: right turns on the plan's course. */
  open(plan: Plan, leg: number, now: Now): boolean {
    const to = plan.legs[leg], from = plan.legs.slice(0, leg).filter(one => one.at).pop();
    if (!to?.at || !from?.at || leg < plan.active) return false;
    const { minutes, knots } = legAt(to.feet ?? now.altitude);
    this.draft = { leg, there: !!to.hold, hold: to.hold ?? { course: circle(course(to.at, from.at).bearing + 180),
      turn: "R", miles: minutes * knots / 60 } };
    return true;
  }

  /** Whether the plan goes on to the next place now. */
  passes(plan: Plan, found: Steer): boolean {
    const crossed = this.before > 0 && found.along <= 0, { hold } = plan.legs[plan.active] ?? {};
    this.before = found.along;
    if (!hold) {
      this.on = this.leaving = false;
      return found.passed;
    }
    if (!this.on) this.on = found.passed;
    else if (this.leaving && crossed) {
      this.on = this.leaving = false;
      return true;
    }
    return false;
  }

  /** The words of the prompt; none while it is too early. */
  exit(plan: Plan, found: Steer | undefined): string {
    if (!found || !plan.legs[plan.active]?.hold) return "";
    if (this.on) return this.leaving ? "RESUME HOLD" : "EXIT";
    return found.seconds > 0 && found.seconds < SOON ? "EXIT" : "";
  }

  /** The prompt was pressed. Before the place the pattern goes, in it the next crossing ends it. */
  press(): "drop" | undefined {
    if (!this.on) return "drop";
    this.leaving = !this.leaving;
    return undefined;
  }
}

export function patternsPage(brain: Brain): Page {
  const page = new Page("PATTERNS").prompt(3, "LINE_L1", "HOLD", { copy: HOLD, go: undefined });
  page.prompt(5, "LINE_L2", "PCDR TURN", {}).prompt(7, "LINE_L3", "FLYOVER", {});
  const leg = brain.plan.legs.findIndex((one, i) => one.hold && i >= brain.plan.active);
  if (leg >= 0) page.prompt(8, "LINE_L4", "REVIEW", { run: () => brain.hold(leg), go: "hold" });
  return page.prompt(8, "LINE_R4", "FPL", { go: "plan" });
}

export function holdPage(now: Now, brain: Brain): Page {
  const page = new Page("HOLDING PATTERN"), { draft } = brain.holds, to = draft && brain.plan.legs[draft.leg];
  if (!draft || !to) {
    return page.put(4, 7, "UNDEFINED", { colour: "amber" }).prompt(8, "LINE_L4", "PATTERNS", { go: "patterns" });
  }
  const { hold } = draft, east = now.magvar, { knots } = legAt(to.feet ?? now.altitude);
  const set = (more: Partial<Hold>) => { draft.hold = { ...hold, ...more }; };
  const refuse = () => Promise.resolve("INVALID ENTRY" as const);
  const inbound = heading(hold.course - east);
  const quadrant = QUADRANTS[Math.round(circle(hold.course - east + 180) / 45) % 8];
  page.label(2, "HOLD FIX", "SPD").put(3, 0, to.ident, { colour: "green" });
  page.right(3, String(to.speed ?? SPEED), { colour: "blue" });
  page.label(4, "QUADRANT", "LEG TIME").put(5, 0, quadrant, { colour: "green" });
  page.right(5, `${(hold.miles / knots * 60).toFixed(1)}MIN`, { colour: "green" });
  page.label(6, "INBD CRS/DIR", "LEG DIST").put(7, 0, `${inbound}\u00b0/${hold.turn} TURN`, { colour: "green" });
  page.right(7, `${hold.miles.toFixed(1)}NM`, { colour: "green" });
  page.keys.LINE_L1 = { copy: to.ident };
  page.keys.LINE_L2 = { copy: quadrant, enter: entry => {
    const at = QUADRANTS.indexOf(entry);
    if (at < 0) return refuse();
    set({ course: circle(at * 45 + 180 + east) });
  } };
  page.keys.LINE_L3 = { copy: `${inbound}/${hold.turn}`, enter: entry => {
    const parts = /^(\d{1,3})?(?:\/([LR]))?$/.exec(entry);
    if (!entry || !parts || Number(parts[1] ?? 0) > 360) return refuse();
    set({ ...(parts[1] && { course: circle(Number(parts[1]) + east) }),
      ...(parts[2] && { turn: parts[2] as "L" | "R" }) });
  } };
  const long = (each: number) => (entry: string) => {
    const miles = /^\d{1,2}(\.\d)?$|^\.\d$/.test(entry) ? Number(entry) * each : 0;
    if (miles < 1 || miles > 50) return refuse();
    set({ miles });
  };
  page.keys.LINE_R2 = { enter: long(knots / 60) };
  page.keys.LINE_R3 = { enter: long(1) };
  const end = (words: string, key: LineKey, kept?: Hold) =>
    page.prompt(8, key, words, { run: () => brain.held(draft.leg, kept), go: "plan" });
  if (draft.there) end("DELETE", "LINE_L4");
  else page.prompt(8, "LINE_L4", "CLEAR", { run: () => { brain.holds.draft = undefined; }, go: "patterns" });
  return end("ACTIVATE", "LINE_R4", hold);
}
