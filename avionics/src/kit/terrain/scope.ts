/** Our own radar picture on a screen: the ground that the antenna sees, painted line by line on a canvas under the
 * screen's words. In GMAP it takes the place of the simulator's map; in WX it lies over the simulator's rain. Without
 * the terrain's files nothing of it is shown, and the simulator's map stays (kit/weather.ts). */
import { COLOURS } from "../colours.ts";
import type { Beam } from "../weather.ts";
import { echo } from "./echo.ts";
import type { Ground } from "./ground.ts";
import { type Brush, paintLine } from "./paint.ts";
import { Sweep } from "./sweep.ts";

export type Seen = Beam;
type Sheet = Pick<HTMLCanvasElement, "width" | "height"> & {
  readonly style: Partial<CSSStyleDeclaration>;
  getContext(kind: "2d"): (Brush & Pick<CanvasRenderingContext2D, "clearRect">) | null;
};

/** The colours in the order of the returns: GMAP's from the Primus 660 manual, WX's those of rain. */
const GROUND = [COLOURS.cyan, COLOURS.yellow, COLOURS.magenta], WEATHER = [COLOURS.green, COLOURS.yellow, COLOURS.red];
const METRES = 1852, FEET = 0.3048;

export class TerrainScope {
  private readonly ground: Ground;
  private sheet?: Sheet;
  private sweep = new Sweep();
  private told = "";

  constructor(ground: Ground) {
    this.ground = ground;
  }

  /** Brings the picture `seconds` further, or hides it. The screen's size is in its drawing units, of which each takes
   * `dots` of the screen: the canvas has that many, for the simulator draws a canvas at its own size and does not
   * stretch it to its place. True when our picture stands for the simulator's. */
  show(beam: Beam | undefined, make: () => Sheet, wide: number, high: number, seconds: number, dots = 1): boolean {
    if (beam && this.ground.there !== true) this.ground.at(beam.lat, beam.lon);         // asks for the index
    if (!beam || this.ground.there !== true) {
      if (this.sheet) this.sheet.style.display = "none";
      this.told = "";
      // while the answer is on its way the simulator's map is not asked for
      return !!beam?.ground && this.ground.there === undefined;
    }
    const { x, y, radius, miles, open, lat, lon, heading, gain, tilt, altitude } = beam, weather = !beam.ground;
    const sheet = this.sheet ??= make(), on = sheet.getContext("2d");
    if (!on) return false;
    const wanted = [weather, miles, open, radius, dots].join(), middle = Math.round(radius * dots);
    if (wanted !== this.told) {
      this.told = wanted;
      sheet.width = sheet.height = middle * 2;
      on.clearRect(0, 0, middle * 2, middle * 2);
      this.sweep = new Sweep();
    }
    const share = (part: number, all: number) => `${part / all * 100}%`;
    Object.assign(sheet.style, { display: "", position: "absolute", left: share(x - radius, wide),
      top: share(y - radius, high), width: share(radius * 2, wide), height: share(radius * 2, high) });
    const from = { lat, lon, altitude: altitude * FEET };
    for (const { angle, sweep } of this.sweep.next(seconds, open)) {
      const levels = echo(this.ground, from, heading + angle, miles * METRES, { tilt, gain, weather },
        sweep * 512 + Math.round(angle));
      if (levels) {
        paintLine(on, middle, middle, angle, levels, weather ? WEATHER : GROUND, weather ? undefined : COLOURS.black);
      }
    }
    // what is painted on a canvas does not count as a change of the page there: kit/sim.ts
    sheet.style.opacity = sheet.style.opacity === "1" ? "0.999" : "1";
    return !weather;
  }
}
