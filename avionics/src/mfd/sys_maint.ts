/** The SYS MAINT and SENSOR DATA pages. AOM volume 2, PDF pages 609 to 611. */
import type { Choices } from "./choices.ts";
import type { Colour } from "../kit/colours.ts";
import { cabinOf } from "../kit/air.ts";
import { brakes } from "../kit/hydraulics.ts";
import { failed } from "../kit/limiter.ts";
import { split, tanks } from "./fuel.ts";
import { line, type Parts, words } from "./parts.ts";
import { type Now, on, type Pair, pair } from "./sources.ts";
import { truFails } from "./sys_electr.ts";

const left = { align: "left" } as const, ROW = 25;

/** Remembers the highest brake temperatures: outer left, inner left, inner right, outer right. */
export function heat(now: Now, chosen: Choices): void {
  brakes(now).forEach(({ heat: degrees, dead }, i) => {
    if (!dead) chosen.hottest[i] = Math.max(chosen.hottest[i], degrees);
  });
}

type Group = "FUEL" | "FLIGHT CONTROLS" | "ELECTR" | "CPCS" | "OXYGEN" | "ICE PROTECT" | "ENGINE" | "HYDRAULICS";
interface Told { readonly group: Group; readonly text: string; readonly colour: Colour }
/** The lines that hold now. Those of oil filters and chips have no cause in our systems. Which are green the
 * manual does not say: estimate, those without an amber message. */
export function lines(now: Now, { limiter }: Choices): readonly Told[] {
  const amber = (group: Group, text: string, there: boolean): Told[] => there ? [{ group, text, colour: "amber" }] : [];
  const sides = (group: Group, text: string, key: Pair, least: number): Told[] =>
    pair(now, key).reduce<Told[]>((all, value, i) => all.concat(amber(group, `${"LR"[i]} ${text}`, value > least)), []);
  return [
    ...sides("FUEL", "TRANSFER LOW", "transfer", 0.5), ...sides("FUEL", "LP FILTER", "lpFilter", 0.5),
    ...amber("FLIGHT CONTROLS", "RUDDER LIMIT FAIL", limiter.told.text === "RUDDER LIMIT FAIL"),
    ...amber("FLIGHT CONTROLS", "ELEV TRIM MOTOR FAIL", failed(now.trimMotor)),
    ...amber("ELECTR", "TRU FAIL", truFails(now)),
    // a controller that does not work sends nothing on its data bus, and the pages go by the backup instruments
    ...amber("CPCS", "BACKUP INSTRUMENTS", on(now.cpcsFail)),
    // blue: AOM volume 2, PDF pages 121 and 128
    ...on(now.cpcsFail) || on(now.cpcsDiffers)
      ? [{ group: "CPCS", text: "AUTO CTRL MAINT", colour: "cyan" } as const] : [],
    ...amber("OXYGEN", "QTY ACCURACY", on(now.oxygenBlind)),
    ...sides("ICE PROTECT", "SWDW TEMP", "sidePane", 1.5), ...sides("ICE PROTECT", "FWDW TEMP", "frontPane", 1.5),
    ...now.hydProxi > 0.5 || on(now.switchUnit) ? [{ group: "HYDRAULICS", text: "PROXI MAINT", colour: "green" } as const] : [],
  ];
}

/** Whether a line has come that nobody has looked at: SYSTEM MAINT on the engine display. */
export class News {
  private known: readonly string[] = [];

  /** What to tell, if anything: 1 for a new line, 0 when the page is opened. */
  step(found: readonly Told[], open: boolean): 0 | 1 | undefined {
    const texts = found.map(one => one.text), fresh = texts.some(one => !this.known.includes(one));
    this.known = texts;
    if (open && !this.open) {
      this.open = true;
      return 0;
    }
    this.open = open;
    return fresh && !open ? 1 : undefined;
  }
  private open = false;
}

/** Degrees of a brake from which its highest temperature is amber. */
const BURNT = 400;

/** The headings stay, a message is there only while it holds. */
export function maintenance(now: Now, chosen: Choices): Parts {
  const [outerLeft, innerLeft, innerRight, outerRight] = chosen.hottest, found = lines(now, chosen);
  const group = (title: Group, x: number, y: number): Parts => [words(title, x, y, left),
    found.filter(one => one.group === title).map(({ text, colour }, i) =>
      words(text, x, y + (i + 1) * ROW, { ...left, colour }))];
  return [
    group("FUEL", 44, 52), group("FLIGHT CONTROLS", 400, 52), group("ELECTR", 400, 176),
    group("CPCS", 44, 226), group("OXYGEN", 44, 326), group("ICE PROTECT", 44, 400), group("ENGINE", 400, 400),
    group("HYDRAULICS", 44, 540), words("MAX BRAKE TEMPERATURES", 44, 634, left),
    ([["L INB", innerLeft], ["L OUT", outerLeft], ["R INB", innerRight], ["R OUT", outerRight]] as const)
      .map(([name, degrees], i) => [words(name, 44, 662 + i * 27, left),
        // AOM volume 2, PDF page 715
        words(`${Math.max(0, Math.round(degrees))} \u00b0C`, 210, 662 + i * 27,
          { align: "right", colour: degrees >= BURNT ? "amber" : "white" })]),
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
