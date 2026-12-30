/** The two voltmeter windows of the overhead panel: the volts of DC main bus 1 and of DC main bus 2 (AOM volume 2,
 * PDF pages 227, 278, 287). The left half of the page is the first window, the right half the second. Nothing selects
 * what they show. Dark figures on a pale green ground: from a photo of the panel. */
import { display } from "../kit/display.ts";
import { clamp } from "../kit/numbers.ts";
import { figures } from "./clearance_digits.ts";

/** Our electrical system has a single main bus so far: both windows read it. */
const sources = {
  first: ["ELECTRICAL BUS VOLTAGE:1", "volts"],
  second: ["ELECTRICAL BUS VOLTAGE:1", "volts"],
} as const;

export function volts(_side: number) {
  return display({
    width: 720, height: 140, rate: 2, sources, power: ["CIRCUIT GENERAL PANEL ON", "bool"],
    samples: { flight: { first: 28.02, second: 27.96 }, battery: { first: 24.4, second: 24.4 } },
    start: () => ({}),
    step: now => ({ windows: [now.first, now.second].map(one => clamp(one, 0, 99.9).toFixed(1).padStart(4)) }),
    draw(pen, { windows }) {
      pen.cover(720, 140, "white", 0.62);
      pen.cover(720, 140, "green", 0.16);
      windows.forEach((words, i) =>
        figures(pen, words, 92 + i * 364, 70, { wide: 46, high: 88, pitch: 84, thick: 13, colour: "black", lean: 9 }));
      pen.box(352, 0, 16, 140, { fill: "black", bare: true });
    },
  });
}
