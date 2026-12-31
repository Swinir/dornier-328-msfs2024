/** The load sheet: passengers, baggage and fuel, and where they bring the weight and the centre of gravity. What stands
 * here is what the simulator has on board now; a tap tells it another load. */
import type { Now } from "../kit/scheme.ts";
import { h, type Node } from "../kit/tree.ts";
import type { Plan } from "../simbrief.ts";
import { type Order, parked } from "./ground.ts";
import { envelope } from "./load_picture.ts";
import FIGURES from "./loading.json" with { type: "json" };

interface Station { readonly station: number; readonly name: string; readonly arm: number; readonly seats?: number;
  readonly most?: number }
const STATIONS: readonly Station[] = FIGURES.stations, { tanks: TANKS, limits: LIMITS, passenger: EACH } = FIGURES;
const ROWS = STATIONS.filter(({ seats }) => seats), HOLDS = STATIONS.filter(({ most }) => most);
const SEATS = ROWS.reduce((sum, { seats }) => sum + seats!, 0);
/** Pounds of one tap on a hold, and on the fuel. */
const BAGS = 100, FUEL = 500;
/** Pounds a gallon, when the simulator does not say. */
const DENSITY = 6.7;
/** Fuel enters each wing's feeder, then its outer and its inner tank, as systems/core/src/fuel/refuel.rs has it. */
const FILLS = ["Feeder", "Outer", "Inner"];

/** What the simulator is asked for these names, as GIVEN of ground.ts. */
export const LOADED: Readonly<Record<string, readonly [variable: string, unit: string]>> = {
  LOAD_DENSITY: ["A:FUEL WEIGHT PER GALLON", "pounds"],
  ...named(STATIONS.map(({ station: n }) => ["LOAD_" + n, "A:PAYLOAD STATION WEIGHT:" + n, "pounds"])),
  ...named(TANKS.map(({ tank: n }) => ["LOAD_TANK_" + n, "A:FUELSYSTEM TANK QUANTITY:" + n, "gallons"])),
};
function named(rows: readonly (readonly string[])[]): Record<string, readonly [string, string]> {
  const all: Record<string, readonly [string, string]> = {};
  for (const [name, variable, unit] of rows) all[name] = [variable, unit];
  return all;
}

const density = (now: Now): number => now("LOAD_DENSITY") || DENSITY;
const on = (now: Now, { station }: Station): number => now("LOAD_" + station);
const sitting = (now: Now, row: Station): number => Math.round(on(now, row) / EACH);
export const fuel = (now: Now): number =>
  TANKS.reduce((sum, { tank }) => sum + now("LOAD_TANK_" + tank), 0) * density(now);
const mostFuel = (now: Now): number => TANKS.reduce((sum, { gallons }) => sum + gallons, 0) * density(now);

/** A weight and how far back it balances, in percent of the wing's mean chord. */
export interface Balance { readonly weight: number; readonly at: number }
/** The aircraft without its fuel, and with it. */
export function balance(now: Now): { dry: Balance; full: Balance } {
  const items = [[FIGURES.empty, FIGURES.empty_arm], ...STATIONS.map(one => [on(now, one), one.arm])];
  const all = [...items, ...TANKS.map(({ tank, arm }) => [now("LOAD_TANK_" + tank) * density(now), arm])];
  const of = (parts: readonly (readonly number[])[]): Balance => {
    const weight = parts.reduce((sum, [pounds]) => sum + pounds, 0);
    const arm = parts.reduce((sum, [pounds, back]) => sum + pounds * back, 0) / weight;
    return { weight, at: 100 * (arm - FIGURES.chord_from) / FIGURES.chord };
  };
  return { dry: of(items), full: of(all) };
}
/** The most forward centre of gravity for take-off and landing at a weight: straight lines between the corners. */
export function forward(weight: number): number {
  const corners = FIGURES.forward, i = corners.findIndex(([pounds]) => pounds >= weight);
  if (i < 1) return corners[i < 0 ? corners.length - 1 : 0][1];
  const [[light, low], [heavy, high]] = [corners[i - 1], corners[i]];
  return low + (high - low) * (weight - light) / (heavy - light);
}

export const said = (pounds: number): string => String(Math.round(pounds)).replace(/\B(?=(\d{3})+$)/g, ",") + " lb";
/** What is wrong with the load, in words. */
export function wrong(now: Now): readonly string[] {
  const { dry, full } = balance(now), found: string[] = [];
  const over = (is: number, most: number, what: string) => {
    if (is > most + 0.5) found.push(`${said(is - most)} over the ${what}`);
  };
  over(dry.weight, LIMITS.zero_fuel, "zero fuel weight");
  over(full.weight, LIMITS.takeoff, "take-off weight");
  HOLDS.forEach(hold => over(on(now, hold), hold.most!, `limit of the ${hold.name.toLowerCase()}`));
  if (full.weight < LIMITS.least) found.push(`${said(LIMITS.least - full.weight)} under the least weight for flight`);
  for (const [one, when] of [[dry, "without fuel"], [full, "with fuel"]] as const) {
    if (one.at < forward(one.weight)) found.push("Too heavy in front " + when);
    if (one.at > FIGURES.aft) found.push("Too heavy behind " + when);
  }
  return found;
}

/** So many passengers, spread evenly over the cabin so that the aircraft stays in balance. */
export function seated(count: number): readonly number[] {
  const seats = ROWS.map(row => row.seats!), all = seats.map(many => Math.floor(many * count / SEATS));
  const rest = () => count - all.reduce((sum, many) => sum + many, 0);
  // the middle rows first: they move the centre of gravity least
  for (const i of [2, 1, 3, 0, 4]) while (rest() > 0 && all[i] < seats[i]) all[i]++;
  return all;
}
/** Gallons in each tank for so many pounds, the same in both wings. */
export function filled(pounds: number, now: Now): readonly number[] {
  let rest = Math.min(Math.max(pounds, 0), mostFuel(now)) / density(now) / 2;
  const each: Record<string, number> = {};
  for (const kind of FILLS) {
    each[kind] = Math.min(rest, TANKS.find(({ name }) => name === "Left" + kind)!.gallons);
    rest -= each[kind];
  }
  return TANKS.map(({ name }) => each[name.replace(/^(Left|Right)/, "")]);
}

const weigh = ({ station }: Station, value: number): Order =>
  ({ variable: "A:PAYLOAD STATION WEIGHT:" + station, unit: "pounds", value: Math.max(value, 0) });
const seat = (count: number): readonly Order[] => seated(count).map((many, i) => weigh(ROWS[i], many * EACH));
const pump = (pounds: number, now: Now): readonly Order[] => filled(pounds, now).map((value, i) =>
  ({ variable: "A:FUELSYSTEM TANK QUANTITY:" + TANKS[i].tank, unit: "gallons", value }));

/** The orders behind a tap. Only a parked aircraft is loaded. */
export function load(name: string, now: Now): readonly Order[] {
  const [, kind, what] = /^load-([a-z]+)([-+\d]*)$/.exec(name) ?? [];
  if (!kind || !parked(now)) return [];
  if (kind === "all") return seat(Math.round(SEATS * Number(what) / 2));
  if (kind === "fuel") return pump(mostFuel(now) * Number(what) / 4, now);
  const more = what[0] === "+" ? 1 : -1, one = STATIONS.find(({ station }) => station === Number(what.slice(1)));
  if (kind === "tank") return pump(Math.round(fuel(now) / FUEL + more) * FUEL, now);
  if (kind !== "station" || !one) return [];
  return [one.seats ? weigh(one, Math.min(sitting(now, one) + more, one.seats) * EACH)
    : weigh(one, Math.min(Math.round(on(now, one) / BAGS + more) * BAGS, one.most!))];
}

const CABIN = HOLDS.reduce((sum, { most }) => sum + most!, 0);
/** Why a flight plan's load does not go into this aircraft; empty if it does. */
export function unfit({ people, cargo, fuel }: Plan, now: Now): string {
  if (people > SEATS) return `${people} passengers are too many: there are ${SEATS} seats.`;
  if (cargo > CABIN + 0.5) return `The baggage is ${said(cargo - CABIN)} more than both parts may hold.`;
  const most = mostFuel(now);
  return fuel > most + 1 ? `The fuel is ${said(fuel - most)} more than the tanks hold.` : "";
}
/** The orders that load a flight plan: baggage in the front part first. */
export function carry(plan: Plan, now: Now): readonly Order[] {
  let rest = plan.cargo;
  const bags = HOLDS.map(hold => {
    const here = Math.min(rest, hold.most!);
    rest -= here;
    return weigh(hold, here);
  });
  return [...seat(Math.min(plan.people, SEATS)), ...bags, ...pump(plan.fuel, now)];
}
/** Pounds of this aircraft without its fuel, with the flight plan's load. */
export function dryWith(plan: Plan, now: Now): number {
  const loaded: Record<string, number> = {};
  for (const { variable, value } of carry(plan, now)) loaded[variable.replace(/^.*WEIGHT:/, "LOAD_")] = value;
  return balance(name => loaded[name] ?? now(name)).dry.weight;
}

function row(name: string, value: string, id: string, may: readonly [less: boolean, more: boolean]): Node {
  const button = (sign: string, allowed: boolean) => h("div", { class: "step" + (allowed ? "" : " off"),
    role: "button", "aria-disabled": String(!allowed), "data-press": allowed && `load-${id.replace("*", sign)}` },
  sign === "+" ? "+" : "\u2212");
  return h("div", { class: "loaded" }, h("div", { class: "what" }, name), button("-", may[0]),
    h("div", { class: "value" }, value), button("+", may[1]));
}
/** Buttons for a whole load; each asks for its number. */
const quick = (names: readonly string[], id: string, free: boolean, first: number): Node => h("div", { class: "quick" },
  names.map((name, i) => h("div", { class: "chip" + (free ? "" : " off"), role: "button",
    "aria-disabled": String(!free), "data-press": free && `load-${id}${i + first}` }, name)));

/** `instead`: what stands in place of the load, for the flight plan. */
export function sheet(lying: boolean, now: Now, instead?: Node): Node {
  const free = parked(now), { dry, full } = balance(now), bad = wrong(now), kerosene = fuel(now);
  const people = ROWS.reduce((sum, one) => sum + sitting(now, one), 0);
  const line = (name: string, is: string, most: string, fault: boolean) =>
    h("div", { class: "sum" + (fault ? " fault" : "") }, h("span", { class: "grow" }, name), h("span", {}, is),
      h("span", { class: "most" }, most));
  const land = full.weight - LIMITS.landing;
  return h("div", { class: "load" },
    instead ?? h("div", { class: "goods" },
      h("div", { class: "head" }, h("h3", {}, `Passengers: ${people} of ${SEATS}`),
        quick(["None", "Half", "Full"], "all", free, 0)),
      ROWS.map(one => row(one.name, `${sitting(now, one)} of ${one.seats}`, "station*" + one.station,
        [free && sitting(now, one) > 0, free && sitting(now, one) < one.seats!])),
      h("div", { class: "head" }, h("h3", {}, "Baggage")),
      HOLDS.map(one => row(one.name.replace(" baggage", " part"), said(on(now, one)), "station*" + one.station,
        [free && on(now, one) > 0, free && on(now, one) < one.most!])),
      h("div", { class: "head" }, h("h3", {}, "Fuel"), quick(["\u00bc", "\u00bd", "\u00be", "Full"], "fuel", free, 1)),
      row("Both wings", said(kerosene), "tank*", [free && kerosene > 0, free && kerosene < mostFuel(now) - 1])),
    h("div", { class: "result" }, envelope(dry, full, lying ? 330 : 290),
      line("Without fuel", said(dry.weight), "of " + said(LIMITS.zero_fuel), dry.weight > LIMITS.zero_fuel),
      line("Take-off", said(full.weight), "of " + said(LIMITS.takeoff), full.weight > LIMITS.takeoff),
      line("Balance", `${full.at.toFixed(1)} %`, `${forward(full.weight).toFixed(1)} to ${FIGURES.aft} %`,
        full.at < forward(full.weight) || full.at > FIGURES.aft),
      h("div", { class: "verdict" + (bad.length ? " fault" : "") },
        bad.length ? bad.slice(0, 5).map(text => h("div", {}, text))
        : land > 0 ? `Inside the limits. Burn ${said(land)} before landing.` : "Inside the limits."),
      !free && h("p", {}, "Loading needs a parked aircraft."),
      !instead && h("div", { class: "chip wide", role: "button", "data-press": "brief-open" }, "Load from SimBrief")));
}
