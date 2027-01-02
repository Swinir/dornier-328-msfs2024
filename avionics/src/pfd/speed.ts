/** The speed tape: AOM volume 2, PDF pages 529 to 531. Heights are pixels above the reading line. */
import type { Colour } from "../kit/colours.ts";
import type { Orders } from "../kit/display.ts";
import { clamp, follow, marks } from "../kit/numbers.ts";
import { Setting, wheels } from "./flash.ts";
import { SPEED, TAPE } from "./layout.ts";
import { ratingNumber } from "../eicas/refs.ts";
import type { Now } from "./sources.ts";

/** Limits: EASA type certificate data sheet, data/do328-110.json. The gear's is on PDF page 530 too. */
const VMO = 270, MMO = 0.59, VLG = 200;
/** The same with FUEL LOW FAIL and FEED TANK LOW, less than so many pounds, on one side: quick reference handbook, PDF
 * page 153, and AOM volume 1, PDF page 73. */
const LESS = { vmo: 225, mmo: 0.49, feeder: 170 } as const;
/** Knots by which the shaker comes sooner with the elevator horns heated: systems.stall_warning_shift_horn_heat. */
const HORNS = 10;
/** Take-off ends 400 ft over the ground or 20 seconds after lift-off: PDF page 690. */
const CLIMBED = 400, LONG = 20;
const TAKEOFF = ratingNumber("T/O"), CLIMB = ratingNumber("CLB"), LANDING = ratingNumber("LDG");
/** The bugs that stay in the first climb, PDF page 531. */
const STAY: readonly string[] = ["2", "FSC"];
/** The lowest speed that is shown: the photo of a parked aircraft reads 30. */
const LOWEST = 30;
/** The shaker comes this much faster than the stall. Estimate: the usual margin of the rules. */
const MARGIN = 1.07;
const BUGS = [["1", "v1"], ["R", "vr"], ["2", "v2"], ["FSC", "vfsc"], ["SEC", "vsec"], ["CL", "vcl"], ["C", "vc"],
  ["LR", "vlr"], ["S", "ve"], ["FLO", "vflo"]] as const;

/** The highest speed allowed now: with the Mach number's limit turned into knots at this height. */
export function highest(ias: number, mach: number, gear: number, less = false): number {
  const [vmo, mmo] = less ? [LESS.vmo, LESS.mmo] : [VMO, MMO], byMach = mach > 0.2 ? ias / mach * mmo : vmo;
  return Math.min(vmo, byMach, gear > 0.5 ? VLG : vmo);
}
/** Whether a side's feeder tank is low while its low level sensor has failed. */
const starved = (now: Now): boolean => now.lowFail1 > 0.5 && now.feeder1 < LESS.feeder
  || now.lowFail2 > 0.5 && now.feeder2 < LESS.feeder;

/** A selected speed over VMO is moved down to it, and stays there when VMO rises again: AOM volume 2, PDF page 505.
 * The gear's limit is not VMO. Our knob is written for our guidance, and else the simulator's selector, which is what
 * its autopilot flies. */
export function pulled(now: Now): Orders {
  if (now.failSpeed > 0.5 || now.failPitot > 0.5) return [];          // without airspeed there is no VMO to go by
  const most = Math.floor(highest(now.ias, now.mach, 0, starved(now)));
  if (now.selSpeed <= most) return [];
  return [[now.guided > 0.5 ? "L:DO328_IAS_SELECT" : "K:AP_SPD_VAR_SET", "number", most]];
}

/** The speed at which the stick shaker would come in this load: lift is a straight line of the angle of attack, and it
 * grows with the square of the speed. Estimate: no lift at -2.7 degrees (the lift table of flight_model.cfg) and 0.3
 * degrees less for each degree of flaps. */
export function shaker(ias: number, alpha: number, stall: number, flaps: number): number {
  const none = -2.7 - 0.3 * clamp(flaps, 0, 40);
  return stall > none ? clamp(MARGIN * ias * Math.sqrt(clamp((alpha - none) / (stall - none), 0, 1.5)), 0, 300) : 0;
}

export class Speed {
  private last: number | undefined;
  private rate = 0;                                         // knots a second
  private low = 0;
  private machShown = false;
  private air = 0;                                          // seconds since lift-off
  private kept?: Pick<Now, "v2" | "vfsc">;                  // of a take-off that has not reached 400 ft
  private readonly setting = new Setting();

  update(now: Now, seconds: number, declutter: boolean, limiting = false, heard = true) {
    const ground = now.ground > 0.5, ias = clamp(now.ias, LOWEST, 500);
    const fail = now.failSpeed > 0.5 || now.failPitot > 0.5;
    if (seconds > 0 && this.last !== undefined) {
      this.rate = follow(this.rate, (ias - this.last) / seconds, seconds, 1.5);
    }
    this.last = ias;
    // without an air temperature there is no Mach number: quick reference handbook, PDF page 297
    const lost = !ground && Number.isNaN(now.mach);
    this.machShown = now.mach > 0.35 || this.machShown && now.mach >= 0.3;
    // the shaker is off on the ground and below 50 knots, PDF page 364
    const sooner = now.hornLeft > 0.5 || now.hornRight > 0.5 ? HORNS : 0;          // PDF page 363
    const guess = ground || ias < 50 ? 0 : shaker(ias, now.alpha, now.stall, now.flaps) + sooner;
    this.low = this.low && guess ? follow(this.low, guess, seconds, 1) : guess;
    const limit = highest(ias, now.mach, now.gear, starved(now)), low = this.low;
    const trend = Math.abs(this.rate) > 0.1 ? this.rate * 10 : 0;            // where the speed is in 10 seconds
    const colour: Colour = ias >= limit || ias <= low ? "red"
      : ias + trend > limit + 1 || ias + trend < low - 1 ? "amber" : "white";
    const up = (speed: number) => (speed - ias) * SPEED.knot, seen = TAPE.half / SPEED.knot;
    const chosen = this.setting.read(now.selSpeed, ground, heard), rating = Math.round(now.rating);
    this.air = ground ? 0 : this.air + seconds;
    // CLIMB counts from 400 ft: until then the take-off's two bugs stay
    if (!ground && rating === TAKEOFF) this.kept = { v2: now.v2, vfsc: now.vfsc };
    else if (ground || now.radio >= CLIMBED || rating !== CLIMB) this.kept = undefined;
    const wrong = Math.abs(now.flaps - now.flapsWanted) > 0.5;
    const early = ground || this.air < LONG && now.radio < CLIMBED;
    const speeds = rating === TAKEOFF && early && wrong ? "amber" as const : "green" as const;
    return {
      fail, colour, wheels: wheels(ias, 10, 9, 2), last: ias % 10,
      marks: marks(Math.max(0, ias - seen), ias + seen, 10).map(speed => ({
        up: up(speed), label: speed >= LOWEST && (speed <= 200 || speed % 20 === 0) ? String(speed) : "",
      })),
      trend: clamp(trend * SPEED.knot, -TAPE.half, TAPE.half),
      over: limit < ias + seen ? Math.max(-TAPE.half, up(limit)) : undefined,
      under: low > Math.max(0, ias - seen) ? Math.min(TAPE.half, up(low)) : undefined,
      chosen: declutter ? undefined : { text: fail || chosen === undefined ? "---" : String(Math.round(chosen)),
        colour: (fail || chosen === undefined || limiting ? "amber" : "cyan") as Colour,
        up: fail || chosen === undefined ? undefined : clamp(up(chosen), -TAPE.half, TAPE.half) },
      bugs: declutter || fail ? [] : bugs(this.kept ? { ...now, vcl: 0, ...this.kept } : now, ias, up)
        .filter(one => !this.kept || STAY.includes(one.label)),
      bugColour: speeds as Colour,
      reference: !declutter && !fail && now.vref > 0 && Math.abs(up(now.vref)) < TAPE.half ? up(now.vref) : undefined,
      referenceColour: (rating === LANDING && wrong ? "amber" : "green") as Colour,
      foot: foot(now, ias + seen, ground, this.machShown, fail || lost, colour, speeds),
    };
  }
}
export type SpeedTape = ReturnType<Speed["update"]>;

/** The speed bugs in view. V1 and VR go when they are passed by 2 knots. Names that would touch step aside.
 * They are amber when the flaps are not where the menu wants them for the take-off, and VREF with its line when they
 * are not where it wants them for the landing: PDF pages 530 and 531. */
function bugs(now: Now, ias: number, up: (speed: number) => number) {
  const found = BUGS.map(([label, key]) => ({ label, speed: now[key], up: up(now[key]), aside: 0 }))
    .filter(one => one.speed > 0 && Math.abs(one.up) < TAPE.half
      && !((one.label === "1" || one.label === "R") && ias > one.speed + 2))
    .sort((a, b) => a.up - b.up);
  for (let i = 1; i < found.length; i++) {
    if (found[i].up - found[i - 1].up < 17) found[i].aside = (found[i - 1].aside + 1) % 3;
  }
  return found;
}

/** The window under the tape: the Mach number, or V1 until its bug comes into view, or a caution that no take-off
 * speeds are set. */
function foot(now: Now, top: number, ground: boolean, mach: boolean, fail: boolean, colour: Colour,
  speeds: Colour) {
  if (fail) return { text: "-.--", colour: "amber" as Colour };
  if (mach) return { text: now.mach.toFixed(2), colour };
  if (!ground) return { text: "", colour };
  if (!(now.v1 > 0 && now.vr > 0 && now.v2 > 0)) return { text: "VSPD", colour: "amber" as Colour };
  return { text: now.v1 > top ? `V1=${Math.round(now.v1)}` : "", colour: speeds };
}
