/** What the flight management unit reckons of speeds, times and fuel, by the second of the three ways that Honeywell's
 * manual of the same family has: the pilot's speeds and fuel flow (issue #41, section 6).
 *
 * The figures are those of the 328's own operating manual, volume 1, PDF pages 321 to 330: standard air, bleed on,
 * de-icing off. Its table of trips fits, within 1 percent, a cruise all the way and a surplus for the climb. */
import { casOf, machOf, trueOf } from "../kit/airspeed.ts";
import { course, type Spot } from "../kit/geo.ts";
import { clamp } from "../kit/numbers.ts";
import { vref } from "../kit/vref.ts";
import type { Place } from "./fms_plan.ts";
import type { Now } from "./fms_sources.ts";

const POUND = 0.45359237;
/** A trip of 500 and one of 1,400 NM: minutes, and pounds of fuel at 24,000 and at 28,000 lb. */
const LEVELS = [
  { feet: 17000, minutes: [103, 283], light: [2380, 6250], heavy: [2430, 6370] },
  { feet: 25000, minutes: [105, 285], light: [2040, 5120], heavy: [2140, 5340] },
  { feet: 31000, minutes: [107, 287], light: [1900, 4590], heavy: [2040, 4910] },
] as const;
const SHORT = 500, LONG = 1400, LIGHT = 24000, HEAVY = 28000;
/** Knots, true, that the table was made for. */
export const CRUISE = (LONG - SHORT) / (LEVELS[0].minutes[1] - LEVELS[0].minutes[0]) * 60;
/** The most that may be typed: limits.vmo, limits.mmo and performance.service_ceiling of the data sheet. */
export const MOST = { cas: 270, mach: 0.59, feet: 31000 } as const;
/** Kilograms: empty, with crew; the data sheet's estimate. */
export const EMPTY_WEIGHT = 9160;
/** Miles of climb for 1,000 ft, over which the surplus of the climb is spread: estimate. */
const CLIMBING = 2.4;
/** Minutes of cruise that stay in the tanks: page 321 has 30 or 45. */
export const RESERVE = 45;
/** Honeywell's manual: the departure's speed until 4 miles and 2,500 ft from the airport, the approach's from 15 miles
 * before the destination. */
const NEAR = { cas: 200, up: 2500, out: 4, home: 15 } as const;

/** What the table says, between its rows along a line and beyond them along the same one. */
export function table(feet: number, kilos: number): { flow: number; surplus: number; minutes: number } {
  const row = (one: typeof LEVELS[number]) => {
    const share = (kilos / POUND - LIGHT) / (HEAVY - LIGHT);
    const [short, long] = [0, 1].map(i => one.light[i] + (one.heavy[i] - one.light[i]) * share);
    const mile = (long - short) / (LONG - SHORT);
    return { flow: mile * CRUISE * POUND, surplus: (short - mile * SHORT) * POUND,
      minutes: one.minutes[0] - SHORT / CRUISE * 60 };
  };
  const at = feet <= LEVELS[1].feet ? 0 : 1, [low, high] = [LEVELS[at], LEVELS[at + 1]];
  const share = (feet - low.feet) / (high.feet - low.feet), [one, other] = [row(low), row(high)];
  const mid = (what: "flow" | "surplus" | "minutes") => one[what] + (other[what] - one[what]) * share;
  // no climb, no surplus: under the lowest row both go to nothing with the height
  const part = clamp(feet / LEVELS[0].feet, 0, 1);
  return feet >= LEVELS[0].feet ? { flow: mid("flow"), surplus: mid("surplus"), minutes: mid("minutes") }
    : { flow: mid("flow"), surplus: one.surplus * part, minutes: one.minutes * part };
}

export interface Speed { readonly cas?: number; readonly mach?: number }
export type Phase = "departure" | "climb" | "cruise" | "descent" | "approach";
export interface Ahead { readonly seconds: number; readonly fuel: number }

/** The slower of the two at this height; the manual's cruise when none was typed. */
const indicated = ({ cas, mach }: Speed, feet: number): number =>
  Math.min(cas ?? Infinity, mach === undefined ? Infinity : casOf(mach, feet));

const FIRST = {
  climb: { cas: 200, mach: 0.4 } as Speed, cruise: undefined as Speed | undefined,
  descent: { cas: 265, mach: 0.57 } as Speed, angle: 3,
  /** Kilograms an hour; without one the table's. */
  flow: undefined as number | undefined,
  transition: 18000, limit: { cas: 250, feet: 10000 } as { cas: number; feet: number } | undefined,
  level: undefined as number | undefined, warmer: 0, wind: undefined as { from: number; knots: number } | undefined,
  empty: EMPTY_WEIGHT, people: undefined as { count: number; each: number } | undefined,
  cargo: undefined as number | undefined, fuel: undefined as number | undefined,
};
export type Settings = typeof FIRST;

/** Feet, feet a minute and knots. */
export interface Profile { climb: number; fall: number; path: number; sink: number; speed: number }
export const settings = (): Settings => ({ ...FIRST });

export class Perf {
  readonly set = settings();
  /** By the speed and the fuel flow of this moment instead. */
  current = false;
  /** CONFIRM INIT was pressed. */
  ready = false;
  /** A speed that the pilot has typed over the one that the unit asks for. */
  typed: number | undefined;
  phase: Phase = "departure";
  /** Where the flight began. */
  private field: Spot & { feet: number } | undefined;

  /** Gives a line the value that it had at first. */
  restore(...names: (keyof Settings)[]): void {
    for (const name of names) (this.set as Record<string, unknown>)[name] = FIRST[name];
    if (this.set.level === undefined) this.ready = false;
  }

  /** The weights: what was typed, else what the aircraft weighs. */
  weights(now: Now): { fuel: number; gross: number } {
    const { empty, people, cargo } = this.set, fuel = now.ground > 0.5 ? this.set.fuel ?? now.fuel : now.fuel;
    if (!people && cargo === undefined) return { fuel, gross: now.weight - now.fuel + fuel };
    return { fuel, gross: empty + (people ? people.count * people.each : 0) + (cargo ?? 0) + fuel };
  }

  /** `left`: miles to the end of the plan along it. */
  follow(now: Now, left: number | undefined): void {
    if (now.ground > 0.5 || !this.field) this.field = { feet: now.altitude, lat: now.lat, lon: now.lon };
    if (now.ground > 0.5) {
      if (this.phase !== "departure") this.typed = undefined;
      this.phase = "departure";
      return;
    }
    const { set, field } = this, level = set.level ?? Infinity, before = this.phase;
    // the crew that sets a greater height wants to cruise there
    if (this.ready && now.wanted > level && now.wanted <= MOST.feet) set.level = now.wanted;
    const down = now.wanted < now.altitude - 300 && now.climb < -300;
    const home = left !== undefined && left < NEAR.home && now.altitude < field.feet + 10000;
    if (home && before !== "departure" && before !== "climb" || now.flaps > 0.5 && (before === "descent"
      || before === "cruise")) this.phase = "approach";
    else if (before === "departure") {
      if (now.altitude > field.feet + NEAR.up || course(field, now).distance > NEAR.out) this.phase = "climb";
    } else if (before === "climb" || before === "cruise") {
      if (down) this.phase = "descent";
      else if (now.altitude >= level - 200) this.phase = "cruise";
      else if (now.climb > 300) this.phase = "climb";
    } else if (now.climb > 300 && now.wanted > now.altitude + 300) {
      this.phase = "climb";
      this.typed = undefined;                               // a descent that becomes a climb ends the typed speed
    }
  }

  /** Knots that the unit asks for. With the flaps farther out than their first step, on the approach, the VREF of that
   * setting; none in another part of the flight. A typed speed comes before both. */
  asks(now: Now, places: readonly Place[]): number | undefined {
    if (this.typed !== undefined) return this.typed;
    if (!this.ready) return undefined;
    // the flap lever's places are 0, 12, 20 and 32 degrees
    if (now.flaps > 1.5) {
      return this.phase === "approach" ? vref(this.weights(now).gross, now.flaps > 2.5 ? 32 : 20) : undefined;
    }
    const { set, phase } = this, feet = now.altitude;
    const own = phase === "departure" || phase === "approach" ? NEAR.cas : phase === "climb" ? indicated(set.climb, feet)
      : phase === "cruise" ? this.cruising(feet).cas : indicated(set.descent, feet);
    // a place's limit holds before it in a climb, and from it on in a descent
    const rises = phase === "departure" || phase === "climb";
    const place = rises ? places.slice(1).find(one => one.speed)?.speed : places[0]?.speed;
    const low = set.limit && feet < set.limit.feet ? set.limit.cas : Infinity;
    return Math.round(Math.min(own, low, phase === "cruise" ? Infinity : place ?? Infinity));
  }

  /** The cruise at a height: indicated and true. */
  cruising(feet: number): { cas: number; true: number } {
    const { cruise, warmer } = this.set;
    if (!cruise) return { cas: casOf(CRUISE / trueOf(1, feet), feet), true: CRUISE };
    const cas = indicated(cruise, feet);
    return { cas, true: trueOf(machOf(cas, feet), feet, warmer) };
  }

  /** Kilograms an hour in the cruise. */
  flow(now: Now): number {
    const { flow, level = now.altitude } = this.set;
    return flow ?? table(level, this.weights(now).gross).flow;
  }

  /** Time and fuel to each place: the cruise with its wind on every leg, and what is left of the climb. */
  ahead(now: Now, places: readonly Place[]): (Ahead | undefined)[] {
    const { level } = this.set, burn = now.flow1 + now.flow2;
    if (this.current || !this.ready || level === undefined) {
      return places.map(({ far }) => far === undefined || now.speed < 40 ? undefined
        : { seconds: far / now.speed * 3600, fuel: burn * far / now.speed });
    }
    const flies = !(now.ground > 0.5), { gross } = this.weights(now), speed = this.cruising(level).true;
    const flow = this.flow(now), whole = table(level, gross), done = table(flies ? now.altitude : 0, gross);
    const climbs = this.phase === "departure" || this.phase === "climb";
    const [surplus, minutes] = climbs ? [Math.max(0, whole.surplus - done.surplus),
      Math.max(0, whole.minutes - done.minutes)] : [0, 0];
    const top = Math.max(1, (level - (flies ? now.altitude : 0)) / 1000 * CLIMBING);
    // in the cruise the wind that blows now, before it the one that was typed
    const wind = this.phase === "cruise" || flies && !this.set.wind
      ? { from: now.wind - now.magvar, knots: now.windSpeed } : this.set.wind;
    let hours = 0;
    return places.map(({ course, miles, far }, i) => {
      if (i === 0 || far === undefined || miles === undefined || course === undefined) return undefined;
      const against = wind ? wind.knots * Math.cos((wind.from - course) * Math.PI / 180) : 0;
      hours += miles / Math.max(80, speed - against);
      const part = Math.min(1, far / top);
      return { seconds: hours * 3600 + minutes * part * 60, fuel: hours * flow + surplus * part };
    });
  }

  /** Kilograms from the destination to the alternate, `gross` being the weight over the destination: flown as a trip
   * from the ground at the cruise height, in still air. Estimate, on the side of more. */
  diversion(now: Now, miles: number, gross: number): number {
    const level = this.set.level!, { surplus } = table(level, gross);
    return miles / this.cruising(level).true * this.flow(now) + surplus * Math.min(1, miles / (level / 1000 * CLIMBING));
  }

  /** Feet that the path of the descent loses in a mile. */
  get slope(): number {
    return 6076.1 * Math.tan(this.set.angle * Math.PI / 180);
  }

  /** What the flight guidance flies in VNAV: the height to climb to, the one the descent goes down to, the height of its
   * path where we are, the feet a minute that the path asks for, and the speed. Nothing on the ground, before PERF INIT
   * is confirmed or without a plan. `places` from the one behind us on. */
  profile(now: Now, places: readonly Place[], ends: (leg: number) => boolean): Profile | undefined {
    const { level } = this.set, last = places[places.length - 1];
    if (now.ground > 0.5 || !this.ready || level === undefined || places.length < 2 || last.far === undefined) {
      return undefined;
    }
    const ahead = places.slice(1).filter(one => one.height && one.limit !== "above" && one.leg !== undefined);
    const down = ahead.filter(one => ends(one.leg!));
    const climb = ahead.find(one => !ends(one.leg!) && one.height! < level && one.height! > now.altitude - 100)?.height;
    return {
      climb: climb ?? level,
      fall: down[0]?.height ?? now.landing,
      path: Math.min(now.landing + this.slope * last.far, ...down.map(one => one.height! + this.slope * one.far!)),
      sink: now.speed / 60 * this.slope,
      speed: this.asks(now, places) ?? 0,
    };
  }

  /** Miles from here to the top of the descent; behind us below nothing. The path ends at the destination and passes the
   * places of the arrival and the approach no higher than their limits. `ends(leg)` says whether a leg is one of these.
   */
  descent(now: Now, places: readonly Place[], ends: (leg: number) => boolean): number | undefined {
    const last = places[places.length - 1], high = Math.max(this.ready ? this.set.level ?? 0 : 0, now.altitude,
      now.climb > 200 && now.wanted < 60000 ? now.wanted : 0);
    if (places.length < 2 || last.far === undefined) return undefined;
    const tops = places.slice(1).filter(one => one.height && one.limit !== "above" && one.leg !== undefined
      && ends(one.leg) && one.height < high).map(one => one.far! - (high - one.height!) / this.slope);
    return Math.min(last.far - (high - now.landing) / this.slope, ...tops);
  }
}
