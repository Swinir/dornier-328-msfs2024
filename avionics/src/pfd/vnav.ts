/** What the screen shows of VNAV beside the words: the pointer of the path and VTA at the ball, the magenta target
 * altitude and the speed bug at the tapes. AOM volume 2, PDF pages 519, 530, 535 and 927. The FMS tells the profile
 * (kit/flown.ts); our guidance flies it, and its word says whether it does. */
import { blink, clamp } from "../kit/numbers.ts";
import { NEAR, HELD } from "./altitude.ts";
import { ALTITUDE, SPEED, TAPE } from "./layout.ts";
import { dots } from "./radio.ts";
import type { Now } from "./sources.ts";
import { VERTICAL, word } from "./words.ts";

const FLOWN: readonly string[] = ["VFLCH", "VASEL", "VALT", "VPTH"];
/** Feet of the second dot of the pointer. Estimate: the manual gives no figure. */
const FULL = 500;
/** Feet under its path from which the pointer is shown: before the descent the path is far over us. Estimate. */
const COMING = 1000;
/** Feet within which our guidance is on an altitude or on the path: guidance/vertical.rs. */
const ON = 100;
/** Seconds before the FMS changes the profile from which VTA shows: PDF page 519. */
const ALERT = 60;

export class Vnav {
  private clock = 0;                                        // seconds of VTA, which flashes: PDF page 927

  /** `unit` is the air data computer in use, `source` whether the FMS is this screen's source of navigation. */
  update(now: Now, seconds: number, unit: 1 | 2, source: boolean, declutter: boolean) {
    const mode = now.guided > 0.5 ? word(VERTICAL, now.flownVertical) : "", flies = FLOWN.includes(mode);
    const profile = now.vnavOn > 0.5, measured = profile && !(now.failAltitude > 0.5);
    const altitude = now[`altitude${unit}`], under = now.vnavPath - altitude;
    // what brings the path and us together, in feet a minute: its own descent and our climb
    const closes = now.vnavSink + (now.failVertical > 0.5 ? 0 : now.vertical);
    const alert = measured && flies && mode !== "VPTH" && now.vnavFall < altitude - ON
      && under > 0 && under <= closes / 60 * ALERT;
    this.clock = alert ? this.clock + seconds : 0;
    const shows = measured && (source || flies) && (mode === "VPTH" || alert || under < COMING);
    const marked = flies && profile && !declutter;
    return {
      path: shows ? dots(altitude - now.vnavPath, FULL, 2) : undefined,
      vta: alert && blink(this.clock),
      altitude: marked && measured ? makesFor(now, mode, altitude) : undefined,
      speed: marked && now.vnavSpeed > 0 && !(now.failSpeed > 0.5 || now.failPitot > 0.5)
        ? clamp((now.vnavSpeed - clamp(now.ias, 30, 500)) * SPEED.knot, -TAPE.half, TAPE.half) : undefined,
    };
  }
}
export type VnavMarks = ReturnType<Vnav["update"]>;

/** The altitude of the FMS that VNAV makes for, whatever the selector holds it at: down in VPTH or with the selector
 * below us, up with it above. Level with it, the nearer one of the two. */
function makesFor(now: Now, mode: string, altitude: number) {
  const { vnavClimb: climb, vnavFall: fall, selAltitude: selected } = now;
  const down = mode === "VPTH" || selected < altitude - ON
    || !(selected > altitude + ON) && Math.abs(altitude - fall) < Math.abs(altitude - climb);
  const feet = down ? fall : climb, away = Math.abs(feet - altitude);
  return {
    text: String(Math.round(feet)),
    up: clamp((feet - altitude) * ALTITUDE.foot, -TAPE.half, TAPE.half),
    boxed: away <= NEAR && away > HELD,
  };
}
