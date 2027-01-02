/** What the unit tells the other screens: kit/flown.ts has the names. A variable is sent when its value changes. */
import type { Orders } from "../kit/display.ts";
import { ACTIVE, ASIDE, COUNT, COURSE, LEADS, LED, LIMITS, pack, PLACES, PLAN, placeName, START, STEER, TOP, VNAV }
  from "../kit/flown.ts";
import { packHold } from "../kit/holds.ts";
import type { Profile } from "./fms_perf.ts";
import type { Steer } from "./fms_steer.ts";

const LAMP = "L:DO328_LAMP_FMS1_MSG", BESIDE = "L:DO328_LAMP_FMS1_OFFSET";

export class Sender {
  private readonly sent = new Map<string, number>();
  private serial = 0;
  private told = "";

  /** `leads`: the unit follows the legs itself. `messages`: the lamp MSG, AOM volume 2, PDF page 925. */
  orders(found: Steer | undefined, leads: boolean, messages: boolean, offset = 0, [top, start] = [0, 0] as readonly [number, number],
    holds = false, profile?: Profile): Orders {
    const values: [string, number][] = [[LAMP, messages ? 1 : 0], [BESIDE, offset ? 1 : 0], [TOP, top], [START, start]];
    // round a holding pattern the pilot flies (fms_hold.ts): then there is no line to follow
    const steers = !!found && !holds;
    values.push([STEER, steers ? 1 : 0]);
    if (steers) {
      values.push([COURSE, Math.round(found.track * 10) / 10],
        [ASIDE, Math.round((found.aside - offset) * 10000) / 10000]);
    }
    values.push([VNAV.on, profile ? 1 : 0]);
    if (profile) {
      const round = (value: number, one: number) => Math.round(value / one) * one;
      values.push([VNAV.climb, round(profile.climb, 10)], [VNAV.fall, round(profile.fall, 10)],
        [VNAV.path, round(profile.path, 10)], [VNAV.sink, round(profile.sink, 10)], [VNAV.speed, profile.speed]);
    }
    if (!found) values.push([PLAN, 0], [LEADS, 0]);
    else this.plan(found, leads, values);
    const fresh = values.filter(([name, value]) => this.sent.get(name) !== value);
    for (const [name, value] of fresh) this.sent.set(name, value);
    return fresh.map(([name, value]) => [name, "number", value]);
  }

  private plan({ places, index, ...now }: Steer, leads: boolean, values: [string, number][]): void {
    const first = index - 1, seen = places.slice(first, first + PLACES), whole = JSON.stringify(seen);
    seen.forEach(({ ident, lat, lon, feet = 0, limit, gap, hold }, n) => {
      values.push([placeName("NAME", n), pack(ident)], [placeName("LAT", n), lat], [placeName("LON", n), lon],
        [placeName("FEET", n), feet], [placeName("LIMIT", n), LIMITS.indexOf(limit)], [placeName("GAP", n), gap ? 1
          : 0], [placeName("HOLD", n), packHold(hold)]);
    });
    if (whole !== this.told || !this.serial) this.serial++;
    this.told = whole;
    const to = places[index], round = (value: number, one: number) => Math.round(value * one) / one;
    const say = (name: string, value: number) => values.push([LED[name], value]);
    say("GPS WP NEXT ID", pack(to.ident));
    say("GPS WP PREV ID", pack(places[index - 1].ident));
    say("GPS WP NEXT LAT", to.lat);
    say("GPS WP NEXT LON", to.lon);
    say("GPS WP NEXT ALT", to.feet ?? 0);
    say("GPS WP DISTANCE", round(now.distance, 100));
    say("GPS WP ETE", Math.round(now.seconds));
    say("GPS WP DESIRED TRACK", round(now.track, 10));
    say("GPS WP BEARING", round(now.bearing, 10));
    say("GPS WP CROSS TRK", round(now.aside, 1000));
    say("GPS CDI NEEDLE", round(now.needle, 10));
    // in the list that the others read the active place is the second one; the count of changes comes last
    values.push([COUNT, seen.length], [ACTIVE, 1], [LEADS, leads ? 1 : 0], [PLAN, this.serial]);
  }
}
