/** The rudder limiter: a bolt that keeps the rudder's spring tab still at high speed. The simulator has none, so what
 * it does is worked out here from the airspeed, its power and its failures. AOM volume 2, PDF pages 329, 330 and 335;
 * quick reference handbook, PDF pages 127 and 128. It only tells: the rudder itself goes as far with it as without. */
import type { Colour } from "./colours.ts";
import type { Source } from "./display.ts";

/** Whether a `L:DO328_FAIL_...` says that the part has failed now: from 3 it is a plan, systems/sim/src/failures.rs. */
export const failed = (value: number): boolean => value > 0.5 && value < 2.5;

/** Knots: the bolt is in above the higher one and out below the lower one. */
export const BOLT = { out: 155, in: 160 } as const;

const own = (name: string): Source => [`L:DO328_${name}`, "number"];
export const LIMITER = {
  rudderFree: own("RUDDER_LIMIT"),                               // the button RUD LIMIT: 1 is UN, pressed out
  rudderFed: ["ESS:B12 BUS_1:B05", "supply"],                    // breakers RUDDER LIMIT and STBY RUD LIMIT
  rudderTest: own("TEST_TAB_LOCK_ACTR"),                         // the button TEST TAB LOCK has the bolt in
  // failures: the bolt stays where it is, or it stops halfway
  rudderStuck: own("FAIL_RUDDER_LIMIT_STUCK"), rudderBroken: own("FAIL_RUDDER_LIMIT"),
} as const satisfies Readonly<Record<string, Source>>;
export type Limits = Readonly<Record<keyof typeof LIMITER, number>>;
/** Made-up values: it works. */
export const LIMITING: Limits = { rudderFree: 0, rudderFed: 1, rudderTest: 0, rudderStuck: 0, rudderBroken: 0 };

export interface Told { readonly text: string; readonly colour: Colour }

export class Limiter {
  private bolted?: boolean;
  /** The page's line as the last step found it. */
  told: Told = { text: "RUDDER NOT LIMITED", colour: "cyan" };

  /** Its line on the FLIGHT CONTROL page, `ias` in knots. The manual shows one line only; that the button's word goes
   * before the others, and that the button pulls a stuck bolt too, are estimates. */
  step(now: Limits, airspeed: number): Told {
    const { rudderFree, rudderFed, rudderStuck, rudderBroken } = now;
    const ias = now.rudderTest > 0.5 ? BOLT.in + 1 : airspeed;    // the test simulates a high speed: PDF page 355
    const fast = ias > BOLT.in, slow = ias < BOLT.out;
    const moves = rudderFed > 0.5 && !failed(rudderStuck) && !failed(rudderBroken);
    if (rudderFree > 0.5) this.bolted = false;
    else if (moves) this.bolted = fast || !slow && (this.bolted ?? ias > (BOLT.in + BOLT.out) / 2);
    else this.bolted ??= fast;                                    // the screen came on after the failure: estimate

    if (rudderFree > 0.5) this.told = { text: "RUDDER MAN UNLIMIT", colour: "cyan" };
    else if (failed(rudderBroken)) this.told = { text: "RUDDER LIMIT FAIL", colour: "amber" };
    else {
      const wrong = this.bolted ? slow : fast, text = this.bolted ? "RUDDER LIMITED" : "RUDDER NOT LIMITED";
      // between the two speeds nothing is wrong yet, and what was wrong still is
      const stays = !slow && !fast && this.told.text === text && this.told.colour === "amber";
      this.told = { text, colour: wrong || stays ? "amber" : "cyan" };
    }
    return this.told;
  }
}
