/** The flight management unit in its made-up world (small/fms_paper.ts), worked key by key. */
import { fms } from "../src/small/fms.ts";
import type { Brain } from "../src/small/fms_brain.ts";
import { shown } from "../src/small/fms_route.ts";
import { paperBrain } from "../src/small/fms_paper.ts";
import { keysOf, type Now, SAMPLES } from "../src/small/fms_sources.ts";
import type { Tablet } from "../src/small/fms_tablet.ts";

/** Lets everything end that has been asked for. */
export const settle = async (): Promise<void> => { for (let i = 0; i < 60; i++) await null; };
/** On the ground beside the runway of LSZB; in the air on the way to the south-west. */
export const GROUND: Now = { ...SAMPLES.empty, lat: 46.9, lon: 7.5 };

export function world(now: Now = GROUND, tablet?: Tablet) {
  const brain: Brain = paperBrain(tablet), one = fms(1, () => brain), memory = one.start();
  let idle: any = now, last: any;
  const seen = new Map<string, number>();
  const step = async (more: object = {}, seconds = 0.1): Promise<any> => {
    last = one.step({ ...idle, ...more }, memory, seconds);
    for (const [name, , value] of last.send) seen.set(name, value);
    await settle();
    return last;
  };
  return {
    brain, step,
    /** What the other screens would read. */
    sent: (name: string) => seen.get(name),
    /** The aircraft is elsewhere, or another value has changed. */
    now(changed: object) { idle = { ...idle, ...changed }; },
    /** Types words and presses keys: "LSZB LINE_L1". */
    async type(words: string) {
      for (const key of keysOf(words)) {
        await step({ [key]: 1 });
        await step();
      }
      return last;
    },
    /** The words of the pad, and the lines of the page as they stand on the glass. */
    pad: () => last.pad as string,
    lines(): string[] {
      const rows = Array.from({ length: 8 }, () => Array(24).fill(" "));
      for (const { row, at, words } of last.page.pieces) [...words].forEach((one,
        i) => { rows[row - 1][at + i] = one; });
      return rows.map(row => row.join("").trimEnd());
    },
    legs: () => shown(brain.plan).map(one => (one.gap ? "| " : "") + one.ident).join(" "),
    active: () => brain.plan.legs[brain.plan.active]?.ident,
  };
}
