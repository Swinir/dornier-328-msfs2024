/** The hydraulics: two pumps press oil into one line, and two valves share it out. How they work is in
 * systems/core/src/hydraulics.rs, the values come from systems/sim/src/hydraulics/results.rs. */
import { plugs, powered } from "../kit/breakers.ts";
import { angle, type Contact, degrees, type Now, on, type Part, percent, psi, type Reading, type Row, type Scheme,
  type Wire, yes } from "../kit/scheme.ts";

/** psi from which a line can move something, and percent under which a reservoir counts as empty. */
const PRESSED = 300, SOME = 1;
/** Why the standby pump runs, by HYD_STBY_RUNS. */
const REASONS = ["Off", "On demand", "By hand", "Low level"], KNOB = ["OFF", "AUTO", "MAN"];
const VALVE = ["ALL", "AUTO", "ROLL"], LEVER = ["OFF", "MAX", "PARK"];
const pressed = (name: string) => (now: Now): boolean => now(name) > PRESSED;
const line = pressed("HYD_LINE_PSI"), gear = pressed("HYD_GEAR_PSI");
const open = (now: Now): boolean => !on(now("HYD_ROLL_ONLY"));
const button = (name: string) => (now: Now): string => on(now(name)) ? "OFF" : "In";

function reservoir(id: string, name: string, at: Part["at"], level: string, about: string,
  used: (now: Now) => boolean, fault: (now: Now) => string | undefined, more: readonly Row[] = []): Part {
  return { id, name, kind: "source", at, about,
    read: (now): Reading => ({ power: now(level) < SOME ? "dead" : used(now) ? "live" : "ready",
      values: [percent(now(level))], fault: fault(now) }),
    rows: [["Level", now => percent(now(level))], ...more] };
}
/** Something that the oil moves. */
const user = (id: string, name: string, at: Part["at"], about: string, live: (now: Now) => boolean,
  values: (now: Now) => string[], rows: readonly Row[],
  fault: (now: Now) => string | undefined = () => undefined): Part =>
  ({ id, name, kind: "unit", at, about, rows,
    read: (now): Reading => ({ power: live(now) ? "live" : "dead", values: values(now), fault: fault(now) }) });

const flap = (side: string) => (now: Now): string => angle(now("HYD_FLAP_" + side));
const LEGS = [["Nose", "HYD_LEG_NOSE"], ["Left", "HYD_LEG_LH"], ["Right", "HYD_LEG_RH"]] as const;
function legs(now: Now): string {
  const out = LEGS.map(([, name]) => now(name));
  return out.every(one => one > 99.5) ? "Down" : out.every(one => one < 0.5) ? "Up" : "On the way";
}

const parts: readonly Part[] = [
  reservoir("main", "Main tank", [1, 0], "HYD_MAIN_LEVEL", "The oil of the whole system.",
    now => on(now("HYD_MAIN_RUNS")), now => on(now("HYD_MAIN_QTY_LOW")) ? "Low, " + percent(now("HYD_MAIN_LEVEL"))
      : undefined, [["Oil temperature", now => degrees(now("HYD_HEAT"))],
      ["Its sensor", now => on(now("HYD_MAIN_QTY_FAIL")) ? "Failed" : "Good"]]),
  reservoir("standby", "Stby tank", [3, 0], "HYD_STBY_LEVEL", "Oil that a leak elsewhere cannot take: it is kept for"
    + " the standby pump.", now => now("HYD_STBY_RUNS") > 0.5, () => undefined),
  { id: "mainPump", name: "Main pump", kind: "unit", at: [1, 1],
    about: "An electric pump on the alternating current, so it needs an alternator or the ground unit.",
    read: (now): Reading => ({ power: on(now("HYD_MAIN_RUNS")) ? "live" : "dead",
      values: [on(now("HYD_MAIN_RUNS")) ? "Runs" : "Off"],
      fault: on(now("HYD_MAIN_PMP_FAIL")) ? "Failed" : undefined }),
    rows: [["Runs", now => yes(now("HYD_MAIN_RUNS"))], ["Its button", button("HYD_MAIN")]] },
  { id: "standbyPump", name: "Stby pump", kind: "unit", at: [3, 1],
    about: "A small pump on direct current. At AUTO it helps when the pressure falls under 1,958 psi.",
    read: (now): Reading => ({ power: now("HYD_STBY_RUNS") > 0.5 ? "live" : "dead",
      values: [REASONS[Math.round(now("HYD_STBY_RUNS"))] ?? REASONS[0]],
      fault: on(now("HYD_STBY_FAIL")) ? "Failed" : undefined }),
    rows: [["Runs", now => REASONS[Math.round(now("HYD_STBY_RUNS"))] ?? REASONS[0]],
      ["Its knob", now => KNOB[Math.round(now("HYD_STBY_PUMP"))] ?? KNOB[0]], ...plugs("D7", "D9")] },
  { id: "line", name: "System pressure", kind: "bus", at: [2, 2], span: [-0.43, 4.43],
    about: "The line behind the pumps. The gauge in the cockpit shows nothing when it has no power; this does.",
    read: (now): Reading => ({ power: line(now) ? "live" : "dead",
      values: [psi(now("HYD_LINE_PSI")), degrees(now("HYD_HEAT"))],
      fault: on(now("HYD_PRSS_HIGH")) ? "Too high, " + psi(now("HYD_LINE_PSI")) : undefined }),
    rows: [["Pressure", now => psi(now("HYD_LINE_PSI"))], ["On the gauge", now => psi(now("HYD_PSI"))],
      ["Oil temperature", now => degrees(now("HYD_HEAT"))],
      ["PRSS LOW told", now => yes(now("HYD_PRSS_LOW"))], ...plugs("D11")] },
  user("spoilers", "Spoilers", [0, 3], "The roll spoilers help the ailerons. They keep their oil when the priority"
    + " valve cuts off everything else.", line,
    now => ["L " + percent(now("SPOILER_L")), "R " + percent(now("SPOILER_R"))],
    [["Left one out", now => percent(now("SPOILER_L"))], ["Right one out", now => percent(now("SPOILER_R"))]]),
  user("flaps", "Flaps", [1, 3], "Electronics move them with oil and stop them when both sides differ.",
    now => line(now) && open(now), now => [flap("LH")(now), ...powered("B14")(now) ? [] : ["No power"]],
    [["Left side", flap("LH")], ["Right side", flap("RH")], ...plugs("B14")],
    now => on(now("FLAP_ASYM")) ? "Sides differ"
      : on(now("FLAP_CTRL_FAIL")) && powered("B14")(now) ? "Failed" : undefined),
  user("brakes", "Brakes", [2, 3], "The pedals' brakes, with an accumulator that lasts for a few more uses.",
    pressed("HYD_NORMAL_PSI"), now => [psi(now("HYD_NORMAL_PSI"))],
    [["Accumulator", now => psi(now("HYD_NORMAL_PSI"))], ["On the gauge", now => psi(now("HYD_BRAKE_PSI"))],
      ["Anti-skid", now => on(now("ANTI_SKID_FAIL")) ? "Failed" : on(now("ANTI_SKID_INOP")) ? "Off" : "Works"],
      ...plugs("C2", "C3", "W3")],
    now => on(now("ANTI_SKID_FAIL")) && powered("C3", "W3")(now) ? "Anti-skid" : undefined),
  { id: "gearLine", name: "Gear line", kind: "bus", at: [3.5, 3], span: [2.57, 4.43],
    about: "Behind the sensing valve, with the main accumulator.",
    read: (now): Reading => ({ power: gear(now) ? "live" : "dead", values: [psi(now("HYD_GEAR_PSI"))] }),
    rows: [["Pressure", now => psi(now("HYD_GEAR_PSI"))]] },
  user("legs", "Gear", [3, 4], "Oil moves the legs both ways. Without it the crew lets them fall and pushes"
    + " them home with the hand pump.", gear, now => [legs(now)],
    [...LEGS.map(([word, name]): Row => [word + " leg out", now => percent(now(name))]),
      ["Uplock", now => on(now("GEAR_UPLOCK_FAIL")) ? "Failed" : "Good"], ...plugs("C10", "C11")],
    now => on(now("GEAR_UPLOCK_FAIL")) ? "Uplock failed" : undefined),
  user("steering", "Steering", [4, 4], "Turns the nose wheel. It comes in after the nose wheel has touched down.",
    now => gear(now) && now("HYD_STEERING") > SOME, now => [now("HYD_STEERING") > SOME ? percent(now("HYD_STEERING"))
      : powered("C4")(now) ? "Free" : "No power"],
    [["Authority", now => percent(now("HYD_STEERING"))], ["Its button", button("NWS")], ...plugs("C4")],
    now => on(now("NWS_FAIL")) && powered("C4")(now) ? "Failed" : undefined),
  reservoir("aux", "Hand tank", [0, 5], "HYD_AUX_LEVEL",
    "The small tank of the hand pump and of the parking brake.",
    () => false, now => on(now("HYD_AUX_QTY_LOW")) ? "Low, " + percent(now("HYD_AUX_LEVEL")) : undefined,
    [["Its sensor", now => on(now("HYD_AUX_QTY_FAIL")) ? "Failed" : "Good"]]),
  { id: "handPump", name: "Hand pump", kind: "unit", at: [1, 5],
    about: "Under its cover on the cockpit floor. It charges"
    + " the parking brake or pushes the gear home.",
    read: (now): Reading => on(now("HYD_COVER_OPEN")) ? { power: "ready", values: ["Cover open"] }
      : { power: "dead", values: ["Stowed"] },
    rows: [["Cover", now => on(now("HYD_COVER_OPEN")) ? "Open" : "Shut"]] },
  { id: "park", name: "Park brake", kind: "unit", at: [3.5, 5], about: "The lever brakes all wheels from an"
    + " accumulator of its own.",
    read: (now): Reading => ({ power: now("HYD_PARK_PSI") > PRESSED ? on(now("BRAKE")) ? "live" : "ready" : "dead",
      values: [psi(now("HYD_PARK_PSI"))],
      fault: on(now("HYD_ACCU_LOW")) ? "Low, " + psi(now("HYD_PARK_PSI")) : undefined }),
    rows: [["Accumulator", now => psi(now("HYD_PARK_PSI"))],
      ["Lever", now => LEVER[Math.round(now("BRAKE"))] ?? LEVER[0]]] },
];

const priority = (id: string): Contact => ({ id, name: "Priority valve", kind: "valve", passes: open,
  about: "At AUTO it shuts when the main tank is nearly empty. What is left is then for the roll spoilers alone.",
  rows: [["Position", now => open(now) ? "Open to all" : "Roll spoilers only"],
    ["Its switch", now => VALVE[Math.round(now("HYD_VALVE"))] ?? VALVE[0]]] });

const wires: readonly Wire[] = [
  { from: "main", to: "mainPump", way: [[1, 0], [1, 1]] },
  { from: "standby", to: "standbyPump", way: [[3, 0], [3, 1]] },
  { from: "mainPump", to: "line", way: [[1, 1], [1, 2]] }, { from: "standbyPump", to: "line", way: [[3, 1], [3, 2]] },
  { from: "line", to: "spoilers", way: [[0, 2], [0, 3]] },
  { from: "line", to: "flaps", way: [[1, 2], [1, 3]], contact: priority("priorityFlaps") },
  { from: "line", to: "brakes", way: [[2, 2], [2, 3]], contact: priority("priorityBrakes") },
  { from: "line", to: "gearLine", way: [[3.5, 2], [3.5, 3]], contact: { id: "sensing", name: "Sensing valve",
    kind: "valve", passes: now => on(now("HYD_SENSING_OPEN")), about: "Shuts when the pressure falls, so that gear and"
      + " steering cannot take it from flaps, brakes and roll spoilers.",
    rows: [["Position", now => on(now("HYD_SENSING_OPEN")) ? "Open" : "Shut"]] } },
  { from: "gearLine", to: "legs", way: [[3, 3], [3, 4]] }, { from: "gearLine", to: "steering", way: [[4, 3], [4, 4]] },
  { from: "gearLine", to: "park", way: [[3.5, 3], [3.5, 5]] },
  { from: "aux", to: "handPump", way: [[0, 5], [1, 5]] }, { from: "handPump", to: "park", way: [[1, 5], [3.5, 5]] },
  { from: "handPump", to: "legs", way: [[1.28, 5], [1.28, 4], [3, 4]] },
];

export const hydraulics: Scheme = {
  columns: 5, rows: 6, flows: true, words: ["Pressure", "Ready", "No pressure"], parts, wires,
};
