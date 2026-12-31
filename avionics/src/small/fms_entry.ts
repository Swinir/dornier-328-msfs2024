/** What the pilot may type on a line of the plan, and what it means in the navigation data. Forms: issue #41, section
 * 4; latitude and longitude from AOM volume 2, PDF page 916, their form an estimate. */
import { beyond, course, meeting, type Spot } from "../kit/geo.ts";
import type { Limit } from "../kit/route.ts";
import { type Base, type Facility, type Leg, Refused, type Runway } from "./fms_base.ts";

/** Two beacons of one name this close, in miles, are one place: estimate. */
const TOGETHER = 1;

export type Entry =
  | { readonly kind: "place"; readonly ident: string }
  | { readonly kind: "airway"; readonly name: string; readonly end: string }
  | { readonly kind: "bearing"; readonly ident: string; readonly bearing: number; readonly miles: number }
  | { readonly kind: "cross"; readonly idents: readonly [string, string]; readonly bearings: readonly [number, number] }
  | { readonly kind: "spot"; readonly spot: Spot };

const degrees = (words: string): number | undefined => {
  const value = /^\d{1,3}(\.\d)?$/.test(words) ? Number(words) : NaN;
  return value <= 360 ? value : undefined;
};
const PLACE = /^\*?[A-Z0-9]{1,5}$/;

/** What was typed, or nothing for a form that the unit does not know. */
export function parse(entry: string): Entry | undefined {
  if (PLACE.test(entry)) return { kind: "place", ident: entry };
  const way = /^([A-Z0-9]{2,6})\.([A-Z0-9]{1,5})$/.exec(entry);
  if (way) return { kind: "airway", name: way[1], end: way[2] };
  const spot = /^([NS])(\d\d)(\d\d(?:\.\d)?)([EW])(\d{3})(\d\d(?:\.\d)?)$/.exec(entry);
  if (spot) {
    const lat = (Number(spot[2]) + Number(spot[3]) / 60) * (spot[1] === "S" ? -1 : 1);
    const lon = (Number(spot[5]) + Number(spot[6]) / 60) * (spot[4] === "W" ? -1 : 1);
    return Number(spot[3]) < 60 && Number(spot[6]) < 60 && Math.abs(lat) <= 90 && Math.abs(lon) <= 180
      ? { kind: "spot", spot: { lat, lon } } : undefined;
  }
  const [one, first, other, second, ...more] = entry.split("/"), bearing = degrees(first ?? "");
  if (more.length || !PLACE.test(one) || bearing === undefined || other === undefined) return undefined;
  if (second === undefined) {
    const miles = /^\d{1,3}(\.\d)?$/.test(other) ? Number(other) : 0;
    return miles > 0 ? { kind: "bearing", ident: one, bearing, miles } : undefined;
  }
  const across = degrees(second);
  return across !== undefined && PLACE.test(other) ? { kind: "cross", idents: [one, other], bearings: [bearing,
    across] }
    : undefined;
}

/** A place as it is typed: N4730.5E00812.3. */
export function written({ lat, lon }: Spot): string {
  const part = (value: number, long: number) => {
    const tenths = Math.round(Math.abs(value) * 600), minutes = tenths % 600;
    return String(Math.floor(tenths / 600)).padStart(long, "0") + (minutes / 10).toFixed(1).padStart(4, "0");
  };
  return `${lat < 0 ? "S" : "N"}${part(lat, 2)}${lon < 0 ? "W" : "E"}${part(lon, 3)}`;
}

export interface Limits { readonly feet?: number; readonly limit?: Limit; readonly speed?: number }
/** The limits of a place: 120/ is a speed, 5000, /5000 or FL180 a height, 120/5000 both. A or B behind the height for
 * at or above, at or below: an estimate for this unit, as on others of its family. */
export function limits(entry: string): Limits | undefined {
  const parts = /^(?:(\d{2,3})?\/)?(?:(FL)?(\d{2,5})([AB])?)?$/.exec(entry);
  if (!parts || !parts[1] && !parts[3]) return undefined;
  const [, speed, level, figures, letter] = parts, feet = Number(figures) * (level ? 100 : 1);
  if (figures && (level ? figures.length !== 3 : figures.length < 3) || feet > 45000 || Number(speed) > 340) {
    return undefined;
  }
  const kind: Limit = letter === "A" ? "above" : letter === "B" ? "below" : "at";
  return { ...(figures && { feet, limit: kind }), ...(speed && { speed: Number(speed) }) };
}

export const legOf = ({ icaoStruct, lat, lon }: Facility): Leg =>
  ({ part: "enroute", ident: icaoStruct.ident.trim(), at: { lat, lon }, icao: icaoStruct });

/** Finds what was typed. The pilot's own places are kept here by their names. */
export class Finder {
  private readonly base: Base;
  private readonly mine = new Map<string, Leg>();
  /** Asks the pilot which one of several places is meant. */
  private readonly choose: (found: readonly Facility[]) => Promise<Facility>;

  constructor(base: Base, choose: Finder["choose"] = async ([nearest]) => nearest) {
    this.base = base;
    this.choose = choose;
  }

  private async place(ident: string, near?: Spot): Promise<Facility> {
    const own = this.mine.get(ident);
    if (own) return { icaoStruct: own.icao!, ...own.at! };
    const found = await this.base.find(ident, near);
    if (!found.length) throw new Refused("NOT IN DATA BASE");
    const others = found.filter((one, i) => found.slice(0, i).every(other => course(one, other).distance > TOGETHER));
    return others.length > 1 ? this.choose(others) : found[0];
  }

  /** Our own places are named after the place that they were made from: * and its last two letters, then a number. The
   * manual's pictures show such names, AOM volume 2, PDF pages 813 and 923; the rule behind them is an estimate. */
  private own(from: string, spot: Spot): Leg {
    const start = "*" + from.replace("*", "").slice(-2).padStart(2, "W");
    let n = 1;
    while (this.mine.has(start + String(n).padStart(2, "0")) && n < 99) n++;
    const ident = start + String(n).padStart(2, "0");
    const leg: Leg = { part: "enroute", ident, at: spot, icao: this.base.own(ident, spot) };
    this.mine.set(ident, leg);
    return leg;
  }

  /** An airport, for the ends of the plan: LSZB, or LSZB.RW14 with its runway. */
  async airport(entry: string, near?: Spot): Promise<{ leg: Leg; facility: Facility; runway?: Runway }> {
    const parts = /^([A-Z0-9]{2,5})(?:\.(?:RW)?(\d\d?[LRC]?))?$/.exec(entry);
    if (!parts) throw new Refused("INVALID ENTRY");
    const found = (await this.base.find(parts[1], near)).find(one => one.icaoStruct.type === "A");
    const facility = found && await this.base.load(found.icaoStruct);
    if (!facility) throw new Refused("NOT IN DATA BASE");
    if (!parts[2]) return { leg: legOf(facility), facility };
    const name = "RW" + (/^\d\D?$/.test(parts[2]) ? "0" : "") + parts[2];
    const runway = this.base.runways(facility).find(one => one.name === name);
    if (!runway) throw new Refused("RUNWAY NOT FOUND");
    return { leg: legOf(facility), facility, runway };
  }

  /** The legs of an airway from a place on it to its end. */
  async airway(name: string, from: Leg | undefined, end: string): Promise<Leg[]> {
    const all = from?.icao && from.icao.type !== "A" ? await this.base.airway(name, from.icao) : undefined;
    const start = all ? all.findIndex(one => one.icaoStruct.ident.trim() === from!.ident) : -1;
    if (!all || start < 0) throw new Refused("WAYPOINT NOT FOUND");
    const goal = all.findIndex((one, i) => i !== start && one.icaoStruct.ident.trim() === end);
    if (goal < 0) throw new Refused("ENDING WPT NOT FOUND");
    const between = goal > start ? all.slice(start + 1, goal + 1) : all.slice(goal, start).reverse();
    return between.map(one => ({ ...legOf(one), via: name }));
  }

  /** The legs that an entry stands for, after the place `from`. */
  async legs(words: string, from: Leg | undefined): Promise<Leg[]> {
    const entry = parse(words), near = from?.at;
    if (!entry) throw new Refused("INVALID ENTRY");
    switch (entry.kind) {
      case "place": return [legOf(await this.place(entry.ident, near))];
      case "airway": return this.airway(entry.name, from, entry.end);
      case "spot": return [this.own("", entry.spot)];
      case "bearing": {
        const place = await this.place(entry.ident, near), bearing = entry.bearing + this.base.variation(place);
        return [this.own(entry.ident, beyond(place, bearing, entry.miles))];
      }
      case "cross": {
        const [one, other] = await Promise.all(entry.idents.map(ident => this.place(ident, near)));
        const [first, second] = entry.bearings, spot = meeting(one, first + this.base.variation(one),
          other, second + this.base.variation(other));
        if (!spot) throw new Refused("INVALID ENTRY");
        return [this.own(entry.idents[0], spot)];
      }
    }
  }
}
