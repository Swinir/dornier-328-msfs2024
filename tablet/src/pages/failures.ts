/** What breaks: a part now or at a moment of the flight, or parts by chance. The app only sets L:DO328_FAIL_...; the
 * systems (systems/sim/src/failures.rs) let a plan come at its moment and roll the dice. */
import { h, type Node } from "../kit/tree.ts";
import type { Now } from "../kit/scheme.ts";
import { FAULTS, faultsOf, GROUPS, type Group, type Row } from "./failure_list.ts";
import type { Order } from "./ground.ts";

/** Failures in an hour in the air by chance. Without "L:". The simulator stores it for the next flights. */
export const RATE = "DO328_FAIL_RATE";

/** What a tap on a part sets, as failures.rs reads it: 2 may go away with the reset of the handbook. */
export const MOMENTS = [
  { value: 2, name: "Now", waits: "" },
  { value: 3, name: "In 5 min", waits: "in 5 min" },
  { value: 4, name: "Take-off, 90 kt", waits: "at 90 kt" },
  { value: 5, name: "1,000 ft", waits: "at 1,000 ft" },
  { value: 6, name: "10,000 ft", waits: "at 10,000 ft" },
] as const;
const RATES = [[0, "Off"], [0.1, "1 in 10 h"], [1, "1 an hour"], [5, "5 an hour"]] as const;

/** What is chosen on the page. */
export interface Choice { readonly group: string; readonly moment: number }
export const FIRST: Choice = { group: GROUPS[0].id, moment: 0 };

const value = (now: Now, fault: string): number => Math.round(now("FAIL_" + fault));
const broken = (now: Now, fault: string): boolean => [1, 2].includes(value(now, fault));
const set = (fault: string, to: number): Order => ({ variable: "L:DO328_FAIL_" + fault, unit: "number", value: to });

/** Takes a tap: what is chosen after it, and what the simulator is to be told. */
export function pick(name: string, now: Now, choice: Choice): [Choice, readonly Order[]] {
  const [, kind, what] = /^fail-(\w+?)-(\w+)$/.exec(name) ?? [];
  if (kind === "group") return [{ ...choice, group: what }, []];
  if (kind === "when") return [{ ...choice, moment: Number(what) }, []];
  if (kind === "rate") return [choice, [{ variable: "L:" + RATE, unit: "number", value: RATES[Number(what)][0] }]];
  if (kind === "all") return [choice, FAULTS.filter(fault => value(now, fault)).map(fault => set(fault, 0))];
  if (kind === "part") return [choice, [set(what, value(now, what) ? 0 : MOMENTS[choice.moment].value)]];
  return [choice, []];
}

const chip = (name: string, press: string, chosen: boolean, mark?: Node | false): Node =>
  h("div", { class: "chip" + (chosen ? " chosen" : ""), role: "button", "aria-pressed": String(chosen),
    "data-press": press }, name, mark);

function part(word: string, fault: string, now: Now): Node {
  const is = value(now, fault), fails = broken(now, fault), plan = MOMENTS.find(one => one.waits && one.value === is);
  return h("div", { class: "part" + (fails ? " fault" : plan ? " waits" : ""), role: "button",
    "aria-pressed": String(is > 0), "data-press": "fail-part-" + fault },
  h("strong", {}, word), h("span", {}, fails ? "failed" : plan ? plan.waits : "works"));
}
const row = (one: Row, now: Now): Node => h("div", { class: "failure" }, h("div", { class: "what" }, one.name),
  one.parts.map(([word, fault]) => part(word, fault, now)));

/** How many of a group have failed, as a mark on its button. */
function count(group: Group, now: Now): Node | false {
  const many = faultsOf(group).filter(fault => broken(now, fault)).length;
  return many > 0 && h("span", { class: "count" }, String(many));
}

export function failures(lying: boolean, now: Now, choice: Choice): Node {
  const group = GROUPS.find(one => one.id === choice.group)!, any = FAULTS.some(fault => value(now, fault) > 0);
  const half = lying ? Math.ceil(group.rows.length / 2) : group.rows.length, rate = now("FAIL_RATE");
  return h("div", { class: "failures" },
    h("div", { class: "chips" }, h("span", { class: "says" }, "A tap fails it"),
      MOMENTS.map((one, i) => chip(one.name, "fail-when-" + i, i === choice.moment))),
    h("div", { class: "chips" }, h("span", { class: "says" }, "By chance"),
      RATES.map(([many, name], i) => chip(name, "fail-rate-" + i, Math.abs(many - rate) < 0.01)),
      h("div", { class: "chip mend" + (any ? "" : " off"), role: "button", "aria-disabled": String(!any),
        "data-press": any && "fail-all-parts" }, "Repair all")),
    h("div", { class: "chips groups" }, GROUPS.map(one =>
      chip(one.name, "fail-group-" + one.id, one === group, count(one, now)))),
    [group.rows.slice(0, half), group.rows.slice(half)].map(rows => rows.length > 0 &&
      h("div", { class: "half" }, rows.map(one => row(one, now)))));
}
