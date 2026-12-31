/** The traffic on the arc: AOM volume 2, PDF pages 882 to 885. */
import type { Colour } from "../kit/colours.ts";
import { type Chart, project } from "../kit/geo.ts";
import { clamp } from "../kit/numbers.ts";
import { type Pen, polar } from "../kit/pen.ts";
import { SLOTS, TESTS } from "../kit/traffic.ts";
import { ARC } from "./layout.ts";
import { on, type Now } from "./sources.ts";

/** How much one matters, by the numbers of `Seen` in systems/core/src/traffic/tracks.rs. */
export const OTHER = 1, NEAR = 2, ALERT = 3, THREAT = 4;
/** Feet above and below for NORMAL, ABOVE and BELOW: page 882. */
const VIEWS = [[2700, 2700], [7000, 2700], [2700, 7000]] as const;

export interface Other {
  readonly x: number;
  readonly y: number;
  readonly seen: number;
  readonly tag: string;
  readonly over: boolean;                                   // the tag stands over the symbol
  readonly way: number;                                     // 1 it climbs, -1 it descends
}

/** The picture of the self test: bearing, nautical miles, how much it matters, feet above, climb. The manual shows no
 * figures; these are an estimate. */
const SIZE = 10;                                            // half of a symbol
const PATTERN = [[-90, 2, ALERT, -200, 1], [90, 2, THREAT, 200, 0], [33, 3.6, NEAR, -1000, -1],
  [-33, 3.6, OTHER, 1000, 0]] as const;

/** The part of the glass that is free for them, as in draw_map.ts. */
const inside = (x: number, y: number): boolean => Math.hypot(x - ARC.x, y - ARC.y) < ARC.full
  && (Math.abs(x - ARC.x) <= 275 && y <= 496 || x >= 120 && x <= 576 && y <= 556);

/** Hundreds of feet above or below us, or the flight level. */
function tagged(above: number, pressure: number | undefined): string {
  if (pressure !== undefined) return String(Math.max(0, Math.round((pressure + above) / 100))).padStart(3, "0");
  const hundreds = Math.round(above / 100), figure = String(Math.min(99, Math.abs(hundreds))).padStart(2, "0");
  return (hundreds > 0 ? "+" : hundreds < 0 ? "-" : "") + figure;
}

export function others(now: Now, chart: Chart): Other[] {
  if (Math.round(now.trafficState) === TESTS) {
    return PATTERN.map(([bearing, miles, seen, above, way]) => {
      const [x, y] = polar(chart.x, chart.y, bearing, miles * chart.scale);
      return { x, y, seen, way, tag: tagged(above, undefined), over: above >= 0 };
    }).filter(({ x, y }) => inside(x, y));
  }
  const all = SLOTS.map(at => {
    const code = Math.round(now[`otherSeen${at}`]);
    return { seen: code % 10, way: Math.floor(code / 10) - 1, above: now[`otherAlt${at}`] - now.trueAltitude,
      lat: now[`otherLat${at}`], lon: now[`otherLon${at}`] };
  }).filter(one => one.seen > 0);
  const alerts = all.some(one => one.seen >= ALERT);
  const [up, down] = VIEWS[Math.round(now.trafficView)] ?? VIEWS[0];
  // an alert brings the heights above and below us back: page 882
  const pressure = on(now.trafficLevels) && !alerts ? now.pressureAltitude : undefined;
  const seen = all.filter(one => one.seen >= ALERT || one.above <= up && one.above >= -down);
  return seen.map((one): Other | undefined => {
    let [x, y] = project(chart, one);
    const whole = [[0, -SIZE], [SIZE, 0], [0, SIZE], [-SIZE, 0]].every(([far, high]) => inside(x + far, y + high));
    if (!whole && one.seen < ALERT) return undefined;
    if (!inside(x, y)) {
      // half of the symbol at the edge: page 884. The edge cuts it, as it stands right on it
      const [far, high] = [x - chart.x, y - chart.y], long = Math.hypot(far, high);
      let out = Math.min(long, ARC.full - 1);
      const place = () => [chart.x + far / long * out, chart.y + high / long * out] as const;
      while (out > 0 && !inside(...place())) out -= 1;
      [x, y] = place();
    }
    return { x, y, seen: one.seen, way: one.way, tag: tagged(one.above, pressure), over: one.above >= 0 };
  }).filter((one): one is Other => !!one).sort((a, b) => a.seen - b.seen);
}

const COLOURS: Readonly<Record<number, Colour>> = { [ALERT]: "amber", [THREAT]: "red" };
export function drawOthers(pen: Pen, all: readonly Other[]): void {
  for (const { x, y, seen, tag, over, way } of all) {
    const colour = COLOURS[seen] ?? "cyan", full = { colour, fill: colour, width: 2 } as const;
    if (seen === THREAT) pen.box(x - SIZE, y - SIZE, 2 * SIZE, 2 * SIZE, full);
    else if (seen === ALERT) pen.arc(x, y, SIZE, 0, 360, full);
    else {
      pen.shape([[x, y - SIZE], [x + SIZE, y], [x, y + SIZE], [x - SIZE, y]],
        seen === NEAR ? full : { colour, fill: "black", width: 2 });
    }
    // at the edge of the glass the figures keep inside
    pen.text(tag, clamp(x, ARC.x - 250, ARC.x + 250), y + (over ? -21 : 22), { colour, size: 17 });
    if (!way) continue;
    const at = x + SIZE + 9, tip = y - way * 10;
    pen.line([[at, y + way * 10], [at, tip]], { colour, width: 2 });
    pen.line([[at - 5, tip + way * 7], [at, tip], [at + 5, tip + way * 7]], { colour, width: 2 });
  }
}
