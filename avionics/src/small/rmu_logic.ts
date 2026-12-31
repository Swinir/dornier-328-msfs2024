/** What the keys and knobs of a radio management unit do (AOM volume 2, PDF pages 185 to 187, 215 to 220, 614 to 617,
 * 685 to 688, 790 to 793, 880 to 882). The simulator's own radios keep the frequencies: the unit only asks for
 * changes. */
import type { Orders } from "../kit/display.ts";
import { held, holding } from "../kit/dme.ts";
import { works } from "../kit/health.ts";
import { circle, clamp } from "../kit/numbers.ts";
import { type Field, Memory, type Page, SLOTS } from "./rmu_memory.ts";
import * as send from "./rmu_send.ts";
import { type Key, type Now, of, there } from "./rmu_sources.ts";
import { tuned, tunedAdf } from "./rmu_tuning.ts";
import { dark } from "./rmu_watch.ts";

type Order = Orders[number];
/** The boxes that a line key puts the cursor in; pushed again it goes to the next one. */
const BOXES: Partial<Record<Key, readonly Field[]>> = {
  L2: ["com", "comName"], R2: ["nav", "navName"], L3: ["code"], L4: ["mode"], L5: ["altitude"], L6: ["view"],
  R3: ["adf"], R4: ["adfMode"],
};
/** The page menu. The unit's page for landing systems of another kind is left out: we have none. */
const MENU: Partial<Record<Key, Page>> = {
  L1: "radios", L2: "com", L3: "nav", L4: "traffic", L6: "radios", R2: "navigation", R3: "engine1", R4: "engine2",
  R6: "setup",
};
/** Seconds until the second engine page and the course cursor go back, and that altitudes stay absolute. */
const BACK = 20, ABSOLUTE = 25;
/** Seconds in which a frequency that this unit has asked for must arrive: estimate. */
const ARRIVES = 2;

export function hands(now: Now, memory: Memory, seconds: number): Order[] {
  const { pressed, long, outer, inner } = memory.hands(now, seconds), orders: Order[] = [];
  for (const key of pressed) orders.push(...push(key, now, memory));
  for (const key of long) orders.push(...hold(key, now, memory));
  if (outer || inner) {
    if (memory.dimming) memory.light = clamp(memory.light + (outer + inner) * 5, 0, 100);
    else orders.push(...knobs(now, memory, outer, inner));
  }
  if (memory.idle > BACK) {
    memory.dimming = false;
    if (memory.page === "engine2") memory.page = "engine1";
    if (memory.page === "navigation") memory.cursor = "course";
  }
  automatic(now, memory);
  listen(now, memory, seconds);
  memory.watch.step(now, seconds, memory.page);
  memory.absolute = now.absolute > 0.5 ? memory.absolute + seconds : 0;
  if (memory.absolute > ABSOLUTE) {
    memory.absolute = 0;
    orders.push(...send.absolute(memory.side, false));
  }
  if (send.modeOf(now)) memory.mode = send.modeOf(now);
  return orders;
}

/** Unit 2 shows the engines by itself while the engine screen is dark, again 20 seconds after the last key, and goes
 * back to the radios when that screen is well: PDF page 685. */
function automatic(now: Now, memory: Memory): void {
  const wanted = memory.side === 2 && dark(now), engines = memory.page === "engine1" || memory.page === "engine2";
  if (wanted && (!memory.automatic || memory.idle > BACK) && !engines) open(memory, "engine1");
  if (!wanted && memory.automatic && engines) open(memory, "radios");
  memory.automatic = wanted;
}

/** Whether somebody else has tuned what the navigation page shows: PDF page 219. */
function listen(now: Now, memory: Memory, seconds: number): void {
  for (const kind of ["nav", "adf"] as const) {
    const one = memory.tuning[kind], value = of(now, kind, 1), { last = value } = one;
    one.own += seconds;
    if (memory.page !== "navigation" || one.own <= ARRIVES) one.foreign = false;
    else if (Math.abs(value - last) > 0.0005) one.foreign = true;
    one.last = value;
  }
}

function open(memory: Memory, page: Page): void {
  memory.page = page;
  memory.slot = memory.first = 0;
  memory.cursor = page === "navigation" ? "course" : "com";
}

function push(key: Key, now: Now, memory: Memory): Order[] {
  if (key === "DIM") {
    memory.dimming = !memory.dimming;
    return [];
  }
  memory.dimming = false;
  if (key === "PGE") {
    open(memory, memory.page === "radios" ? "menu" : "radios");
    return [];
  }
  if (key === "SQ") return send.squelch(now, memory.radio("com"));
  switch (memory.page) {
    case "radios": return radios(key, now, memory);
    case "menu": {
      const page = MENU[key];
      if (page) open(memory, page);
      return [];
    }
    case "com": case "nav": return stored(key, now, memory, memory.page);
    case "navigation": {
      const field = ({ L1: "nav", R1: "adf", L6: "course" } as const)[key as "L1"];
      if (field) memory.cursor = field;
      return [];
    }
    case "traffic":
      if (key === "L1") return send.absolute(memory.side, !(now.absolute > 0.5));
      if (key === "L2") memory.manualTraffic = !memory.manualTraffic;
      break;
    case "setup":
      if (key === "L2") memory.trafficShown = !memory.trafficShown;
      if (key === "L3") memory.flightShown = !memory.flightShown;
      break;
    case "engine1": case "engine2":
      if (key === "L6") memory.page = memory.page === "engine1" ? "engine2" : "engine1";
      return [];
  }
  if (key === "L6") open(memory, "radios");
  return [];
}

function radios(key: Key, now: Now, memory: Memory): Order[] {
  const { cursor } = memory, kind = cursor.startsWith("nav") ? "nav" : "com";
  if (key === "L1") return send.swap(now, "com", memory.radio("com"));
  if (key === "R1") return send.swap(now, "nav", memory.radio("nav"));
  if (key === "1_2") {
    const box = cursor.startsWith("adf") ? "adf" : /^(com|nav)/.test(cursor) ? kind : "code";
    if (box !== "code" || send.modeOf(now) || !send.answers(now, memory)) memory.cross[box] = !memory.cross[box];
  }
  if (key === "STO" && /^(com|nav)/.test(cursor)) {
    const mhz = of(now, `${kind}Next`, memory.radio(kind)), place = memory.empty(kind);
    if (place >= 0 && memory.place(kind, mhz) < 0) memory.stored[kind][place] = mhz;
  }
  if (key === "DME") return distance(now, memory);
  const boxes = BOXES[key];
  if (!boxes || !memory.trafficShown && (key === "L5" || key === "L6")) return [];
  const at = boxes.indexOf(cursor);
  memory.cursor = boxes[(at + 1) % boxes.length];
  if (at < 0) return [];
  if (key === "L4" && !send.answers(now, memory)) return [];
  if (key === "L4") return send.mode(send.modeOf(now) ? 0 : memory.mode);
  if (key === "L5") return send.absolute(memory.side, !(now.absolute > 0.5));
  if (key === "L6") return send.view(now, memory.side, 1);
  if (key === "R4") memory.adfMode = (memory.adfMode + 1) % 4;
  return [];
}

/** DME HOLD: the first push keeps the DME on the channel of its NAV receiver and shows it as a frequency, the second one
 * as a TACAN channel, the third one lets it go: PDF pages 186 and 218. */
function distance(now: Now, memory: Memory): Order[] {
  const n = memory.radio("nav"), mhz = of(now, "nav", n);
  if (!works(now, "dme", n) || !held(now, n) && !(mhz > 0)) return [];
  memory.tacan = held(now, n) && !memory.tacan;
  return !held(now, n) ? holding(n, mhz) : memory.tacan ? [] : holding(n, 0);
}

/** STO held two seconds stores the code or the ADF frequency, its line key held two seconds brings it back. */
function hold(key: Key, now: Now, memory: Memory): Order[] {
  if (memory.page !== "radios") return [];
  const n = memory.radio("adf");
  if (key === "STO" && memory.cursor === "code") memory.code = now.code;
  if (key === "STO" && memory.cursor === "adf") memory.adf = of(now, "adf", n);
  if (key === "L3" && memory.code !== undefined && send.answers(now, memory)) return send.code(memory.code);
  if (key === "R3" && memory.adf !== undefined) return send.adf(now, n, memory.adf);
  return [];
}

function knobs(now: Now, memory: Memory, outer: number, inner: number): Order[] {
  if (memory.page === "radios") return send.turn(now, memory, outer, inner);
  if (memory.page === "com" || memory.page === "nav") {
    memory.slot = clamp(memory.slot + outer + inner, 0, SLOTS - 1);
    memory.first = memory.slot < 6 ? 0 : 6;
    return [];
  }
  if (memory.page !== "navigation") return [];
  const n = 1;                                              // on both units: PDF pages 219 and 614
  if (memory.cursor === "nav" || memory.cursor === "adf") memory.tuning[memory.cursor].own = 0;
  if (memory.cursor === "nav") {
    return send.active(now, "nav", n, tuned(send.band(now, "nav", n), of(now, "nav", n), outer, inner));
  }
  if (memory.cursor === "adf") return send.adf(now, n, tunedAdf(of(now, "adf", n), outer, inner));
  return there(now, "nav", n)
    ? send.course(n, circle(Math.round(of(now, "course", n)) + outer * 10 + inner)) : [];
}

/** The memory page of the COM or NAV: L2 to L4 and R2 to R4 box one of six places. */
function stored(key: Key, now: Now, memory: Memory, kind: "com" | "nav"): Order[] {
  const list = memory.stored[kind], n = memory.radio(kind), place = ["L2", "L3", "L4", "R2", "R3", "R4"].indexOf(key);
  if (place >= 0) memory.slot = memory.first + place;
  const boxed = list[memory.slot];
  switch (key) {
    case "L1": return boxed === undefined ? [] : send.active(now, kind, n, boxed);
    case "R1": return kind === "com" && send.free(now, "com", n) ? send.spacing(n) : [];
    case "L5": memory.slot = memory.first = memory.first ? 0 : 6; break;
    case "L6": open(memory, "radios"); break;
    case "R5":                                              // the preset goes in, the ones behind it move on
      list.length = Math.max(list.length, memory.slot);
      list.splice(memory.slot, 0, of(now, `${kind}Next`, n));
      list.length = Math.min(list.length, SLOTS);
      break;
    case "R6": delete list[memory.slot]; break;
  }
  return [];
}
