/** Doors and vehicles of the parked aircraft. The states are the simulator's own, not our systems'; a tap gives the
 * simulator an order. No jetway and no steps: the real aircraft's passenger door has its own stairs. */
import { mark } from "../kit/draw.ts";
import type { Now, Power } from "../kit/scheme.ts";
import { h, type Node } from "../kit/tree.ts";
import { plan } from "./ground_plan.ts";

/** What the simulator is asked for these names, and in which unit. `now` takes them like our own variables. */
export const GIVEN: Readonly<Record<string, readonly [variable: string, unit: string]>> = {
  GROUND_DOOR_0: ["A:INTERACTIVE POINT OPEN:0", "percent"],
  GROUND_DOOR_GOAL_0: ["A:INTERACTIVE POINT GOAL:0", "percent"],
  GROUND_DOOR_1: ["A:INTERACTIVE POINT OPEN:1", "percent"],
  GROUND_DOOR_GOAL_1: ["A:INTERACTIVE POINT GOAL:1", "percent"],
  GROUND_DOOR_2: ["A:INTERACTIVE POINT OPEN:2", "percent"],
  GROUND_DOOR_GOAL_2: ["A:INTERACTIVE POINT GOAL:2", "percent"],
  GROUND_POWER_THERE: ["A:EXTERNAL POWER AVAILABLE:1", "bool"],
  GROUND_POWER_ON: ["A:EXTERNAL POWER ON:1", "bool"],
  GROUND_TUG_THERE: ["A:PUSHBACK AVAILABLE", "bool"],
  GROUND_TUG_ATTACHED: ["A:PUSHBACK ATTACHED", "bool"],
  GROUND_STANDS: ["A:SIM ON GROUND", "bool"],
  GROUND_SPEED: ["A:GROUND VELOCITY", "knots"],
  GROUND_BRAKE: ["A:BRAKE PARKING POSITION", "bool"],
  GROUND_ENGINE_1: ["A:GENERAL ENG COMBUSTION:1", "bool"],
  GROUND_ENGINE_2: ["A:GENERAL ENG COMBUSTION:2", "bool"],
  GROUND_TIME: ["E:SIMULATION TIME", "seconds"],
};

/** Something the simulator is told: a variable or event, and its value. */
export interface Order { readonly variable: string; readonly unit: string; readonly value: number }
export interface State { readonly power: Power; readonly word: string }
interface Thing {
  readonly id: string;
  readonly name: string;
  readonly about: string;
  readonly state: (now: Now) => State;
  readonly button: (now: Now) => string;
  readonly order: (now: Now) => Order;
}
/** What was called, and when. The simulator does not say where its vehicles are, so this fades after two minutes. */
export type Called = Readonly<Record<string, number>>;
const FADES = 120;
/** Knots under which the aircraft counts as standing. */
const STILL = 1;

export const parked = (now: Now): boolean => now("GROUND_STANDS") > 0 && now("GROUND_SPEED") < STILL;

function door(n: number, name: string, about: string): Thing {
  const open = (now: Now) => now(`GROUND_DOOR_${n}`), goal = (now: Now) => now(`GROUND_DOOR_GOAL_${n}`) > 50;
  return { id: "door" + n, name, about, button: now => goal(now) ? "Close" : "Open",
    state: now => goal(now) ? open(now) > 99 ? { power: "live", word: "Open" } : { power: "ready", word: "Opening" }
      : open(now) < 1 ? { power: "dead", word: "Shut" } : { power: "ready", word: "Closing" },
    order: now => ({ variable: `A:INTERACTIVE POINT GOAL:${n}`, unit: "percent", value: goal(now) ? 0 : 100 }) };
}
const AWAY: State = { power: "dead", word: "Not called" };
function vehicle(id: string, name: string, about: string, event: string, state: (now: Now) => State = () => AWAY,
  button: (now: Now) => string = () => "Call"): Thing {
  return { id, name, about, state, button, order: () => ({ variable: "K:" + event, unit: "number", value: 1 }) };
}

export const DOORS = [door(0, "Passenger door", "Front left, with its own stairs"),
  door(1, "Baggage door", "Rear left"), door(2, "Service door", "Rear right")] as const;
export const VEHICLES = [
  vehicle("power", "Ground power", "At the socket on the nose, left", "REQUEST_POWER_SUPPLY",
    now => now("GROUND_POWER_ON") ? { power: "live", word: "Feeds the aircraft" }
      : now("GROUND_POWER_THERE") ? { power: "ready", word: "Ready to switch on" } : AWAY),
  vehicle("fuel", "Fuel truck", "At the lid under the right wing", "REQUEST_FUEL_KEY"),
  vehicle("baggage", "Baggage loader", "At the baggage door", "REQUEST_LUGGAGE"),
  vehicle("catering", "Catering", "At the service door", "REQUEST_CATERING"),
  vehicle("tug", "Tug", "At the nose wheels", "TOGGLE_PUSHBACK",
    now => now("GROUND_TUG_ATTACHED") ? { power: "live", word: "Attached" }
      : now("GROUND_TUG_THERE") ? { power: "ready", word: "At this stand" } : { power: "dead", word: "Not here" },
    now => now("GROUND_TUG_ATTACHED") ? "Stop" : "Push back"),
] as const;
const THINGS: readonly Thing[] = [...DOORS, ...VEHICLES];

/** The state of one, with what was called and has not shown up yet. */
export function stateOf(one: Thing, now: Now, called: Called): State {
  const state = one.state(now), gone = now("GROUND_TIME") - called[one.id];
  return state.power === "dead" && gone >= 0 && gone < FADES ? { power: "ready", word: "Called" } : state;
}
/** A door can be shut at any time and the tug stopped; all else needs an aircraft that stands, and ground power that is
 * there need not be called. */
function allowed(one: Thing, now: Now): boolean {
  if (one.id === "power" && now("GROUND_POWER_THERE")) return false;
  return parked(now) || ["Close", "Stop"].includes(one.button(now));
}

/** The order behind a button, or nothing when it is no button of this page or not allowed now. */
export function order(name: string, now: Now): Order | undefined {
  const one = THINGS.find(({ id }) => "do-" + id === name);
  return one && allowed(one, now) ? one.order(now) : undefined;
}

function row(one: Thing, now: Now, called: Called): Node {
  const { power, word } = stateOf(one, now, called), may = allowed(one, now);
  return h("div", { class: "thing" }, h("svg", { viewBox: "-14 -14 28 28", style: "width:32px;height:32px" },
    mark(power, false, 0, 0)), h("div", { class: "what" }, h("strong", {}, one.name), h("span", {}, one.about)),
  h("div", { class: "word " + power }, word),
  h("div", { class: "do" + (may ? "" : " off"), role: "button", "aria-disabled": String(!may),
    "data-press": may && "do-" + one.id }, one.button(now)));
}

/** What to know before somebody walks up to the aircraft: words, and whether they are a warning. */
export function notes(now: Now): readonly (readonly [text: string, warns: boolean])[] {
  const left = now("GROUND_ENGINE_1") > 0, right = now("GROUND_ENGINE_2") > 0, brake = now("GROUND_BRAKE") > 0;
  return [
    parked(now) ? ["Aircraft stands", false]
      : [now("GROUND_STANDS") ? "Aircraft moves" : "Aircraft flies", true],
    [left && right ? "Both engines run" : left ? "Left engine runs" : right ? "Right engine runs"
      : "Engines stopped", left || right],
    [brake ? "Parking brake set" : "Parking brake off", !brake && !now("GROUND_TUG_ATTACHED")],
  ];
}

export function ground(room: { wide: number; high: number }, now: Now, called: Called): Node {
  const state = (id: string): State => stateOf(THINGS.find(one => one.id === id)!, now, called);
  return h("div", { class: "ground" },
    h("div", { class: "apron" }, plan(state, room.wide > room.high ? 560 : 500),
      h("div", { class: "notes" }, notes(now).map(([text, warns]) => h("div", {},
        h("svg", { viewBox: "-14 -14 28 28", style: "width:28px;height:28px" }, mark("live", warns, 0, 0)), text)))),
    h("div", { class: "things" }, h("h3", {}, "Doors"), DOORS.map(one => row(one, now, called)),
      h("h3", {}, "Vehicles"), VEHICLES.map(one => row(one, now, called))));
}
