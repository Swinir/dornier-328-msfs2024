/** The two engine pages of a radio management unit, for when the engine screen is dark (AOM volume 2, PDF pages 685 to
 * 688). The colours are those of the engine screen: rmu_watch.ts. */
import { cabinOf } from "../kit/air.ts";
import type { Colour } from "../kit/colours.ts";
import { NOTHING } from "../kit/fuel.ts";
import { works } from "../kit/health.ts";
import { blink, clamp } from "../kit/numbers.ts";
import type { Pen } from "../kit/pen.ts";
import { type Now, of, type Two } from "./rmu_sources.ts";
import { type Colours, Watch } from "./rmu_watch.ts";

interface Row { name: string; left: string; right: string; leftColour: Colour; rightColour: Colour }
const BOTH: readonly Two[] = [1, 2];

type Name = Parameters<typeof of>[1];

function row(name: string, now: Now, key: Name, places: number, step = 0.1 ** places,
  colours: readonly Colour[] = ["white", "white"]): Row {
  const [left, right] = BOTH.map(n => clamp(of(now, key, n), -999, 9999));
  const write = (value: number) => (Math.round(value / step) * step).toFixed(places);
  return { name, left: write(left), right: write(right), leftColour: colours[0], rightColour: colours[1] };
}

/** The fuel, amber when a gauge has failed: with a C when it is worked out, dashes when it is not known. */
function fuel(now: Now): Row {
  const known = row("FQ", now, "fuel", 0, 10), [one, two] = BOTH.map(n => of(now, "fuelShown", n));
  const told = (text: string, shown: number) => shown === NOTHING ? "----" : text + (shown ? "C" : "");
  const colour = (shown: number): Colour => shown ? "amber" : "white";
  return { ...known, left: told(known.left, one), right: told(known.right, two), leftColour: colour(one),
    rightColour: colour(two) };
}

/** `clock` in seconds lets a new message flash. */
export function enginesOf(now: Now, sheet: 1 | 2, watch = new Watch().step(now, 0), clock = 0) {
  const { cautions, news } = watch, coloured = (key: keyof Colours) => watch.colours.map(one => one[key]);
  const torque = BOTH.map(n => clamp(of(now, "tq", n), 0, 120));
  // dashes while the pressure is set by hand: PDF pages 121 and 122
  const { altitude, pressure } = cabinOf(now), byHand = now.cabinManual > 0.5;
  const cabin = byHand ? "-----" : String(Math.round(clamp(altitude, -9990, 99990) / 10) * 10);
  const rows = sheet === 1 ? [
    row("NP", now, "np", 1, 0.1, coloured("np")), row("ITT", now, "itt", 0, 1, coloured("itt")),
    row("NH", now, "nh", 1, 0.1, coloured("nh")),
    fuel(now),
    { name: "ALT DP", left: cabin, right: byHand ? "----" : clamp(pressure, -9, 99).toFixed(2),
      leftColour: "white", rightColour: "white" } satisfies Row,
  ] : [row("FF", now, "flow", 0, 10), row("OIL TEMP", now, "oilHeat", 0, 1, coloured("oilHeat")),
    row("OIL PRS", now, "oilPress", 0, 1, coloured("oilPress"))];
  // amber dashes for an engine of which neither channel tells anything: estimate
  const [left, right] = BOTH.map(n => works(now, "dauA", n) || works(now, "dauB", n));
  const told = rows.map((one): Row => one.name === "ALT DP" ? one : { ...one,
    ...(left ? {} : { left: "---", leftColour: "amber" }), ...(right ? {} : { right: "---", rightColour: "amber" }) });
  return {
    page: "engine" as const, sheet, rows: told, torque, known: [left, right], cautions, torqueColours: coloured("tq"),
    message: cautions.length > 0 && (!news || blink(clock)),
    igniting: [left, right].map((there, i) => there && of(now, "igniting", BOTH[i]) > 0.5),
  };
}

/** The torque scale: 0 to 120 %. */
const FOOT = 226, TOP = 66, high = (value: number) => FOOT - (FOOT - TOP) * value / 120;

export function drawEngines(pen: Pen, picture: ReturnType<typeof enginesOf>): void {
  const { sheet, rows, torque, known, torqueColours, message, igniting, cautions } = picture, size = 27, narrow = 0.88;
  const start = sheet === 1 ? 282 : 78;
  rows.forEach(({ name, left, right, leftColour, rightColour }, i) => {
    const y = start + i * 64;
    pen.text(left, 26, y, { size, narrow, align: "left", colour: leftColour });
    pen.text(name, 252, y, { size, narrow, colour: "cyan" });
    pen.text(right, 478, y, { size, narrow, align: "right", colour: rightColour });
  });
  if (sheet === 1) {
    torque.forEach((value, i) => {
      const x = i ? 412 : 72, way = i ? 1 : -1, edge = i ? x + 20 : x;
      pen.box(x, high(100), 20, FOOT - high(100), { fill: "green", bare: true });
      pen.box(x, TOP, 20, high(100) - TOP - 3, { fill: "red", bare: true });
      const y = high(value);
      if (known[i]) pen.shape([[edge + way * 4, y], [edge + way * 30, y - 11], [edge + way * 30, y + 11]],
        { fill: "white", bare: true });
      pen.text(known[i] ? value.toFixed(1) : "---", i ? 396 : 108, 146,
        { size, narrow, align: i ? "right" : "left", colour: known[i] ? torqueColours[i] : "amber" });
      if (igniting[i]) pen.text("IGN", i ? 422 : 82, 34, { size: 22, narrow });
    });
    pen.text("TQ", 252, 146, { size, narrow, colour: "cyan" });
    if (message) pen.text("MSG", 252, 612, { size, narrow, colour: "amber" });
  } else {
    cautions.forEach((words, i) => pen.text(words, 26, 284 + i * 44, { size, narrow, align: "left", colour: "amber" }));
  }
  pen.text(`PAGE ${sheet === 1 ? 2 : 1}`, 26, 654, { size: 22, narrow, align: "left" });
}
