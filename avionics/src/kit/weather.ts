/** The picture of the weather radar. The simulator draws it: it has a map that shows the rain ahead, or the ground, as
 * an image. That image lies under the canvas, and the canvas is cut open where the radar looks.
 *
 * The calls are those of the SDK's own framework (class BingComponent of @microsoft/msfs-sdk). They know no antenna:
 * the tilt changes nothing in the picture. What the radar's box does: systems/core/src/radar.rs. */
import type { Source } from "./display.ts";
import type { Listener } from "./facilities.ts";

/** What a screen asks for, in a field `under` of its picture. */
export interface Beam {
  readonly ground: boolean;                                 // a map of the ground instead of the rain
  readonly x: number;                                       // the aircraft on the screen, in its drawing units
  readonly y: number;
  readonly radius: number;                                  // how far the picture reaches there, ...
  readonly miles: number;                                   // and outside
  readonly open: number;                                    // degrees to each side
  readonly gain: number | undefined;                        // percent, none when preset
  readonly lat: number;
  readonly lon: number;
  readonly heading: number;                                 // true
  readonly tilt: number;                                    // degrees, up positive
  readonly altitude: number;                                // feet above the sea
}

/** What the box in the nose does: L:DO328_WXR_STATE. */
export const RADAR = { off: 0, warming: 1, forced: 2, ready: 3, failed: 4 } as const;
/** The modes by their numbers in L:DO328_WXR_MODE_1 and _2. */
export const MODES = ["STBY", "TEST", "WX", "GMAP"] as const;
export type Mode = typeof MODES[number];

/** What each pilot has chosen on the multifunction display, for the box and for the primary display of the same side:
 * L:DO328_WXR_<name>_<side>, told by mfd/radar.ts. */
export type Told = "MODE" | "RANGE" | "TILT" | "GAIN" | "SECTOR" | "TARGET" | "REACT";
/** That as sources. */
export const told = (side: number) => {
  const one = (name: Told) => [`L:DO328_WXR_${name}_${side === 2 ? 2 : 1}`, "number"] as const;
  return { wxrState: ["L:DO328_WXR_STATE", "number"], wxrMode: one("MODE"), wxrRange: one("RANGE"), wxrTilt: one("TILT"),
    wxrGain: one("GAIN"), wxrSector: one("SECTOR"), wxrTarget: one("TARGET"),
    wxrReact: one("REACT") } as const satisfies Readonly<Record<string, Source>>;
};

/** Rain in millimetres an hour up to which each colour goes: the usual steps of an airborne radar, 1, 4, 12 and 50.
 * AOM volume 2, PDF page 858, has only the colours and their order. */
const RAIN = [["00000000", 1], ["22e03aff", 4], ["fff04aff", 12], ["ff2a1eff", 50], ["f03cf0ff", 50]] as const;
/** The ground: water black, then a colour for each 2,500 ft of height. A real one shows what sends much back, which the
 * simulator does not tell: estimate. */
const GROUND = ["000000", "25d9f0", "fff04a", "f03cf0"], STEP = 2500;
/** A variable gain at one of its ends shows four times less or more than the preset one: estimate. */
const GAIN = 4;
/** Pixels of the simulator's image, and seconds after which it is told again where we are. */
const SHARP = 1024, AGAIN = 1;
const METRES = 1852;

/** The simulator's number for a colour: red first, lowest. */
export const colour = (hex: string): number =>
  hex.match(/../g)!.reduce((sum, part, i) => sum + parseInt(part, 16) * 256 ** i, 0);
/** With more gain less rain is enough. */
export const rates = (gain: number | undefined): number[] =>
  RAIN.map(([, most]) => most * GAIN ** ((50 - (gain ?? 50)) / 50));

type Image = Pick<HTMLImageElement, "src" | "style">;
type Call = (name: string, ...given: unknown[]) => unknown;
/** The simulator's class for a place, when the page has it. */
declare const LatLong: undefined | (new (lat: number, lon: number) => unknown);
const place = (lat: number, lon: number): unknown =>
  typeof LatLong === "undefined" ? { __Type: "LatLong", lat, long: lon } : new LatLong(lat, lon);

/** One map of the simulator for one screen. It is made when the radar is first shown, and rests while it is not. */
export class Scope {
  private readonly name: string;
  private readonly listen: () => Promise<Listener>;
  private readonly call: Call;
  private map: number | undefined;
  private asked = false;
  private image?: Image;
  private told = "";
  private at = 0;

  constructor(name: string, listen: () => Promise<Listener>, call: Call) {
    this.name = name;
    this.listen = listen;
    this.call = call;
  }

  /** Shows the beam in the image, which `make` gives once, or hides it. The screen's size is in its drawing units. */
  show(beam: Beam | undefined, make: () => Image, wide: number, high: number, now: number): void {
    if (!beam && !this.image) return;
    const { style } = this.image ??= make();
    if (!beam) {
      // Only our image goes. A map that the simulator was told to hide never sent a picture again, seen there on
      // 2026-12-31; the framework does not hide its own either.
      style.display = "none";
      return;
    }
    if (!this.asked) this.bind();
    const { x, y, radius, ground, heading } = beam, share = (part: number, all: number) => `${part / all * 100}%`;
    Object.assign(style, { display: "", position: "absolute", left: share(x - radius, wide), top: share(y - radius, high),
      width: share(radius * 2, wide), height: share(radius * 2, high),
      // the rain comes with the nose up, the ground with north up
      transform: ground ? `rotate(${-heading}deg)` : "" });
    if (this.map === undefined) return;
    this.choose(beam);
    if (Math.abs(now - this.at) < AGAIN) return;
    this.at = now;
    this.tell("SET_MAP_PARAMS", place(beam.lat, beam.lon), beam.miles * METRES);
  }

  private tell(name: string, ...given: unknown[]): void {
    this.call(name, this.map, ...given);
  }

  /** The simulator answers with the number of the map, and from then on with the address of each picture. */
  private bind(): void {
    this.asked = true;
    this.listen().then(from => {
      from.on("MapBinded", (one: { friendlyName?: string }, map: number) => {
        if (one?.friendlyName !== this.name || this.map !== undefined) return;
        this.map = map;
        this.tell("SHOW_MAP", true);
        this.tell("SET_MAP_RESOLUTION", SHARP, SHARP);
        this.tell("SET_MAP_CLEAR_COLOR", 0);
      });
      from.on("MapUpdated", (map: number, address: string) => {
        if (map === this.map && this.image && this.image.src !== address) this.image.src = address;
      });
      from.trigger?.("JS_BIND_BINGMAP", this.name, 0);
    }).catch(wrong => {
      this.asked = false;
      console.warn("DO328 radar: " + wrong);
    });
  }

  /** What is to be seen, told when it changes. */
  private choose({ ground, gain, open, miles }: Beam): void {
    const wanted = [ground, gain, open, miles].join();
    if (wanted === this.told) return;
    this.told = wanted;
    this.at = -AGAIN;
    this.tell("SET_MAP_HEIGHT_COLORS", ground ? GROUND.map(colour) : [0, 0]);
    this.tell("SET_MAP_ALTITUDE_RANGE", -STEP, STEP * (GROUND.length - 1));
    this.tell("SET_MAP_WEATHER_RADAR_COLORS", RAIN.map(([hex]) => colour(hex)), rates(gain));
    this.tell("SHOW_MAP_WEATHER", ground ? LOOKS.off : LOOKS.ahead, open * Math.PI / 90);
  }
}
/** No weather, and weather in a sector ahead: EWeatherRadar of the simulator's netbingmap.js. They are words; with a
 * number it draws nothing and says nothing, seen in the simulator on 2026-12-31. */
const LOOKS = { off: "Off", ahead: "Horizontal" } as const;
