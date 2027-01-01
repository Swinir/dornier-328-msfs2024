/** The page Runway: how much of it a take-off or a landing needs, and the speeds. Weight, height, temperature and wind
 * are those of the aircraft now until the crew sets others. */
import { takeOffTorque } from "../../../avionics/src/kit/torque.ts";
import type { Now } from "../kit/scheme.ts";
import { h, type Node } from "../kit/tree.ts";
import { climbs, type Field, type Flaps, flapless, heaviest, landing, MOST, planned, reference, type Rule, speeds,
  takeOff, TROUBLES } from "../runway.ts";
import { parked } from "./ground.ts";
import { balance, said } from "./load.ts";

/** What the simulator is asked for these names, as GIVEN of ground.ts. */
export const AROUND: Readonly<Record<string, readonly [variable: string, unit: string]>> = {
  AIR_HEIGHT: ["A:PRESSURE ALTITUDE", "feet"],
  AIR_CELSIUS: ["A:AMBIENT TEMPERATURE", "celsius"],
  AIR_WIND: ["A:AMBIENT WIND VELOCITY", "knots"],
  AIR_WIND_FROM: ["A:AMBIENT WIND DIRECTION", "degrees"],
  AIR_HEADING: ["A:PLANE HEADING DEGREES TRUE", "degrees"],
};

type Kind = "takeoff" | "landing";
type What = "weight" | "length" | "height" | "celsius" | "wind" | "slope" | "trouble";
/** One tap's step, and the ends. */
const STEPS: Readonly<Record<What, readonly [step: number, least: number, most: number]>> = {
  weight: [200, 20800, MOST.takeoff], length: [100, 500, 5000], height: [500, 0, 14000], celsius: [2, -46, 50],
  wind: [5, -10, 50], slope: [0.5, -2, 2], trouble: [1, 0, TROUBLES.length - 1],
};
const START: Readonly<Partial<Record<What, number>>> = { length: 2000, slope: 0, trouble: 0 };
const NAMES: Readonly<Record<What, string>> = { weight: "Weight", length: "Runway length", height: "Pressure height",
  celsius: "Temperature", wind: "Wind", slope: "Slope", trouble: "Failure" };
/** The simulator's own small wind over the hills is no reason for a number that jumps. */
const whole = (value: number, step: number): number => Math.round(value / step) * step;

export const metres = (value: number): string => String(Math.round(value)).replace(/\B(?=(\d{3})+$)/g, ",") + " m";

export class Runway {
  private kind: Kind = "takeoff";
  private set: Partial<Record<What, number>> = { ...START };
  private flaps: Flaps = 32;
  private packs = true;
  private wet = false;
  private iced = false;
  private rule: Rule = 60;

  /** Takes a tap; none of them tells the simulator anything. */
  press(name: string, now: Now): void {
    const [, key, sign] = /^run-([a-z]+)([-+\d]*)$/.exec(name) ?? [];
    if (key === "takeoff" || key === "landing") this.kind = key;
    else if (key === "now") this.set = { ...START, length: this.set.length };
    else if (key === "flaps") this.flaps = sign === "20" ? 20 : 32;
    else if (key === "rule") this.rule = sign === "70" ? 70 : 60;
    else if (key === "packs") this.packs = !this.packs;
    else if (key === "wet") this.wet = !this.wet;
    else if (key === "ice") this.iced = !this.iced;
    else if (key in STEPS && sign) {
      const what = key as What, [step, least, most] = STEPS[what], is = this.value(what, now);
      const next = sign === "+" ? Math.floor(is / step + 1e-6) + 1 : Math.ceil(is / step - 1e-6) - 1;
      this.set[what] = Math.min(Math.max(next * step, least), most);
    }
  }

  private value(what: What, now: Now): number {
    const given = this.set[what], [, least, most] = STEPS[what];
    if (given !== undefined) return given;
    const inside = (value: number) => Math.min(Math.max(value, least), most);
    // what the aircraft has is never made to look better than it is: too heavy and too much wind from behind are said
    // in flight the air around the aircraft says nothing about the runway
    const here = parked(now), height = here ? now("AIR_HEIGHT") : 0;
    if (what === "weight") return Math.max(balance(now).full.weight, least);
    if (what === "height") return inside(whole(height, 100));
    if (what === "celsius") return inside(here ? Math.round(now("AIR_CELSIUS")) : 15);
    const ahead = now("AIR_WIND") * Math.cos((now("AIR_WIND_FROM") - now("AIR_HEADING")) * Math.PI / 180);
    return what === "wind" && here ? Math.min(whole(ahead, 1), most) : 0;
  }

  private field(now: Now): Field {
    return { length: this.value("length", now), height: this.value("height", now), celsius: this.value("celsius", now),
      wind: this.value("wind", now), slope: this.value("slope", now), wet: this.wet };
  }

  private word(what: What, now: Now): string {
    const value = this.value(what, now);
    if (what === "weight") return said(value);
    if (what === "length") return metres(value);
    if (what === "height") return Math.round(value) + " ft";
    if (what === "celsius") return value + " \u00b0C";
    if (what === "wind") return value === 0 ? "None" : `${Math.abs(value)} kt ${value > 0 ? "ahead" : "behind"}`;
    if (what === "slope") return value === 0 ? "Level" : `${Math.abs(value)} % ${value > 0 ? "up" : "down"}`;
    return TROUBLES[value].name;
  }

  private row(what: What, now: Now): Node {
    const [, least, most] = STEPS[what], is = this.value(what, now);
    const button = (sign: string, may: boolean) => h("div", { class: "step" + (may ? "" : " off"), role: "button",
      "aria-disabled": String(!may), "data-press": may && `run-${what}${sign}` }, sign === "+" ? "+" : "\u2212");
    return h("div", { class: "loaded wide" }, h("div", { class: "what" }, NAMES[what]), button("-", is > least),
      h("div", { class: "value" }, this.word(what, now)), button("+", is < most));
  }

  view(now: Now): Node {
    const flying = this.kind === "takeoff", field = this.field(now), weight = this.value("weight", now);
    const rows: readonly What[] = ["weight", "length", "height", "celsius", "wind", "slope"];
    return h("div", { class: "load runway" },
      h("div", { class: "goods" },
        h("div", { class: "head" }, h("div", { class: "quick" }, chip("Take-off", "takeoff", flying),
          chip("Landing", "landing", !flying)), h("h3", {}), chip("As it is now", "now")),
        rows.filter(what => flying || what !== "celsius").map(what => this.row(what, now)),
        !flying && this.row("trouble", now),
        h("div", { class: "head" }, h("h3", {}, flying ? "Flaps 12" : "Flaps"), h("div", { class: "quick" },
          flying ? chip("Packs on", "packs", this.packs)
          : [chip("20", "flaps20", this.flaps === 20), chip("32", "flaps32", this.flaps === 32),
            chip("Wet", "wet", this.wet), chip("Ice", "ice", this.iced)]))),
      h("div", { class: "result" }, flying ? this.leaving(weight, field) : this.coming(weight, field)));
  }

  private leaving(weight: number, field: Field): readonly Node[] {
    const { v1, vr, v2, vsec } = speeds(weight), needs = takeOff(weight, field, this.packs);
    const most = heaviest(field, this.packs), climb = climbs(field, this.packs), bad: string[] = [...blown(field)];
    if (weight > MOST.takeoff + 0.5) bad.push(`${said(weight - MOST.takeoff)} over the take-off weight.`);
    if (needs > field.length) bad.push(`The runway is ${metres(needs - field.length)} too short.`);
    if (weight > climb + 0.5) bad.push(`${said(weight - climb)} too heavy to climb on one engine.`);
    return [big([["V1", v1], ["VR", vr], ["V2", v2]]),
      line("One engine, best climb (VSEC)", vsec + " kt"),
      line("Back to land, flaps 20", reference(weight, 20) + " kt"),
      line("Torque", takeOffTorque(field.height, field.celsius, this.packs).toFixed(1) + " %"),
      bar(needs, field.length), line("Needs", metres(needs), needs > field.length),
      line("Most for this runway", most ? said(most) : "Too short"),
      line("Most to climb on one engine", said(climb), weight > climb + 0.5),
      verdict(bad, `${metres(field.length - needs)} to spare.`), ABOUT];
  }

  private coming(weight: number, field: Field): readonly (Node | false)[] {
    const trouble = TROUBLES[this.value("trouble", () => 0)], times = trouble.times[this.flaps];
    const bad: string[] = [...blown(field)];
    if (!times) {
      return [verdict([`With "${trouble.name.toLowerCase()}" the handbook lands with flaps 20.`], "")];
    }
    const speed = Math.max(reference(weight, this.flaps) + trouble.more, trouble.least ?? 0);
    const best = landing(weight, field, this.flaps, this.iced) * times, plan = planned(best, field.wet, this.rule);
    if (weight > MOST.landing) bad.push(`${said(weight - MOST.landing)} over the landing weight.`);
    if (best * (field.wet ? 1.15 : 1) > field.length) bad.push("The runway is too short.");
    else if (plan > field.length) bad.push(`${metres(plan - field.length)} short of the margin.`);
    return [big([[trouble.more || trouble.least ? "Speed" : "VREF", speed], ["Flapless", flapless(weight)]]),
      this.iced && line("Ice", "Fly faster: see the flight manual", true),
      bar(best, field.length, plan), line("At best, dry", metres(best)), line("With the margin", metres(plan),
        plan > field.length),
      h("div", { class: "head" }, h("h3", {}, "May use of the runway"), h("div", { class: "quick" },
        chip("60 %", "rule60", this.rule === 60), chip("70 %", "rule70", this.rule === 70))),
      verdict(bad, `${metres(field.length - plan)} to spare.`), CHART];
  }
}

/** Knots from behind that the aircraft may take off and land with: operating manual volume 1, PDF page 66. */
const TAILWIND = 10;
const blown = ({ wind }: Field): string[] =>
  wind < -TAILWIND ? [`${TAILWIND} kt behind is the most to take off or land with.`] : [];
const ABOUT = h("p", {}, "For the simulator only. Take-off figures are estimates.");
const CHART = h("p", {}, "For the simulator only. Both engines in full reverse, no ground spoilers.");
const chip = (name: string, id: string, chosen = false): Node => h("div", { class: "chip" + (chosen ? " chosen" : ""),
  role: "button", "aria-pressed": String(chosen), "data-press": "run-" + id }, name);
const line = (name: string, value: string, fault = false): Node =>
  h("div", { class: "sum" + (fault ? " fault" : "") }, h("span", { class: "grow" }, name), h("span", {}, value));
const big = (all: readonly (readonly [string, number])[]): Node => h("div", { class: "speeds" },
  all.map(([name, value]) => h("div", {}, h("span", {}, name), h("strong", {}, String(value)))));
const verdict = (bad: readonly string[], good: string): Node => h("div",
  { class: "verdict" + (bad.length ? " fault" : "") }, bad.length ? bad.map(text => h("div", {}, text)) : good);
/** The runway from the side of its length, with what is used of it, and up to where the margin goes. */
function bar(used: number, length: number, margin = used): Node {
  const all = Math.max(length, margin), part = (value: number) => (100 * value / all).toFixed(1) + "%";
  return h("div", { class: "strip" }, h("div", { class: "length", style: `width:${part(length)}` }),
    h("div", { class: "margin" + (margin > length ? " fault" : ""), style: `width:${part(margin)}` }),
    h("div", { class: "used" + (used > length ? " fault" : ""), style: `width:${part(used)}` }));
}
