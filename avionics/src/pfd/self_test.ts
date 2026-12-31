/** What the keys of the other screens' TEST menu do to this one while they are held: AOM volume 2, PDF pages 493 to
 * 496, and volume 1, PDF page 134. The traffic warning's test has no picture yet, as there is no traffic warning; the
 * ground proximity warning tests itself, see systems/core/src/ground_proximity/voice.rs. */
import type { Now } from "./sources.ts";

/** The number of a key on the TEST menu, in `L:DO328_TEST_MFD1` and `L:DO328_TEST_MFD2`. */
const RADIO = 1, UNITS = 2, SCREENS = 4;
/** Seconds that the test figures show before the failure flags or the second figures. Estimates. */
const FIGURES = 4;
/** Feet a second at which the radio altimeter climbs to its test figure of 100 feet. Estimate. */
const CLIMB = 50;
/** The speed trend's length in the test of the air data computer, pixels. Estimate. */
const TREND = 40;
/** One dot of a needle that ends at 127: of the two and a half of a radio's course, and of two for the others. */
const COURSE = -51, OTHERS = -63;

export class SelfTest {
  private key = 0;
  private time = 0;

  update(now: Now, seconds: number, side: number) {
    const own = side === 2 ? now.test2 : now.test1, other = side === 2 ? now.test1 : now.test2;
    // the radio altimeter and the units are those of the pilot who asks, the rest shows on both sides
    const key = own > 0.5 ? own : other === SCREENS ? other : 0;
    this.time = key === this.key ? this.time + seconds : 0;
    this.key = key;
    return { now: this.values(now), trend: key !== UNITS ? undefined : this.time < FIGURES ? -TREND : TREND,
      units: key === UNITS, screens: key === SCREENS, radio: own === RADIO || other === RADIO };
  }

  private values(now: Now): Now {
    const early = this.time < FIGURES;
    switch (this.key) {
      case RADIO: return { ...now, radio: Math.min(100, Math.max(0, now.radio) + this.time * CLIMB) };
      case UNITS: return { ...now, failAttitude: 1, failHeading: 1, ias: early ? 100 : 275, altitude1: 1000,
        altitude2: 1000, vertical: 5000 };
      case SCREENS: return early
        ? { ...now, wpId: now.wpId || "TEST", wpDistance: 100, wpTime: 3600, groundSpeed: 250, gpsCdi: OTHERS,
          cdi1: COURSE, cdi2: COURSE, gsi1: OTHERS, gsi2: OTHERS, has1: 1, has2: 1,
          loc1: 1, loc2: 1, slope1: 1, slope2: 1, flag1: 1, flag2: 1, hasDme1: 1, hasDme2: 1, dme1: 100, dme2: 100 }
        : { ...now, failSpeed: 1, failAltitude: 1, failVertical: 1, failAttitude: 1, failHeading: 1, failNav: 1 };
      default: return now;
    }
  }
}
export type Tested = ReturnType<SelfTest["update"]>;
