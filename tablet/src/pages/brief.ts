/** The part of the load sheet that takes the load from SimBrief: number keys for the pilot's number, the plan to look
 * at, and the button that loads it. */
import type { Now } from "../kit/scheme.ts";
import { h, type Node } from "../kit/tree.ts";
import { LONGEST, type Plan, read } from "../simbrief.ts";
import { type Order, parked } from "./ground.ts";
import { carry, dryWith, said, unfit } from "./load.ts";

/** What this part needs from outside: the kept number, and an answer from SimBrief. */
export interface Desk { pilot(): string; keep(pilot: string): void; ask(pilot: string): Promise<unknown> }
export const NOBODY: Desk = { pilot: () => "", keep: () => undefined, ask: () => Promise.reject(new Error("nobody")) };

type Step = "shut" | "number" | "waits" | "plan" | "failed";
/** Pounds between the plan's aircraft and ours that are worth a word. */
const APART = 300;

export class Brief {
  step: Step = "shut";
  private pilot = "";
  private plan?: Plan;
  private why = "";
  private asked = 0;
  private readonly desk: Desk;

  constructor(desk: Desk) {
    this.desk = desk;
  }

  press(name: string, now: Now): readonly Order[] {
    const key = name.slice("brief-".length);
    if (key === "open") {
      this.pilot = this.desk.pilot();
      if (this.pilot) void this.get();
      else this.step = "number";
    } else if (key === "close") this.shut();
    else if (key === "number") this.step = "number";
    else if (key === "get") void this.get();
    else if (key === "back") this.pilot = this.pilot.slice(0, -1);
    else if (/^\d$/.test(key) && this.step === "number") this.pilot = (this.pilot + key).slice(0, LONGEST);
    else if (key === "load" && this.plan && this.step === "plan" && parked(now) && !unfit(this.plan, now)) {
      this.shut();
      return carry(this.plan, now);
    }
    return [];
  }

  private shut(): void {
    this.step = "shut";
    this.asked++;                                                 // an answer still on its way is not wanted
  }

  /** Asks for the plan. An answer that comes after another tap does not count. */
  async get(): Promise<void> {
    if (!this.pilot) return;
    const mine = ++this.asked;
    this.step = "waits";
    let found: Plan | string;
    try {
      found = read(await this.desk.ask(this.pilot));
    } catch {
      found = "No answer from SimBrief. Is this computer online?";
    }
    if (mine !== this.asked) return;
    if (typeof found === "string") [this.step, this.why] = ["failed", found];
    else {
      [this.step, this.plan] = ["plan", found];
      this.desk.keep(this.pilot);                                 // a number that SimBrief knows
    }
  }

  view(now: Now): Node {
    const body = this.step === "plan" ? found(this.plan!, now) : this.step === "number" ? keys(this.pilot)
      : [h("p", {}, this.step === "waits" ? "Asking SimBrief for the latest plan\u2026" : this.why),
        this.step === "failed" && h("div", { class: "quick" }, chip("Try again", "get"), OTHER)];
    return h("div", { class: "goods brief" },
      h("div", { class: "head" }, h("h3", {}, "Load from SimBrief"), chip("Close", "close")), body);
  }
}

const chip = (name: string, id: string, may = true): Node => h("div", { class: "chip" + (may ? "" : " off"),
  role: "button", "aria-disabled": String(!may), "data-press": may && "brief-" + id }, name);
const OTHER = chip("Other Pilot ID", "number");

function keys(pilot: string): readonly Node[] {
  const key = (name: string, id = name, look = "") => h("div", { class: "key" + look, role: "button",
    "aria-disabled": String(!id), "data-press": id && "brief-" + id }, name);
  return [
    h("p", {}, "Your SimBrief Pilot ID. It stands in SimBrief's account settings, and is kept on this computer."),
    h("div", { class: "number" }, pilot || "\u2013"),
    h("div", { class: "keys" }, ["1", "2", "3", "4", "5", "6", "7", "8", "9"].map(name => key(name)),
      key("Delete", "back"), key("0"), key("Get plan", pilot && "get", pilot ? " go" : " off"))];
}

/** What stands out before the plan is loaded: that it does not fit, or that it reckons with another aircraft. */
function doubt(plan: Plan, now: Now): string {
  const apart = plan.dry ? dryWith(plan, now) - plan.dry : 0;
  return unfit(plan, now) || (Math.abs(apart) <= APART ? "" : `Without fuel this aircraft is ${said(Math.abs(apart))} `
    + `${apart > 0 ? "heavier" : "lighter"} than in the plan. Check the empty weight in SimBrief.`);
}

function found(plan: Plan, now: Now): readonly (Node | false)[] {
  const line = (name: string, value: string) =>
    h("div", { class: "sum" }, h("span", { class: "grow" }, name), h("span", {}, value));
  const word = doubt(plan, now), made = new Date(plan.made * 1000).toISOString().slice(0, 16).replace("T", " ");
  return [line(plan.flight || "Flight", `${plan.from || "?"} to ${plan.to || "?"}`),
    line("Made", plan.made ? made + " UTC" : "?"), line("Planned for the type", plan.type || "?"),
    line("Passengers", String(plan.people)), line("Baggage and freight", said(plan.cargo)),
    line("Fuel", said(plan.fuel)), word !== "" && h("div", { class: "verdict fault" }, word),
    h("div", { class: "quick" }, chip("Load it", "load", !unfit(plan, now) && parked(now)), chip("Get again", "get"),
      OTHER)];
}
