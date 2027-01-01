/** What comes back to the radar along one direction of the antenna.
 *
 * Ground: the backscatter of each square metre follows the constant-gamma model, gamma times the sine of the grazing
 * angle (S. Salie, thesis, University of Cape Town 2016, table 3.1, for gamma at 10 GHz). The beam is a pencil: its
 * pattern across height decides what of the ground it lights, a hill in front hides what is behind it, and the earth
 * falls away. How many decibels make a colour, and every figure marked so, is an estimate: the Primus 660 pilot's
 * manual gives only the order of the colours. */
import type { Spot } from "./ground.ts";

export interface Terrain { at(lat: number, lon: number): Spot | undefined }
/** What the pilot has set. `gain` is 0 to 100 by hand, left out when preset; `weather` is WX, else GMAP. */
export interface Antenna { readonly tilt: number; readonly gain?: number; readonly weather: boolean }
export interface From { readonly lat: number; readonly lon: number; readonly altitude: number }

/** Steps along the range. */
export const BINS = 160;
/** Degrees across the beam at half power: a 12 in flat antenna. Which one the Dornier carries is not known: estimate. */
export const BEAM = 7.9;
/** Radius of the earth as a radar beam sees it, four thirds of the real one. */
const EARTH = 6371000 * 4 / 3;
/** Decibels of gamma: farmland, plus one for each degree that the ground slopes up to 10, town, calm water. Estimates
 * within the thesis's table. */
const LAND = -16, ROUGH = 10, TOWN = -3, WATER = -35;
/** Decibels from which a return has the first, second and third colour, and the miles up to which the receiver makes up
 * for the range (STC): estimates. */
const SHOWN = { ground: { from: [-33, -24, -15], even: 60 }, weather: { from: [-28, -20, -13], even: 30 } };
/** Decibels of the gain by hand at either end. Estimate. */
const GAIN = 20;
/** The rays that stand for the width of the beam: degrees to the side, and weight. */
const RAYS = [[-BEAM / 4, 0.25], [0, 0.5], [BEAM / 4, 0.25]] as const;
const METRES = 1852, TURN = Math.PI / 180;
const ratio = (decibels: number) => 10 ** (decibels / 10);

/** A number from -1 to 1 that is always the same for the same step of the same sweep. */
function grain(step: number, seed: number): number {
  let mixed = Math.imul(step + 1, 0x9e3779b1) ^ Math.imul(seed + 7, 0x85ebca6b);
  mixed = Math.imul(mixed ^ mixed >>> 15, 0x2c1b3c6d);
  return ((mixed ^ mixed >>> 13) >>> 0) / 0x80000000 - 1;
}

/** Adds to `power` what one ray brings back. False when a part of the ground has not come. */
function ray(ground: Terrain, from: From, bearing: number, step: number, tilt: number, weight: number,
  power: Float32Array): boolean {
  const north = Math.cos(bearing * TURN) / (60 * METRES), east = Math.sin(bearing * TURN) / (60 * METRES);
  let horizon = -Math.PI / 2, before: number | undefined, whole = true;
  for (let bin = 0; bin < BINS; bin++) {
    const far = (bin + 0.5) * step, lat = from.lat + far * north;
    const spot = ground.at(lat, from.lon + far * east / Math.max(0.05, Math.cos((from.lat + lat) / 2 * TURN)));
    if (!spot) {
      whole = false;                                        // the rest of the line is still asked for
      continue;
    }
    const { water, town } = spot, wet = water >= 0.5;
    // water lies as the shore before it: what is stored under a lake or the sea is not its surface
    const height = wet ? before ?? 0 : spot.height, slope = Math.atan((height - (before ?? height)) / step);
    if (!wet) before = height;
    const angle = Math.atan((height - far * far / (2 * EARTH) - from.altitude) / far);
    if (angle <= horizon) continue;                          // behind something nearer
    horizon = angle;
    const grazing = slope - angle - far / EARTH;             // the ground far off has turned with the earth
    if (grazing <= 0) continue;
    const off = (angle / TURN - tilt) / BEAM;
    const land = (1 - town) * ratio(LAND + Math.min(ROUGH, Math.abs(slope) / TURN)) + town * ratio(TOWN);
    // two ways through the antenna: 3 dB down at half the beam's width, twice
    power[bin] += weight * ((1 - water) * land + water * ratio(WATER)) * Math.sin(grazing) * ratio(-24.08 * off * off);
  }
  return whole;
}

/** The colour of each step along `range` metres, 0 none to 3, in the direction `bearing` from true north; undefined
 * while the ground is not there. `seed` gives the grain of a real echo, another for each line and sweep. */
export function echo(ground: Terrain, from: From, bearing: number, range: number, antenna: Antenna,
  seed?: number): Uint8Array | undefined {
  const power = new Float32Array(BINS), step = range / BINS;
  let whole = true;
  for (const [aside, weight] of RAYS) {
    whole = ray(ground, from, bearing + aside, step, antenna.tilt, weight, power) && whole;
  }
  if (!whole) return undefined;
  const { from: colours, even } = antenna.weather ? SHOWN.weather : SHOWN.ground;
  const gain = antenna.gain === undefined ? 0 : (antenna.gain - 50) / 50 * GAIN;
  return Uint8Array.from(power, (value, bin) => {
    if (value <= 0) return 0;
    const miles = (bin + 0.5) * step / METRES;
    const level = 10 * Math.log10(value) + gain - (miles > even ? 30 * Math.log10(miles / even) : 0)
      + (seed === undefined ? 0 : 3 * grain(bin, seed));
    return level >= colours[2] ? 3 : level >= colours[1] ? 2 : level >= colours[0] ? 1 : 0;
  });
}
