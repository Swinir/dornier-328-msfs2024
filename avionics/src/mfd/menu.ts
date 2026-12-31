/** The tree of menus over the five keys. AOM volume 2, PDF pages 479 to 500 and 610. */
import { left } from "./fuel.ts";
import { on, pair } from "./sources.ts";
import { CURSOR } from "../kit/flown.ts";
import { stands } from "../kit/hydraulics.ts";
import { spotOf } from "./map.ts";
import type { Page } from "../kit/pages.ts";
import type { Choices, Format, Key, Menu, MenuName, Send } from "./choices.ts";

const FORMATS: readonly Format[] = ["arc", "rose", "plan"];
/** This key does nothing: its test needs more equipment. */
const nothing = (): void => {};
const ground: NonNullable<Key["there"]> = now => stands(now);

/** Turns a variable of ours over. */
const flip = (send: Send, name: string, value: number): void => {
  send.push(["L:DO328_" + name, "number", on(value) ? 0 : 1]);
};
const opens = (words: string, menu: MenuName): Key => ({ words, press: (_now, chosen) => { chosen.menu = menu; } });
type Switch = "radar" | "tcas" | "sector" | "target" | "react" | "idents" | "stations";
const toggle = (words: string, key: Switch): Key => ({
  words, press: (_now, chosen) => { chosen[key] = !chosen[key]; }, mark: chosen => chosen[key] ? "*" : "",
});
/** The same key, which also puts the radar's gain back to its preset one. */
const preset = (key: Key): Key => ({
  ...key, press: (now, chosen, send) => { key.press?.(now, chosen, send); chosen.fixed = true; },
});
const system = (words: string, page: Page, more: Partial<Key> = {}): Key => ({
  words, page, press: (_now, chosen) => { chosen.page = page; },
  mark: chosen => chosen.page === page ? "*" : "", ...more,
});
const scroll = (words: string, way: 1 | -1): Key => ({
  words,
  press(now, chosen) {
    const last = Math.max(0, now.route.length - 1);
    chosen.scroll = Math.max(0, Math.min(last, chosen.scroll + way));
    if (chosen.format === "arc") chosen.cursor = { to: chosen.scroll, bearing: 0, distance: 0 };
  },
});
const test = (words: string, at: number, there?: Key["there"]): Key =>
  ({ words, press: nothing, mark: chosen => chosen.held === at ? "*" : "", there });

/** LMAN and RMAN start a count of the fuel from a figure that is set by hand: first push to set, second to enter. */
const counter = (words: string, which: 1 | 2): Key => ({
  words: now => words + "\n" + (left(now, which) ?? "----"),
  press: (_now, chosen) => { chosen.setting = chosen.setting === which ? 0 : which; },
  mark: (chosen, now) => chosen.setting === which ? "*" : String(left(now, which) ?? ""),
  full: chosen => chosen.setting === which,
});
/** Forgets one of the highest brake temperatures. */
const cool = (words: string, which: 0 | 1 | 2 | 3): Key =>
  ({ words, press: (_now, chosen) => { chosen.hottest[which] = -Infinity; } });

const NEXT = (menu: MenuName) => opens("NEXT", menu);
/** The menu whose key opens a page. */
export function menuOf(page: Page): MenuName {
  const names = Object.keys(MENUS) as MenuName[];
  return names.find(name => MENUS[name].keys.some(key => key?.page === page)) ?? "SYSTEM 1/3";
}
/** It opens the page of a warning that the crew has just answered: eicas/calls.ts. */
const SYSTEM: Key = {
  words: "SYSTEM",
  press(_now, chosen) {
    chosen.page = chosen.armed?.page ?? chosen.page;
    chosen.menu = chosen.armed ? menuOf(chosen.armed.page) : "SYSTEM 1/3";
    chosen.armed = undefined;
  },
  mark: chosen => chosen.armed ? "*" : "", colour: chosen => chosen.armed?.colour,
};
const RADAR_KNOB = (chosen: Choices) => chosen.turns;

export const MENUS: Readonly<Record<MenuName, Menu>> = {
  "MAIN 1/2": {
    back: "MAIN 2/2",                                       // the manual does not say how to get there: estimate
    keys: [
      opens("DISPLAY", "DISPLAY"), opens("RADAR", "RADAR"), SYSTEM,
      // only with the arc and the plan, PDF page 490
      { words: "FMS", press: (_now, chosen) => { if (chosen.format !== "rose") chosen.menu = "FMS"; } },
      { words: "MFD\nFORMAT", press(_now, chosen) {
        chosen.format = FORMATS[(FORMATS.indexOf(chosen.format) + 1) % FORMATS.length];
      } },
    ],
  },
  "MAIN 2/2": {
    back: "MAIN 1/2",
    keys: [
      opens("TEST", "TEST"),
      { words: "EXCEED", press: (_now, chosen) => { chosen.exceed = !chosen.exceed; },
        mark: chosen => chosen.exceed ? "*" : "", there: ground },
      { words: "GND\nMAINT", press: nothing, there: ground },
      { words: "FWC2\nMSG", press: (_now, chosen) => { chosen.second = !chosen.second; },
        mark: chosen => chosen.second ? "*" : "", there: (_now, side) => side === 2 },
      // a second push takes it back, estimate
      { words: "INHIBIT\nCANCEL", press: (now, _chosen, send) => flip(send, "INHIBIT_CANCEL", now.uninhibited),
        mark: (_chosen, now) => on(now.uninhibited) ? "*" : "" },
    ],
  },
  DISPLAY: {
    back: "MAIN 1/2", heads: [["PFD", 1, 2], ["MFD", 3, 5]],
    keys: [
      { words: "FD", press: (now, _chosen, send) => flip(send, "FD_OFF", now.directorOff),
        mark: (_chosen, now) => on(now.directorOff) ? "" : "*" },
      { words: "SC CP", press: (now, _chosen, send) => flip(send, "FD_CROSS", now.cross),
        mark: (_chosen, now) => on(now.cross) ? "CP" : "SC" },
      toggle("RADAR", "radar"), toggle("TCAS", "tcas"), undefined,
    ],
  },
  RADAR: {
    back: "MAIN 1/2", knob: RADAR_KNOB,
    keys: [
      { words: "STBY\nTEST", press: (_now, chosen) => { chosen.mode = chosen.mode === "STBY" ? "TEST" : "STBY"; },
        mark: chosen => chosen.mode },
      { words: "WX\nGMAP", press: (_now, chosen) => { chosen.mode = chosen.mode === "WX" ? "GMAP" : "WX"; },
        mark: chosen => chosen.mode },
      { words: "GAIN\nPRE VAR", press(_now, chosen) {
        chosen.fixed = !chosen.fixed;
        chosen.turns = chosen.fixed ? "RNG" : "GAIN";
      }, mark: chosen => chosen.fixed ? "PRE" : "VAR" },
      { words: "TILT", press: (_now, chosen) => { chosen.turns = chosen.turns === "TILT" ? "RNG" : "TILT"; },
        mark: chosen => chosen.turns === "TILT" ? "*" : "" },
      opens("RADAR\nSUB", "RADAR SUB"),
    ],
  },
  "RADAR SUB": {
    back: "RADAR",
    // both put the gain back to its preset one: PDF pages 859 and 860
    keys: [toggle("SECTOR", "sector"), preset(toggle("TGT", "target")), undefined, preset(toggle("RCT", "react")),
      undefined],
  },
  FMS: {
    back: "MAIN 1/2",
    keys: [toggle("WAYPNT\nIDENT", "idents"), toggle("NAVAID\nAIRPRT", "stations"), scroll("SCROLL\nFORE", 1),
      scroll("SCROLL\nBACK", -1), opens("CURSOR", "CURSOR")],
  },
  CURSOR: {
    back: "FMS", knob: chosen => chosen.aims || "RNG",
    keys: [
      // the unit gets it in its scratch pad: estimate, the manual only says that it is sent
      { words: "XFER", press(now, { cursor }, send) {
        const at = cursor && !on(now.failHeading) && !on(now.failNav) && spotOf(now, cursor);
        if (at) {
          send.push([CURSOR.lat, "number", at.lat], [CURSOR.lon, "number", at.lon],
            [CURSOR.count, "number", now.handed + 1]);
        }
      } },
      { words: "CLEAR",
        press: (_now, chosen) => { Object.assign(chosen, { cursor: undefined, aims: "", scroll: 0 }); } },
      scroll("SCROLL\nFORE", 1), scroll("SCROLL\nBACK", -1),
      { words: "CURSOR\nBRG DIS", press: (_now, chosen) => { chosen.aims = chosen.aims === "BRG" ? "DIS" : "BRG"; },
        mark: chosen => chosen.aims },
    ],
  },
  "SYSTEM 1/3": {
    back: "MAIN 1/2", knob: "",
    keys: [
      system("FLIGHT\nCONTROL", "FLIGHT CONTROL"), system("HYDR", "HYDR"), system("ENGINE", "ENGINE"),
      system("FUEL", "FUEL", { press(_now, chosen) {
        if (chosen.page === "FUEL") chosen.menu = "FUEL SET";
        chosen.page = "FUEL";
      } }),
      NEXT("SYSTEM 2/3"),
    ],
  },
  "SYSTEM 2/3": {
    back: "MAIN 1/2", knob: "",
    keys: [system("ELECTR", "ELECTR"), system("ECS", "ECS"), system("ICE\nPROTECT", "ICE PROTECT"), system("APU", "APU"),
      NEXT("SYSTEM 3/3")],
  },
  "SYSTEM 3/3": {
    back: "MAIN 1/2", knob: "",
    keys: [
      system("CPCS/\nOXYGEN", "CPCS OXYGEN"), system("DOORS", "DOORS"),
      system("SYS\nMAINT", "SYS MAINT", { hold: (_now, chosen) => { chosen.menu = "MAX BRAKE TEMP RESET"; } }),
      system("SENSOR\nDATA", "SENSOR DATA", { there: ground }), NEXT("SYSTEM 1/3"),
    ],
  },
  "FUEL SET": {
    back: "SYSTEM 1/3", knob: "FUEL",
    keys: [
      counter("LMAN", 1),
      { words: "RESET\nUSED", press(now, _chosen, send) {
        const [left, right] = pair(now, "used");
        send.push(["L:DO328_FUEL_USED_FROM_LH", "number", left], ["L:DO328_FUEL_USED_FROM_RH", "number", right]);
      } },
      undefined,
      { words: "ACTUAL\nCALC", press: (now, _chosen, send) => flip(send, "FUEL_CALCULATED", now.calculated),
        mark: (_chosen, now) => on(now.calculated) ? "CALC" : "ACTUAL" },
      counter("RMAN", 2),
    ],
  },
  TEST: {
    back: "MAIN 2/2",
    keys: [test("RADALT", 1), test("ADC/\nAHRS", 2, ground), test("TCAS", 3, ground),
      test("EFIS/\nEICAS", 4, ground), test("GPWS", 5, ground)],
  },
  "MAX BRAKE TEMP RESET": {
    back: "SYSTEM 3/3", knob: "",
    keys: [cool("L OUTB", 0), cool("L INB", 1), undefined, cool("R INB", 2), cool("R OUTB", 3)],
  },
};
