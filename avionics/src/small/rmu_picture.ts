/** What the pages of a radio management unit say. */
import type { Colour } from "../kit/colours.ts";
import { channel } from "../kit/dme.ts";
import { works } from "../kit/health.ts";
import { enginesOf } from "./rmu_engine.ts";
import { type Memory, SLOTS } from "./rmu_memory.ts";
import { navigationOf } from "./rmu_navigation.ts";
import { answers, MODES, modeOf } from "./rmu_send.ts";
import { type Now, of, there as lives } from "./rmu_sources.ts";

/** Words beside a line key: row 1 to 6 of the left or the right keys. */
export interface Item {
  key: string;
  words: string;
  /** What follows it in another colour, the size of its letters, and whether the cursor is round it. */
  value?: string;
  colour?: Colour;
  size?: number;
  boxed?: boolean;
}
export const VIEWS = ["NORMAL", "ABOVE", "BELOW"], ADF_MODES = ["ADF", "ANT", "BFO", "VOICE"];
/** Seconds that the test key must be held until the box says that its radio is well (AOM volume 2, PDF page 217). */
const TESTS = { com: 2, nav: 20, adf: 6, code: 6 };

/** Two decimals, three when the channels are 8.33 kHz apart. */
const written = (mhz: number, narrow = false) => {
  const cut = Math.floor(mhz * (narrow ? 1000 : 100) + 0.01) / (narrow ? 1000 : 100);
  return mhz >= 100 && mhz < 1000 ? cut.toFixed(narrow ? 3 : 2) : narrow ? "---.---" : "---.--";
};
/** Letters that the screen has. */
const plain = (words: string) => words.toUpperCase().replace(/[^A-Z0-9 -]/g, "").slice(0, 8);

function radio(now: Now, memory: Memory, kind: "com" | "nav") {
  const n = memory.radio(kind), there = lives(now, kind, n);
  const narrow = kind === "com" && of(now, "spacing", n) > 0.5, next = of(now, `${kind}Next`, n);
  const place = memory.place(kind, next), empty = memory.empty(kind);
  const held = kind === "nav" && works(now, "dme", n) ? now[`hold${n}`] : 0;
  return {
    title: `${kind.toUpperCase()} ${n}`, cross: memory.cross[kind],
    active: there ? written(of(now, kind, n), narrow) : narrow ? "---.---" : "---.--",
    preset: there ? written(next, narrow) : narrow ? "---.---" : "---.--",
    name: held ? `DME H ${memory.tacan ? channel(held) : written(held)}` : !there ? "" : place >= 0 ? `MEMORY ${place + 1}`
      : `TEMP ${empty < 0 ? SLOTS : empty + 1}`,
    squelch: kind === "com" && of(now, "squelch", n) > 0.5,
  };
}

export function radiosOf(now: Now, memory: Memory) {
  const n = memory.radio("adf"), mode = modeOf(now), answer = answers(now, memory), { cursor } = memory;
  const box = (/^(com|nav|adf)/.exec(cursor)?.[0] ?? "code") as keyof typeof TESTS;
  return {
    page: "radios" as const, com: radio(now, memory, "com"), nav: radio(now, memory, "nav"), cursor,
    atc: {
      cross: memory.cross.code, ident: answer && now.ident > 0.5,
      code: answer ? String(Math.min(7777, Math.max(0, Math.round(now.code)))).padStart(4, "0") : "----",
      mode: !answer ? "" : mode ? `${memory.radio("code")} ${MODES[mode]}` : MODES[0],
      flight: memory.flightShown ? plain(now.flight) : "",
    },
    adf: {
      title: `ADF ${n}`, cross: memory.cross.adf, mode: ADF_MODES[memory.adfMode],
      active: lives(now, "adf", n) && of(now, "adf", n) < 1e4 ? of(now, "adf", n).toFixed(1) : "---.-",
    },
    tcas: memory.trafficShown ? {
      altitude: now.absolute > 0.5 ? "FL" : "REL", view: VIEWS[Math.min(2, Math.max(0, Math.round(now.view)))],
    } : undefined,
    /** The box under test, and whether the test is done. */
    test: memory.testing > 0 ? { box, done: memory.testing >= TESTS[box] } : undefined,
  };
}

const MENU: readonly Item[] = [
  { key: "L1", words: "RADIO PAGE" }, { key: "L2", words: "COM MEMORY" }, { key: "L3", words: "NAV MEMORY" },
  { key: "L4", words: "ATC/TCAS" }, { key: "L6", words: "RETURN" }, { key: "R2", words: "NAVIGATION" },
  { key: "R3", words: "ENGINE PG1" }, { key: "R4", words: "ENGINE PG2" }, { key: "R6", words: "SETUP" },
];

function memories(now: Now, memory: Memory, kind: "com" | "nav"): Item[] {
  const n = memory.radio(kind), narrow = kind === "com" && of(now, "spacing", n) > 0.5;
  const places = ["L2", "L3", "L4", "R2", "R3", "R4"].map((key, i): Item => {
    const slot = memory.first + i, mhz = memory.stored[kind][slot];
    return {
      key, words: String(slot + 1), value: mhz === undefined ? "" : written(mhz, narrow), size: 30, colour: "cyan",
      boxed: slot === memory.slot,
    };
  });
  const there = lives(now, kind, n);
  return [
    { key: "L1", words: "", value: there ? written(of(now, kind, n), narrow) : "---.--", size: 36, colour: "white" },
    ...(kind === "com" ? [{ key: "R1", words: "BANDWIDTH\nSELECT" }] : []), ...places,
    { key: "L5", words: "MORE" }, { key: "L6", words: "RETURN" },
    { key: "R5", words: "INSERT" }, { key: "R6", words: "DELETE" },
  ];
}

export function pictureOf(now: Now, memory: Memory) {
  const { page } = memory;
  const list = (title: string, items: readonly Item[], line = "") => ({ page: "list" as const, title, items, line });
  switch (page) {
    case "radios": return radiosOf(now, memory);
    case "navigation": return navigationOf(now, memory);
    case "engine1": case "engine2": return enginesOf(now, page === "engine1" ? 1 : 2, memory.watch, memory.clock);
    case "menu": return list(`SYSTEM ${memory.side} PAGE MENU`, MENU);
    case "com": case "nav": {
      const n = memory.radio(page), narrow = of(now, "spacing", n) > 0.5 ? "NARROW" : "WIDE";
      return list(page === "com" ? `COM ${n} ${narrow}` : `NAV ${n}`, memories(now, memory, page), "MEMORIES");
    }
    case "traffic": return list("ATC/TCAS CONTROL", [
      { key: "L1", words: "INTRUDER ALTITUDE:", value: now.absolute > 0.5 ? "FL" : "REL", colour: "green" },
      { key: "L2", words: "TA DISPLAY:", value: memory.manualTraffic ? "MANUAL" : "AUTO", colour: "green" },
      { key: "L3", words: "FLIGHT ID:", value: plain(now.flight), colour: "green" },
      { key: "L5", words: `ATC ALTITUDE ${memory.radio("code")}:`, colour: "green",
        value: String(Math.min(99999, Math.max(-2000, Math.round(now.altitude / 10) * 10))) },
      { key: "L6", words: "RETURN TO\nRADIOS" },
    ]);
    case "setup": return list("RMU SETUP", [
      { key: "L2", words: "TCAS DISPLAY:", value: memory.trafficShown ? "ENABLED" : "DISABLED", colour: "green" },
      { key: "L3", words: "ATC FLIGHT ID:", value: memory.flightShown ? "ENABLED" : "DISABLED", colour: "green" },
      { key: "L6", words: "RETURN TO\nRADIOS" },
    ]);
  }
}
export type Picture = ReturnType<typeof pictureOf>;
export type Radios = ReturnType<typeof radiosOf>;
