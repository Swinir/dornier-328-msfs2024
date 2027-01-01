/** The flight management unit in the pedestal: a small colour screen above a keyboard (AOM volume 2, PDF pages 810 to
 * 813 and 917 to 925). The plan is entered and changed here; what holds it and follows it is fms_brain.ts. Where the
 * real unit would take an entry that this one does not know yet, it says NOT AVAILABLE in the scratch pad. */
import { display, type Orders, Press } from "../kit/display.ts";
import type { Brain } from "./fms_brain.ts";
import { Chooser } from "./fms_choose.ts";
import { drawFms } from "./fms_draw.ts";
import { CDU, DARK, screen } from "./fms_cdu.ts";
import { written } from "./fms_entry.ts";
import { Flight } from "./fms_flight.ts";
import { airPage, fuelPage, identPage, indexPage, sensorsPage, tunePage } from "./fms_more.ts";
import { DELETE, Pad } from "./fms_pad.ts";
import type { Action, Page, PageName } from "./fms_page.ts";
import { progressPage, summaryPage } from "./fms_pages.ts";
import { paperBrain } from "./fms_paper.ts";
import { dataPage, initPage } from "./fms_perf_pages.ts";
import { changePage, choicePage, planPage } from "./fms_plan_page.ts";
import { holdPage, patternsPage } from "./fms_hold.ts";
import { listPage, selectPage } from "./fms_stored.ts";
import { ALL, down, fmsSources, keysOf, LETTERS, LINES, type LineKey, type Now, SAMPLES } from "./fms_sources.ts";

const OPENS: Readonly<Record<string, PageName>> = {
  PERF: "perf", NAV: "index", FPL: "plan", PROG: "progress", DIR: "direct",
};
const WRITES = new Map(LETTERS);

class Memory {
  name: PageName = "plan";
  sheet = 1;
  readonly pad = new Pad();
  readonly flight = new Flight();
  readonly chooser: Chooser;
  /** Keys that press themselves one after the other, for pictures. */
  readonly script: string[];
  /** An entry or a list is being looked up: the line keys wait. */
  waits = false;
  /** The place we fly to, and when it became so. */
  next = "";
  passed: number | undefined;
  /** How many places the displays have sent so far. */
  cursor: number | undefined;
  /** What this unit has tuned: NAV 1 and 2, MHz. */
  readonly tuned: [number?, number?] = [];
  private readonly keys = new Map<string, Press>();

  constructor(brain: Brain, script: string[]) {
    this.chooser = new Chooser(brain);
    this.script = script;
  }

  pressed(now: Now, key: string): boolean {
    let press = this.keys.get(key);
    if (!press) this.keys.set(key, press = new Press());
    return press.pressed(down(now, key));
  }

  open(name: PageName, sheet = 1): void {
    this.name = name;
    this.sheet = sheet;
  }
}

function pageOf(now: Now, memory: Memory, brain: Brain): Page {
  const { name, sheet, passed, flight, chooser } = memory;
  if (brain.choice) return choicePage(brain, now);
  switch (name) {
    case "plan": case "direct": return planPage(now, brain, chooser, sheet, name === "direct", passed);
    case "procedure": return chooser.page(now, sheet);
    case "change": return changePage(brain);
    case "progress": return progressPage(now, sheet, brain, memory.tuned);
    case "perf": case "index": return indexPage(name, sheet, chooser);
    case "summary": return summaryPage(flight);
    case "air": return airPage(now);
    case "sensors": return sensorsPage(now);
    case "tune": return tunePage(now);
    case "ident": return identPage();
    case "weights": return initPage(now, brain, sheet);
    case "cruise": return dataPage(now, brain, chooser, sheet);
    case "fuel": return fuelPage(now);
    case "list": return listPage(brain, sheet);
    case "select": return selectPage(brain);
    case "patterns": return patternsPage(brain);
    case "hold": return holdPage(now, brain);
  }
}

/** Waits for what has to be looked up. An entry that was taken leaves the scratch pad. */
function wait(said: ReturnType<NonNullable<Action["run"]>>, memory: Memory, done: () => void): void {
  const end = (words?: string) => {
    memory.waits = false;
    if (words === "left") return;
    if (words && words !== "asks" && words !== "hold") return memory.pad.say(words);
    done();
    if (words) memory.open(words === "asks" ? "change" : "hold");
  };
  if (!said) return end();
  memory.waits = true;
  said.then(end, () => end("NOT AVAILABLE"));
}

/** A line key: with words in the scratch pad it enters them, else it copies the line or opens a page. */
function choose(action: Action, memory: Memory): Orders {
  const { pad } = memory, { go } = action;
  const open = () => { if (go) memory.open(go, action.sheet); };
  if (action.bare && !pad.entry && !pad.message) {
    wait(action.bare(), memory, () => memory.open("plan"));
    return [];
  }
  if (action.run) {
    wait(action.run(), memory, open);
    return [];
  }
  if (go) {
    open();
    return [];
  }
  if (pad.message) return [];
  const { entry } = pad, looks = action.enter ?? action.erase;
  if (!entry) {
    if (action.copy && !action.copy.includes("--")) pad.entry = action.copy;
    else if (!action.copy && !looks) pad.say("NOT AVAILABLE");
    return [];
  }
  if (looks) {
    if (entry === DELETE && !action.erase) pad.say("INVALID DELETE");
    else wait(entry === DELETE ? action.erase!() : action.enter?.(entry), memory, () => { pad.entry = ""; });
    return [];
  }
  const orders = entry === DELETE ? undefined : action.take?.(entry);
  if (orders) pad.entry = "";
  else pad.say(action.take ? "INVALID ENTRY" : "NOT AVAILABLE");
  return orders ?? [];
}

/** One push of a key. */
function push(key: string, now: Now, memory: Memory, brain: Brain): Orders {
  const { pad } = memory, letter = WRITES.get(key), name = OPENS[key];
  if (letter) pad.write(letter);
  else if (key === "DEL") pad.delete();
  else if (key === "CLR") pad.clear();
  else if (name) memory.open(name);
  else if (key === "NEXT" || key === "PREV") {
    const { sheet, sheets } = pageOf(now, memory, brain);
    memory.sheet = key === "NEXT" ? sheet % sheets + 1 : (sheet + sheets - 2) % sheets + 1;
  } else if (brain.choice) pageOf(now, memory, brain).keys[key as LineKey]?.run?.();
  else if (!memory.waits) {
    const action = pageOf(now, memory, brain).keys[key as LineKey];
    if (action) return choose(action, memory);
  }
  if (name) brain.choice?.answer();
  if (name && brain.pending) brain.confirm(false);          // who leaves the question has said no
  return [];
}

/** `made` gives the brain: in the simulator the one of fms_msfs.ts, here a made-up world. For a picture it is the keys
 * to press first, as in "L S Z B LINE_L1" or shorter "LSZB LINE_L1". */
export function fms(_side: number, made: (() => Brain) | string = "") {
  const brain = typeof made === "string" ? paperBrain() : made();
  return display({
    width: 800, height: 528, rate: 10, sources: fmsSources(), samples: SAMPLES, dimmer: "L:DO328_FMS1_BRT",
    power: ["BUS_1:B04", "supply"],
    start: () => new Memory(brain, typeof made === "string" ? keysOf(made) : []),
    dark: (now, seconds) => brain.follow(now, seconds, false),
    step(simulated, memory, seconds) {
      const { pad } = memory, send = [...brain.follow(simulated, seconds, pad.message !== "")];
      const now = brain.seen(simulated);
      memory.flight.follow(now, seconds);
      if (now.next !== memory.next) {
        memory.passed = memory.next && now.next && !(now.ground > 0.5) ? now.time : undefined;
        memory.next = now.next;
      }
      for (const words of brain.told.splice(0)) pad.say(words);
      // a place from a display's cursor, unless the pilot is typing: then it would tear the entry apart
      if (memory.cursor !== undefined && now.cursor > memory.cursor && !pad.entry) {
        pad.entry = written({ lat: now.cursorLat, lon: now.cursorLon });
      }
      memory.cursor = now.cursor;
      const pushed = ALL.filter(key => memory.pressed(now, key));
      // page keys before NEXT and PREV, and the line keys last: as the pictures' made-up values have them together
      const rank = (key: string) => LINES.includes(key as LineKey) ? 2 : key === "NEXT" || key === "PREV" ? 1 : 0;
      pushed.sort((a, b) => rank(a) - rank(b));
      if (memory.script.length && !memory.waits) pushed.push(memory.script.shift()!);
      for (const key of pushed) send.push(...push(key, now, memory, brain));
      pad.hold(down(now, "CLR") > 0.5, seconds);
      for (const [name, , hertz] of send) {
        const radio = /^K:NAV([12])_RADIO_SET_HZ$/.exec(name);
        if (radio) memory.tuned[Number(radio[1]) - 1] = Number(hertz) / 1e6;
      }
      const page = pageOf(now, memory, brain);
      memory.sheet = page.sheet;                            // a plan that got shorter
      const words = pad.message || pad.entry, alert = pad.message !== "";
      const mirror = { url: CDU, words: screen(page, words, alert), dark: DARK };
      return { page, pad: words, alert, send, mirror };
    },
    draw: drawFms,
  });
}
