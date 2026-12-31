/** The sums of the page Runway: speeds, and how much runway a take-off and a landing need. Pounds, metres, knots, feet
 * and Celsius, as the crew's papers have them.
 *
 * The landing is read off the charts of AOM volume 1 (PDF pages 368 to 371). For the take-off there is no chart: it is
 * fitted to the distance at the greatest weight (data/do328-110.json) and to the airport table on PDF page 315, whose
 * limits it gives back within 2.5 %. Speeds between the few known ones are estimates. */
import { takeOffTorque } from "../../avionics/src/kit/torque.ts";

const POUNDS = 2.20462;
/** Pounds: the greatest weights for take-off and landing by structure, and the least in flight. */
export const MOST = { takeoff: 30843, landing: 29167, least: 20723 };

/** Pairs of a place and its value; past the ends the value stays (`held`) or goes on straight. */
type Line = readonly (readonly [number, number])[];
function read(line: Line, at: number, held = false): number {
  let i = line.findIndex(([place]) => place >= at);
  if (held && (i === 0 || i < 0)) return line[i < 0 ? line.length - 1 : 0][1];
  i = i < 1 ? (i < 0 ? line.length - 1 : 1) : i;
  const [[a, low], [b, high]] = [line[i - 1], line[i]];
  return low + (high - low) * (at - a) / (b - a);
}

export type Flaps = 20 | 32;
export interface Field {
  /** Metres of runway, feet of pressure height, Celsius, knots of wind from ahead, percent upwards. */
  readonly length: number; readonly height: number; readonly celsius: number; readonly wind: number;
  readonly slope: number; readonly wet: boolean;
}

/** VREF of flaps 32: 101 kt at 11,000 kg and 109 at 13,200 (data sheet). That it does not get lower is an estimate from
 * the bend in the landing chart. Flaps 20: estimate, so much faster; no source gives both. */
const SLOWEST = 101, FLAPS_20 = 8;
/** VFLO is VREF of flaps 20 plus this: AOM volume 1, PDF page 299. */
const FLAPLESS = 25;
/** VMCA is 105 kt, and V2 must be a tenth over it. */
const SAFE = 116;

export const reference = (pounds: number, flaps: Flaps): number =>
  Math.round(Math.max(SLOWEST, 109 + (pounds / POUNDS - 13200) * 8 / 2200) + (flaps === 20 ? FLAPS_20 : 0));
export const flapless = (pounds: number): number => reference(pounds, 20) + FLAPLESS;
/** V2 is 119 kt at 11,710 kg and 133 at the greatest weight, V1 and VR as far below as in the flight test of 1995.
 * VSEC is 122 kt light and 137 heavy; at which weights is an estimate. */
export function speeds(pounds: number): { v1: number; vr: number; v2: number; vsec: number } {
  const kilos = pounds / POUNDS, v2 = Math.round(Math.max(SAFE, 119 + (kilos - 11710) * 14 / 2280));
  return { v1: v2 - 7, vr: v2 - 2, v2, vsec: Math.round(read([[10500, 122], [13990, 137]], kilos, true)) };
}

/** Of the air at sea level on a standard day. */
export function density(feet: number, celsius: number): number {
  return (1 - 6.8756e-6 * feet) ** 5.2559 * 288.15 / (celsius + 273.15);
}
/** Pounds under which V2 is held up by VMCA: from there on the distance shrinks with the weight alone. An estimate. */
const HELD = 24740;
/** Metres to 35 ft, an engine failure at V1 counted in: flaps 12, dry. */
export function takeOff(pounds: number, field: Field, packs: boolean): number {
  const { height, celsius, wind, slope } = field, light = Math.min(pounds / HELD, 1);
  const air = density(height, celsius) ** -1.55 * (takeOffTorque(height, celsius, packs) / 100) ** -0.64;
  // each knot from ahead counts half and from behind one and a half times, as in the airport table
  return 1090 * (Math.max(pounds, HELD) / MOST.takeoff) ** 1.8 * light * air * (1 + 0.0154 * slope)
    * (wind > 0 ? 1 - 0.004 * wind : 1 - 0.0195 * wind);
}
/** The greatest weight that still climbs well enough on one engine. Known at one airport only, from 42 to 48 degrees;
 * that it goes with the torque alone is an estimate. */
export const climbs = (field: Field, packs: boolean): number =>
  Math.min(MOST.takeoff, 30721 * (takeOffTorque(field.height, field.celsius, packs) / 80.5) ** 1.04);
/** The greatest weight for this runway; 0 when even the lightest aircraft needs more. */
export function heaviest(field: Field, packs: boolean): number {
  let [light, heavy] = [MOST.least, MOST.takeoff];
  if (takeOff(light, field, packs) > field.length) return 0;
  if (takeOff(heavy, field, packs) <= field.length) return heavy;
  while (heavy - light > 1) {
    const middle = (light + heavy) / 2;
    if (takeOff(middle, field, packs) > field.length) heavy = middle;
    else light = middle;
  }
  return light;
}

/** The landing charts, a line for each 2,000 ft of pressure height from sea level: tonnes and metres. */
const DRY: Readonly<Record<Flaps, readonly Line[]>> = {
  20: [[[10, 640], [11.25, 655], [13.6, 738]], [[10, 659], [11.1, 672], [13.6, 768]],
    [[10, 678], [10.85, 690], [13.6, 801]], [[10, 698], [10.42, 704], [13.6, 835]], [[10, 710], [13.6, 872]],
    [[10, 739], [13.6, 915]], [[10, 771], [13.25, 937], [13.6, 962]],
    [[10, 805], [12.75, 955], [13.2, 981], [13.6, 1013]]],
  32: [[[10, 608], [11.2, 624], [13.6, 713]], [[10, 627], [11, 642], [13.6, 743]],
    [[10, 647], [10.7, 657], [13.6, 777]],
    [[10, 662], [10.42, 672], [13.6, 813]], [[10, 682], [13.6, 850]], [[10, 714], [13.6, 890]],
    [[10, 746], [13.6, 934]], [[10, 782], [13.6, 981]]],
};
const ICE: Readonly<Record<Flaps, readonly Line[]>> = {
  20: [[[10, 698], [13.6, 870]], [[10, 727], [13.6, 910]], [[10, 758], [13.6, 952]], [[10, 791], [13.6, 998]],
    [[10, 826], [13.2, 1020], [13.6, 1052]], [[10, 864], [13.1, 1065], [13.6, 1112]],
    [[10, 906], [12.9, 1111], [13.6, 1181]], [[10, 951], [12.5, 1137], [13.1, 1202]]],
  32: [[[10, 657], [13.6, 835]], [[10, 686], [13.6, 874]], [[10, 717], [13.6, 917]], [[10, 751], [13.6, 963]],
    [[10, 787], [13.6, 1013]], [[10, 827], [13.6, 1067]], [[10, 869], [13.6, 1126]], [[10, 914], [13.6, 1192]]],
};
/** Metres more with 10 kt from behind and less with 30 kt from ahead, by the metres without wind. */
const BEHIND: Readonly<Record<Flaps, Line>> = {
  20: [[600, 118], [700, 128], [800, 141], [900, 168], [1000, 199]],
  32: [[600, 132], [700, 143], [800, 152], [900, 160], [1000, 170]],
};
const AHEAD: Readonly<Record<Flaps, Line>> = {
  20: [[600, 107], [700, 117], [800, 124], [900, 134], [1000, 146]],
  32: [[600, 120], [700, 128], [800, 136], [900, 145], [1000, 149]],
};
/** Metres more with 2 % downwards, and less with 2 % upwards. */
const DOWN: Line = [[600, 21], [700, 25], [800, 30], [900, 36], [1000, 42]];
const UP: Line = [[600, 19], [700, 23], [800, 28], [900, 32], [1000, 37]];

/** Metres from 50 ft to standing, dry, both engines in full reverse, as a crew can fly it at best. The chart is that
 * without ground spoilers: with it the airport table on PDF page 320 comes out. `iced`: the boots are at work. */
export function landing(pounds: number, field: Field, flaps: Flaps, iced = false): number {
  const lines = (iced ? ICE : DRY)[flaps], tonnes = pounds / POUNDS / 1000;
  const level = Math.min(Math.max(field.height, 0) / 2000, lines.length - 1), low = Math.min(Math.floor(level), 6);
  const near = read(lines[low], tonnes), still = near + (read(lines[low + 1], tonnes) - near) * (level - low);
  const { wind, slope } = field;
  const blown = still + (wind < 0 ? read(BEHIND[flaps], still) * -wind / 10 : -read(AHEAD[flaps], still) * wind / 30);
  return blown + (slope < 0 ? read(DOWN, blown) * -slope / 2 : -read(UP, blown) * slope / 2);
}
/** How much of the runway a landing may take by plan: 60 % under the American rules, with which the airport table comes
 * out, and 70 % for propeller aircraft under the European ones. A wet runway needs 15 % more. */
export type Rule = 60 | 70;
export const planned = (metres: number, wet: boolean, rule: Rule): number => metres * 100 / rule * (wet ? 1.15 : 1);

/** Failures that make the landing longer, from the quick reference handbook: the knots over VREF, and the factor for
 * flaps 20 and 32 (none: not with these flaps). `least`: not slower than this. */
export interface Trouble {
  readonly name: string; readonly page: number; readonly more: number; readonly times: Readonly<Record<Flaps, number>>;
  readonly least?: number;
}
export const TROUBLES: readonly Trouble[] = [
  { name: "None", page: 0, more: 0, times: { 20: 1, 32: 1 } },
  { name: "Anti-skid off", page: 188, more: 0, times: { 20: 1.1, 32: 1.3 } },
  { name: "Anti-skid and steering off", page: 168, more: 0, times: { 20: 1.15, 32: 1.35 } },
  { name: "All hydraulics lost", page: 191, more: 10, times: { 20: 1.25, 32: 1.45 } },
  { name: "Aileron disconnect", page: 115, more: 10, times: { 20: 1, 32: 1 } },
  { name: "Elevator disconnect", page: 116, more: 20, times: { 20: 1.1, 32: 0 } },
  { name: "Flaps uneven, 12 to 20", page: 121, more: 15, times: { 20: 1.1, 32: 0 } },
  { name: "No flaps", page: 122, more: FLAPLESS, times: { 20: 1.25, 32: 0 } },
  { name: "Pusher does not reset", page: 125, more: 20, times: { 20: 1.2, 32: 1.2 } },
  { name: "Fuel uneven", page: 152, more: 0, times: { 20: 1.2, 32: 0 }, least: 120 },
];
