/** The messages of the flight controls that fail, the elevator's trim and the stall warning, and what they read:
 * systems/sim/src/controls.rs, trims.rs and warnings/. Pages of AOM volume 2; see cautions.ts. */
import type { Source } from "../kit/display.ts";
import { type Two, units, working, works } from "../kit/health.ts";
import { failed } from "../kit/limiter.ts";
import { on, type Message } from "./message.ts";

const own = (name: string): Source => [`L:DO328_${name}`, "number"];
export const CONTROLS = {
  aileronsParted: own("AIL_DISCONNECT"), elevatorsParted: own("ELEV_DISCONNECT"),
  tab1: own("TRIM_TAB_LH"), tab2: own("TRIM_TAB_RH"),                          // degrees, plus is nose up
  tabsApart: own("TRIM_ASYM"), trimFast: own("TRIM_FAST"), trimSlow: own("TRIM_SLOW"),
  pusherOff: own("STICK_PUSHER"), pusherDisarmed: own("PUSHER_DISARMED"), pusherFail: own("FAIL_PUSHER"),
  resetFail: own("PUSH_RESET_FAIL"), pusherIce: own("FAIL_PUSHER_ICE"), vanesApart: own("FAIL_AOA_DIFF"),
  ...units("vane", "shaker"),
} as const satisfies Readonly<Record<string, Source>>;
/** Made-up values: nothing wrong. */
export const CONTROLLED: Readonly<Record<keyof typeof CONTROLS, number>> = {
  aileronsParted: 0, elevatorsParted: 0, tab1: 0, tab2: 0, tabsApart: 0, trimFast: 0, trimSlow: 0, pusherOff: 0,
  pusherDisarmed: 0, pusherFail: 0, resetFail: 0, pusherIce: 0, vanesApart: 0, ...working("vane", "shaker"),
};

const nth = (i: 0 | 1): Two => i ? 2 : 1;
/** The button, or the pusher that stays off after it until the ground. */
const disarmed = (now: { readonly pusherOff: number; readonly pusherDisarmed: number }): boolean =>
  on(now.pusherOff) || on(now.pusherDisarmed);

export const CONTROLS_CAUTIONS: readonly Message[] = [
  { words: "AIL DISCONNECT", held: "", page: 327, when: plane => on(plane.aileronsParted) },
  { words: "ELEV DISCONNECT", held: "", page: 327, when: plane => on(plane.elevatorsParted) },
  { words: "PITCH TRIM ASYM", held: "2", page: 329, when: plane => on(plane.tabsApart) },
  { words: "TRIM SPEED FAST", held: "123", page: 330, when: plane => on(plane.trimFast) },
  { words: "TRIM SPEED SLOW", held: "2", page: 330, when: plane => on(plane.trimSlow) },
  { words: "# SHAKER FAIL", each: "LR", held: "123", page: 328,
    when: (plane, _one, _other, i) => !works(plane, "shaker", nth(i)) },
  // switched off it is told by PUSH DISARM: estimate
  { words: "PUSHER FAIL", held: "123", page: 329, when: plane => failed(plane.pusherFail) && !disarmed(plane) },
  // both horns' heaters on, quick reference handbook, PDF page 124
  { words: "PUSHER NO ICE", held: "1", page: 329,
    when: (plane, one, other) => failed(plane.pusherIce) && on(one.horns) && on(other.horns) && !disarmed(plane) },
  { words: "PUSH RESET FAIL", held: "123", page: 329, when: plane => on(plane.resetFail) },
  // both vanes must give a signal
  { words: "AOA MISCOMPARE", held: "2", page: 327, wait: 15,
    when: plane => failed(plane.vanesApart) && works(plane, "vane", 1) && works(plane, "vane", 2) },
];

export const CONTROLS_ADVISORIES: readonly Message[] = [
  { words: "PUSH DISARM", held: "123", page: 329, when: disarmed },
  // it has only the vane of its own side left: quick reference handbook, PDF pages 132 and 250
  { words: "# SHAKER ONSIDE", each: "LR", held: "123", page: 328,
    when: (plane, _one, _other, i) => works(plane, "vane", nth(i)) && !works(plane, "vane", i ? 1 : 2) },
];
