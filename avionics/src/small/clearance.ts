/** The clearance delivery head: a second way to tune COM 1 and NAV 1, alive on the battery before the engines run
 * (AOM volume 2, PDF pages 188, 189, 221 and 222; the look of its display from a photo).
 *
 * The transfer key moves the cursor between the two frequencies, and the double knob tunes the one with the cursor. A
 * click of MODES changes between normal and emergency: then no other unit tunes COM 1 and NAV 1.
 *
 * NAV AUDIO lets NAV 1 be heard whatever the audio panels say: systems/core/src/audio.rs.
 *
 * A radio that does not answer has dashes and takes no orders, as on the radio management units: estimate.
 *
 * COM1_HOT is battery 2 by the button COM 1 HOT (PDF page 188); that it goes past the breaker is an estimate. */
import { display, type Orders, Press, Turn, type Values } from "../kit/display.ts";
import { units, working, works } from "../kit/health.ts";
import type { Pen } from "../kit/pen.ts";
import { figures } from "./clearance_digits.ts";
import { COM, NAV, tuned } from "./rmu_tuning.ts";

const sources = {
  com: ["COM ACTIVE FREQUENCY:1", "MHz"], nav: ["NAV ACTIVE FREQUENCY:1", "MHz"],
  audio: ["L:DO328_CLEARANCE_NAV_AUDIO", "number"],
  squelch: ["L:DO328_COM1_SQUELCH", "number"], emergency: ["L:DO328_CLEARANCE_EMRG", "number"],
  swap: ["L:DO328_CLEARANCE_SWAP", "number"], sq: ["L:DO328_CLEARANCE_SQ", "number"],
  navKey: ["L:DO328_CLEARANCE_NAV", "number"], modes: ["L:DO328_CLEARANCE_MODE", "number"],
  outer: ["L:DO328_CLEARANCE_TUNE_OUTER", "number"], inner: ["L:DO328_CLEARANCE_TUNE", "number"],
  ...units("com", "nav"),
} as const;
const sample: Values<typeof sources> = {
  com: 121.7, nav: 113.5, audio: 0, squelch: 0, emergency: 0, swap: 0, sq: 0, navKey: 0, modes: 0, outer: 0, inner: 0,
  ...working("com", "nav"),
};

/** Two decimals, the third one cut off: the display has no more figures. */
const written = (mhz: number) => mhz >= 100 && mhz < 1000 ? (Math.floor(mhz * 100 + 0.001) / 100).toFixed(2) : "---.--";

export function clearance(_side: number) {
  return display({
    width: 500, height: 240, rate: 10, sources, power: ["ESS:B19 COM1_HOT", "supply"],
    samples: { day: sample, audio: { ...sample, audio: 1, squelch: 1, com: 127.25, emergency: 1 } },
    start: () => ({
      nav: false, swap: new Press(), sq: new Press(), navKey: new Press(), modes: new Turn(1),
      outer: new Turn(1), inner: new Turn(1),
    }),
    step(now, memory) {
      const send: Orders[number][] = [];
      if (memory.swap.pressed(now.swap)) memory.nav = !memory.nav;
      if (memory.sq.pressed(now.sq)) send.push(["L:DO328_COM1_SQUELCH", "number", now.squelch > 0.5 ? 0 : 1]);
      if (memory.navKey.pressed(now.navKey)) send.push(["L:DO328_CLEARANCE_NAV_AUDIO", "number", now.audio > 0.5 ? 0 : 1]);
      if (memory.modes.clicks(now.modes) % 2) {
        send.push(["L:DO328_CLEARANCE_EMRG", "number", now.emergency > 0.5 ? 0 : 1]);
      }
      const com = works(now, "com", 1), nav = works(now, "nav", 1);
      const outer = memory.outer.clicks(now.outer), inner = memory.inner.clicks(now.inner);
      if ((outer || inner) && (memory.nav ? nav : com)) {
        const mhz = memory.nav ? tuned(NAV, now.nav, outer, inner) : tuned(COM, now.com, outer, inner);
        send.push([memory.nav ? "K:NAV1_RADIO_SET_HZ" : "K:COM_RADIO_SET_HZ", "Hz", Math.round(mhz * 1e6)]);
      }
      return {
        com: written(com ? now.com : 0), nav: written(nav ? now.nav : 0), cursor: memory.nav ? 1 : 0, emergency: now.emergency > 0.5,
        audio: now.audio > 0.5, squelch: now.squelch > 0.5, send,
      };
    },
    draw: drawClearance,
  });
}

interface Picture {
  com: string; nav: string; cursor: number; emergency: boolean; audio: boolean; squelch: boolean;
}

function drawClearance(pen: Pen, picture: Picture): void {
  const small = { size: 20, align: "left", width: 3, narrow: 0.95 } as const;
  const figure = { wide: 33, high: 58, pitch: 68, thick: 7, lean: 6 };
  pen.text("1", 16, 24, small);                             // COM 1 and NAV 1; 2 and 3 are never lit
  pen.text("COM", 16, 72, small);
  pen.text("NAV", 16, 186, small);
  const y = picture.cursor ? 186 : 72;
  pen.shape([[92, y - 15], [92, y + 15], [120, y]], { fill: "white", bare: true });
  figures(pen, picture.com, 143, 72, figure);
  figures(pen, picture.nav, 143, 186, figure);
  if (picture.audio) pen.text("NAV AUDIO", 16, 130, { ...small, size: 17 });
  if (picture.squelch) pen.text("SQ", 392, 130, { ...small, size: 17 });
  if (picture.emergency) pen.text("E\nM\nR\nG", 466, 66, { size: 23, width: 3 });
}
