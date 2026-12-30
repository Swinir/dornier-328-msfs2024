/** The page of the probe, issue 16, task 1: orders for systems/sim/src/probe.rs, and what it measured. It is not to be
 * merged. Nose up and right bank are positive. */
import type { Now } from "../kit/scheme.ts";
import { h, type Node } from "../kit/tree.ts";
import type { Order } from "./ground.ts";

/** What the simulator is asked for these names, and in which unit. */
export const SEEN: Readonly<Record<string, readonly [variable: string, unit: string]>> = {
  SEEN_PITCH: ["A:PLANE PITCH DEGREES", "degrees"],
  SEEN_BANK: ["A:PLANE BANK DEGREES", "degrees"],
  SEEN_PITCH_REF: ["A:AUTOPILOT PITCH HOLD REF", "degrees"],
  SEEN_BANK_REF: ["A:AUTOPILOT BANK HOLD REF", "degrees"],
  SEEN_MASTER: ["A:AUTOPILOT MASTER", "bool"],
  SEEN_PITCH_HOLD: ["A:AUTOPILOT PITCH HOLD", "bool"],
  SEEN_BANK_HOLD: ["A:AUTOPILOT BANK HOLD", "bool"],
  SEEN_LEVELER: ["A:AUTOPILOT WING LEVELER", "bool"],
  SEEN_TRIM: ["A:ELEVATOR TRIM POSITION", "degrees"],
  SEEN_ELEVATOR: ["A:ELEVATOR POSITION", "percent"],
  SEEN_AILERON: ["A:AILERON POSITION", "percent"],
  SEEN_YOKE_Y: ["A:YOKE Y POSITION", "percent"],
  SEEN_YOKE_X: ["A:YOKE X POSITION", "percent"],
  SEEN_RATE: ["A:SIMULATION RATE", "number"],
  SEEN_SPEED: ["A:AIRSPEED INDICATED", "knots"],
  SEEN_HEIGHT: ["A:INDICATED ALTITUDE", "feet"],
};
/** The simulator's key events that the tablet listens for: keys.ts counts them under KEY_ and the name. */
export const KEYS = ["AP_MASTER", "AUTOPILOT_ON", "AUTOPILOT_OFF", "AUTOPILOT_DISENGAGE_TOGGLE",
  "AUTO_THROTTLE_TO_GA"] as const;

export const WAYS = ["Off", "1 Variables", "2 Event", "3 Holds", "4 Managed"] as const;
/** By the numbers of `End` in probe.rs. */
export const ENDS = ["Off", "Autopilot did not come on", "Somebody else took it off",
  "Let go: beyond 25\u00b0 or 45\u00b0", "Only in the air"] as const;
const PITCHES = [-3, 0, 5, 8], BANKS = [-20, 0, 20, 30];

const signed = (value: number, digits = 1): string => {
  const text = value.toFixed(digits);
  return Number(text) === 0 ? text.replace("-", "") : value > 0 ? "+" + text : text.replace("-", "\u2212");
};
const own = (name: string, value: number): Order => ({ variable: "L:DO328_PROBE_" + name, unit: "number", value });

/** The order behind a button, or nothing when it is none of this page or not allowed now. */
export function probeOrder(name: string, now: Now): Order | undefined {
  const [, what, value] = /^probe-(\w+)-(-?\d+)$/.exec(name) ?? [], number = Number(value), runs = now("PROBE_WAY") > 0;
  if (what === "way") return number === 0 || !runs ? own("WAY", number) : undefined;
  if (what === "turn_pitch" || what === "turn_bank") return own(what.toUpperCase(), number);
  if (!runs) return undefined;
  if (what === "pitch" || what === "bank") return own(what.toUpperCase(), number);
  return what === "trim" ? own("TRIM", now("PROBE_TRIM") + number) : undefined;
}

const HEADS = ["Asked", "Is", "Sim\u2019s ref", "There after", "Beyond", "Swing"];
/** One angle as the probe measured it. The simulator's signs are turned round. */
export function angle(name: "PITCH" | "BANK", now: Now): readonly string[] {
  const read = (what: string) => now(`PROBE_${name}_${what}`), there = read("REACHED");
  return [signed(now("PROBE_" + name)), signed(-now("SEEN_" + name)), signed(-now(`SEEN_${name}_REF`)),
    there < 0 ? `not in ${read("GONE").toFixed(0)} s` : there.toFixed(1) + " s", read("OVER").toFixed(1),
    read("SWING").toFixed(1)];
}

/** A try as it stood when the next order was given, or nothing if there was none. */
export function tried(now: Now): readonly string[] | undefined {
  if (Math.max(now("PROBE_PITCH_GONE"), now("PROBE_BANK_GONE")) < 1) return undefined;
  const way = now("PROBE_WAY"), pick = (name: "PITCH" | "BANK") => angle(name, now).filter((_, i) => i !== 2);
  return [way ? WAYS[way] ?? "?" : ENDS[now("PROBE_END")] ?? "?", pick("PITCH").join(" | "), pick("BANK").join(" | "),
    `${now("PROBE_SLOWEST").toFixed(0)}/s, \u00d7${now("SEEN_RATE")}`];
}

const table = (heads: readonly string[], rows: readonly (readonly string[])[], kind = ""): Node =>
  h("table", { class: kind }, h("tr", {}, heads.map(one => h("th", {}, one))),
    rows.map(row => h("tr", {}, row.map(one => h("td", {}, one)))));

function facts(now: Now): readonly (readonly [string, string])[] {
  const yes = (name: string) => now(name) > 0.5 ? "on" : "off", percent = (name: string) => signed(now(name), 0) + "%";
  const heard = now("KEY_HEARD") > 0
    ? KEYS.map(key => [key, now("KEY_" + key)] as const).filter(([, times]) => times)
      .map(([key, times]) => `${key} \u00d7${times}`).join(", ") || "none yet" : "the tablet cannot listen";
  return [
    ["Sim\u2019s autopilot", `${yes("SEEN_MASTER")}; pitch hold ${yes("SEEN_PITCH_HOLD")}, bank hold ${
      yes("SEEN_BANK_HOLD")}, wing leveler ${yes("SEEN_LEVELER")}`],
    ["Switched by others", now("PROBE_OTHERS").toFixed(0) + " times"],
    ["Keys heard", heard],
    ["Trim", `${signed(now("SEEN_TRIM"), 2)}\u00b0, away from ours by ${signed(now("PROBE_TRIM_AWAY"), 2)}\u00b0`],
    ["Yoke", `pitch ${percent("SEEN_YOKE_Y")}, roll ${percent("SEEN_YOKE_X")}`],
    ["Surfaces", `elevator ${percent("SEEN_ELEVATOR")}, aileron ${percent("SEEN_AILERON")}`],
    ["Pictures a second", `${now("PROBE_PICTURES").toFixed(0)}, slowest ${now("PROBE_SLOWEST").toFixed(0)}; time ${
      "\u00d7" + now("SEEN_RATE")}`],
    ["Flight", `${now("SEEN_SPEED").toFixed(0)} kt, ${now("SEEN_HEIGHT").toFixed(0)} ft`],
  ];
}

export function probe(now: Now, tries: readonly (readonly string[])[]): Node {
  const way = now("PROBE_WAY");
  const button = (name: string, text: string, chosen = false) => {
    const may = probeOrder(name, now) !== undefined;
    return h("div", { class: "do" + (may ? "" : " off") + (chosen ? " now" : ""), role: "button",
      "aria-disabled": String(!may), "data-press": may && name }, text);
  };
  const row = (name: string, ...buttons: Node[]) => h("div", { class: "thing" }, h("div", { class: "what" },
    h("strong", {}, name)), buttons);
  const targets = (what: "pitch" | "bank", values: readonly number[]) => values.map(value => button(
    `probe-${what}-${value}`, signed(value, 0) + "\u00b0",
    way > 0 && Math.abs(now("PROBE_" + what.toUpperCase()) - value) < 0.01));
  const turn = (what: "pitch" | "bank") => {
    const turned = now("PROBE_TURN_" + what.toUpperCase()) > 0;
    return button(`probe-turn_${what}-${turned ? 0 : 1}`, `${what === "pitch" ? "Pitch" : "Bank"} ${
      turned ? "turned" : "as is"}`, turned);
  };
  return h("div", { class: "probe" },
    h("div", { class: "orders" },
      row("Steer", ...[1, 2].map(one => button("probe-way-" + one, WAYS[one], one === way))),
      row("", ...[3, 4].map(one => button("probe-way-" + one, WAYS[one], one === way))),
      row("", button("probe-way-0", "Let go")),
      row("Pitch", ...targets("pitch", PITCHES)), row("Bank", ...targets("bank", BANKS)),
      row("Trim", button("probe-trim--1", "\u22121\u00b0"), button("probe-trim-1", "+1\u00b0")),
      row("Sign", turn("pitch"), turn("bank"))),
    h("div", { class: "measured" },
      h("h3", {}, way > 0 ? "Steers: " + (WAYS[way] ?? "?") : ENDS[now("PROBE_END")] ?? "?"),
      table(["", ...HEADS], [["Pitch", ...angle("PITCH", now)], ["Bank", ...angle("BANK", now)]], "angles"),
      table(["", ""], facts(now), "facts"),
      h("h3", {}, "Tries before"),
      table(["", "Pitch", "Bank", "Pictures"], tries, "tries")));
}
