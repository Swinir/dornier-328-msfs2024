/** The SYS MAINT and SENSOR DATA pages. AOM volume 2, PDF pages 609 to 611. */
import type { Choices } from "./choices.ts";
import { cabinOf } from "../kit/air.ts";
import { brakes } from "../kit/hydraulics.ts";
import { split, tanks } from "./fuel.ts";
import { line, type Parts, words } from "./parts.ts";
import type { Now } from "./sources.ts";
import { truFails } from "./sys_electr.ts";

const left = { align: "left" } as const, ROW = 25;

/** Remembers the highest brake temperatures: outer left, inner left, inner right, outer right. */
export function heat(now: Now, chosen: Choices): void {
  brakes(now).forEach(({ heat: degrees, dead }, i) => {
    if (!dead) chosen.hottest[i] = Math.max(chosen.hottest[i], degrees);
  });
}

/** The headings stay, a message is there only while it holds. Only the transformer has a cause in the simulator. */
export function maintenance(now: Now, { hottest }: Choices): Parts {
  const [outerLeft, innerLeft, innerRight, outerRight] = hottest, tru = truFails(now);
  const group = (title: string, x: number, y: number, told: readonly string[] = []): Parts =>
    [words(title, x, y, left), told.map((text, i) => words(text, x, y + (i + 1) * ROW, { ...left, colour: "amber" }))];
  return [
    group("FUEL", 44, 52), group("FLIGHT CONTROLS", 400, 52), group("ELECTR", 400, 176, tru ? ["TRU FAIL"] : []),
    group("CPCS", 44, 226), group("OXYGEN", 44, 326), group("ICE PROTECT", 44, 400), group("ENGINE", 400, 400),
    group("HYDRAULICS", 44, 540), words("MAX BRAKE TEMPERATURES", 44, 634, left),
    ([["L INB", innerLeft], ["L OUT", outerLeft], ["R INB", innerRight], ["R OUT", outerRight]] as const)
      .map(([name, degrees], i) => [words(name, 44, 662 + i * 27, left),
        words(`${Math.max(0, Math.round(degrees))} \u00b0C`, 210, 662 + i * 27, { align: "right" })]),
  ];
}

/** Sixteen bits in groups of four. */
export const bits = (value: number): string => Math.min(65535, Math.max(0, Math.round(value))).toString(2)
  .padStart(16, "0").replace(/(.{4})(?=.)/g, "$1 ");

/** The computers' words as they come. The aircraft's own labels, filled with the values that the simulator has: an
 * estimate, as the manual does not tell what the bits mean. The other words rest at a fixed value. */
export function sensors(now: Now): Parts {
  const [one, two] = [tanks(now, 1) ?? split(0), tanks(now, 2) ?? split(0)];
  const shut = (way: number): number => way > 1 ? 0 : 1;
  const doors = [now.door0, now.door1, now.door2, now.exit1, now.exit2]
    .reduce((sum, way, i) => sum + shut(way) * 2 ** i, 0);
  const boxes = (labels: string, first: number): [string, number][] =>
    labels.split(" ").map((label, i) => [label, i ? 1 : first]);
  const list = (title: string, x: number, y: number, rows: readonly (readonly [string, number])[]): Parts => [
    words(`${title}:\nLBL`, x, y, left),
    rows.map(([label, value], i) => [words(label, x, y + (i + 2) * 24, left),
      words(bits(value), x + 50, y + (i + 2) * 24, { ...left, narrow: 0.85 })]),
  ];
  return [
    line([[366, 44], [366, 762]], { width: 2 }),
    list("L FUEL QTY", 40, 52, [["261", one.inner], ["262", one.outer], ["263", one.feeder],
      ["265", one.inner + one.outer + one.feeder], ["272", 8193], ["273", 1], ["275", 1]]),
    list("R FUEL QTY", 380, 52, [["256", two.inner], ["257", two.outer], ["260", two.feeder],
      ["264", two.inner + two.outer + two.feeder], ["270", 1], ["271", 1]]),
    list("CPCS CONTROLLER", 40, 292, [["057", cabinOf(now).altitude]]),
    list("GPWS", 380, 268, [["350", 987], ["351", 1]]),
    list("L PROXI BOX", 40, 420, boxes("270 271 272 273 274 275 276 277 300 301", doors)),
    list("R PROXI BOX", 380, 420, boxes("270 271 272 273 274 275 276 277 300 301", doors)),
  ];
}
