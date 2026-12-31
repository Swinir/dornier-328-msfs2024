/** The flight management unit in the pedestal: a small colour screen above a keyboard (AOM volume 2, PDF pages 810 to
 * 813 and 917 to 925). It shows the simulator's flight plan. A plan cannot be entered here: where the real unit would
 * take such an entry, this one says so in the scratch pad. */
import { display, type Orders, Press } from "../kit/display.ts";
import { drawFms } from "./fms_draw.ts";
import { Flight } from "./fms_flight.ts";
import { airPage, cruisePage, identPage, indexPage, sensorsPage, tunePage, weightsPage } from "./fms_more.ts";
import { DELETE, Pad } from "./fms_pad.ts";
import type { Action, Page, PageName } from "./fms_page.ts";
import { planPage, progressPage, summaryPage } from "./fms_pages.ts";
import { down, fmsSources, LETTERS, LINES, MORE, type Now, SAMPLES } from "./fms_sources.ts";

const OPENS: Readonly<Record<string, PageName>> = {
  PERF: "perf", NAV: "index", FPL: "plan", PROG: "progress", DIR: "direct",
};

class Memory {
  name: PageName = "plan";
  sheet = 1;
  readonly pad = new Pad();
  readonly flight = new Flight();
  /** The place we fly to, and when it became so. */
  next = "";
  passed: number | undefined;
  /** What this unit has tuned: NAV 1 and 2, MHz. */
  readonly tuned: [number?, number?] = [];
  private readonly keys = new Map<string, Press>();

  pressed(now: Now, key: string): boolean {
    let press = this.keys.get(key);
    if (!press) this.keys.set(key, press = new Press());
    return press.pressed(down(now, key));
  }
}

function pageOf(now: Now, memory: Memory): Page {
  const { name, sheet, passed, flight } = memory;
  switch (name) {
    case "plan": case "direct": return planPage(now, sheet, name === "direct", passed);
    case "progress": return progressPage(now, sheet, memory.tuned);
    case "perf": case "index": return indexPage(name, sheet);
    case "summary": return summaryPage(flight);
    case "air": return airPage(now);
    case "sensors": return sensorsPage(now);
    case "tune": return tunePage(now);
    case "ident": return identPage();
    case "weights": return weightsPage(now);
    case "cruise": return cruisePage(now);
  }
}

/** A line key: with words in the scratch pad it enters them, else it copies the line or opens a page. */
function choose(action: Action, memory: Memory): Orders {
  const { pad } = memory;
  if (action.go) {
    memory.name = action.go;
    memory.sheet = action.sheet ?? 1;
    return [];
  }
  if (pad.message) return [];
  if (!pad.entry) {
    if (action.copy && !action.copy.includes("--")) pad.entry = action.copy;
    else if (!action.copy) pad.message = "NOT AVAILABLE";
    return [];
  }
  const orders = pad.entry === DELETE ? undefined : action.take?.(pad.entry);
  if (orders) pad.entry = "";
  else pad.message = action.take ? "INVALID ENTRY" : "NOT AVAILABLE";
  return orders ?? [];
}

export function fms(_side: number) {
  return display({
    width: 800, height: 528, rate: 10, sources: fmsSources(), samples: SAMPLES, dimmer: "L:DO328_FMS1_BRT",
    power: ["BUS_1:B04", "supply"],
    start: () => new Memory(),
    step(now, memory, seconds) {
      const { pad } = memory, send: Orders[number][] = [];
      memory.flight.follow(now, seconds);
      if (now.next !== memory.next) {
        memory.passed = memory.next && now.next && !(now.ground > 0.5) ? now.time : undefined;
        memory.next = now.next;
      }
      for (const [key, letter] of LETTERS) if (memory.pressed(now, key)) pad.write(letter);
      if (memory.pressed(now, "DEL")) pad.delete();
      if (memory.pressed(now, "CLR")) pad.clear();
      pad.hold(down(now, "CLR") > 0.5, seconds);
      for (const key of MORE) {
        const name = OPENS[key];
        if (!name || !memory.pressed(now, key)) continue;
        memory.name = name;
        memory.sheet = 1;
      }
      const { sheet, sheets } = pageOf(now, memory);
      memory.sheet = sheet;                                 // a plan that got shorter
      if (memory.pressed(now, "NEXT")) memory.sheet = sheet % sheets + 1;
      if (memory.pressed(now, "PREV")) memory.sheet = (sheet + sheets - 2) % sheets + 1;
      for (const key of LINES) {
        if (!memory.pressed(now, key)) continue;
        const action = pageOf(now, memory).keys[key];
        if (action) send.push(...choose(action, memory));
      }
      for (const [name, , hertz] of send) {
        const radio = /^K:NAV([12])_RADIO_SET_HZ$/.exec(name);
        if (radio) memory.tuned[Number(radio[1]) - 1] = Number(hertz) / 1e6;
      }
      return { page: pageOf(now, memory), pad: pad.message || pad.entry, alert: pad.message !== "", send };
    },
    draw: drawFms,
  });
}
