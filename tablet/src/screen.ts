/** The frame on a piece of glass: it draws, takes taps, and draws again when a value has changed. The tablet and the
 * page for a normal browser both use it. */
import { Frame } from "./frame.ts";
import { Alive } from "./kit/alive.ts";
import type { Now } from "./kit/scheme.ts";
import { pressed, Shown } from "./kit/tree.ts";
import type { Desk } from "./pages/brief.ts";
import type { Order } from "./pages/ground.ts";

/** Milliseconds between two looks at the values: numbers that change faster cannot be read. */
const EVERY = 250;

export class Screen {
  readonly frame: Frame;
  private readonly shown: Shown;
  private readonly alive = new Alive();
  private last = -EVERY;
  private readonly glass: HTMLElement;
  private readonly now: Now;

  constructor(glass: HTMLElement, now: Now, give: (order: Order) => void, desk?: Desk) {
    this.frame = new Frame(desk);
    [this.glass, this.now, this.shown] = [glass, now, new Shown(glass)];
    glass.addEventListener("click", event => {
      const name = pressed(event.target);
      if (!name) return;
      this.frame.press(name, now).forEach(give);
      this.draw(0);
    });
  }

  /** To be called often, with a clock in milliseconds. */
  tick(time: number): void {
    const gone = time - this.last;
    if (gone >= 0 && gone < EVERY) return;
    this.last = time;
    this.draw(Math.min(Math.max(gone, 0), 2 * EVERY) / 1000);
  }

  /** `seconds` since the last look. After a time in which nobody looked it counts as short. */
  private draw(seconds: number): void {
    const { clientWidth: wide, clientHeight: high } = this.glass;
    if (!wide || !high) return;
    this.shown.show(this.frame.view(wide, high, this.now, this.alive.look(this.now("SYSTEMS_STEPS"), seconds)));
  }
}
