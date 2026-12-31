/** Reads the six keys and the knob under the glass and works the menus with them. */
import { Press, Turn } from "../kit/display.ts";
import { circle, clamp } from "../kit/numbers.ts";
import { read } from "../eicas/calls.ts";
import type { Colour } from "../kit/colours.ts";
import type { Page } from "../kit/pages.ts";
import { type Choices, choices, type Key, RANGES, type Send } from "./choices.ts";
import { left } from "./fuel.ts";
import { MENUS, menuOf } from "./menu.ts";
import type { Now } from "./sources.ts";

/** Seconds that SYS MAINT is held for its reset menu. AOM volume 2, PDF page 610. */
const HOLD = 3;
/** One click of the knob's 100 a turn, and what it changes: kilograms, degrees and percent. Estimates. */
const CLICK = 1, FUEL = 10, TILT = 0.5, GAIN = 5;
/** The set figure of one side ends at 4000 pounds, PDF page 489. */
const MOST = 1814;
/** The middles of the keys and of the knob under the screen, measured on the model. */
export const KEYS = [55, 165, 260, 360, 455, 550] as const, KNOB = 695;

export interface Label { readonly x: number; readonly words: string; readonly mark: string; readonly full: boolean;
  readonly colour: Colour }
export interface MenuPicture {
  readonly title: string;
  readonly heads: readonly { readonly words: string; readonly from: number; readonly to: number }[];
  readonly knob: string;
  readonly labels: readonly Label[];
}

export class Controls {
  readonly chosen: Choices;
  private readonly side: number;
  private readonly keys = [0, 1, 2, 3, 4, 5].map(() => new Press());
  private readonly knob = new Turn(CLICK);
  private readonly alert = new Press();
  private call: number | undefined;                         // the last call, for a page of a system
  private test: number | undefined;                         // what the other screens were last told

  constructor(side: number, page?: Page) {
    this.side = side;
    this.chosen = choices(page);
    if (page) this.chosen.menu = menuOf(page);
  }

  update(now: Now, seconds: number): Send {
    const send: Send = [], { chosen } = this, downs = [now.key0, now.key1, now.key2, now.key3, now.key4, now.key5];
    if (this.call !== undefined && now.call !== this.call) chosen.armed = read(now.call);
    this.call = now.call;
    downs.forEach((down, at) => {
      if (!this.keys[at].pressed(down)) return;
      chosen.held = at;
      chosen.heldFor = 0;
      if (at === 0) this.back();
      else this.key(at, now)?.press(now, chosen, send);
    });
    // it is there already
    if (chosen.armed && chosen.armed.page === chosen.page) chosen.armed = undefined;
    this.hold(downs, now, seconds, send);
    const test = chosen.menu === "TEST" && chosen.held && this.key(chosen.held, now) ? chosen.held : 0;
    if (test !== this.test) send.push([`L:DO328_TEST_MFD${this.side}`, "number", test]);
    this.test = test;
    const clicks = this.knob.clicks(now.knob);
    if (clicks) this.turn(clicks, now, send);
    if (this.alert.pressed(now.alert)) {
      // the best picture of the traffic: the smallest range, PDF page 494
      Object.assign(chosen, { page: undefined, menu: "MAIN 1/2", format: "arc", range: 0, tcas: true });
    }
    return send;
  }

  private key(at: number, now: Now): Key | undefined {
    const key = MENUS[this.chosen.menu].keys[at - 1];
    return key && (key.there?.(now, this.side) ?? true) ? key : undefined;
  }

  private hold(downs: readonly number[], now: Now, seconds: number, send: Send): void {
    const { chosen } = this, at = chosen.held;
    if (at === undefined) return;
    if (downs[at] <= 0.5) {
      chosen.held = undefined;
      return;
    }
    const before = chosen.heldFor;
    chosen.heldFor += seconds;
    if (before < HOLD && chosen.heldFor >= HOLD && at) this.key(at, now)?.hold?.(now, chosen, send);
  }

  private back(): void {
    const { chosen } = this, { menu } = chosen;
    if (menu.startsWith("SYSTEM")) chosen.page = undefined;  // back to the last navigation picture, PDF page 488
    if (menu === "CURSOR") chosen.aims = "";
    if (menu === "MAIN 1/2") chosen.armed = undefined;       // the only menu that shows the frame, PDF page 647
    chosen.setting = 0;
    chosen.menu = MENUS[menu].back;
  }

  private turn(clicks: number, now: Now, send: Send): void {
    const { chosen } = this;
    switch (this.word()) {
      // one step a turn event, however wide the simulator's click is
      case "RNG": chosen.range = clamp(chosen.range + Math.sign(clicks), 0, RANGES.length - 1); break;
      case "GAIN": chosen.gain = clamp(chosen.gain + clicks * GAIN, 0, 100); break;
      case "TILT": chosen.tilt = clamp(chosen.tilt + clicks * TILT, -15, 15); break;
      case "BRG": case "DIS": this.move(clicks, now); break;
      case "FUEL": {
        const which = chosen.setting;
        if (!which) break;
        const set = clamp((left(now, which) ?? now[`fuel${which}`]) + clicks * FUEL, 0, MOST);
        send.push([`L:DO328_FUEL_COUNTED_${which === 1 ? "LH" : "RH"}`, "number", set + now[`used${which}`]]);
      }
    }
  }

  private move(clicks: number, now: Now): void {
    const { chosen } = this, { bearing, distance } = chosen.cursor
      ?? { bearing: Math.round(now.heading), distance: RANGES[chosen.range] / 2 };
    chosen.cursor = chosen.aims === "BRG" ? { to: undefined, bearing: circle(bearing + clicks), distance }
      : { to: undefined, bearing, distance: clamp(distance + clicks * RANGES[chosen.range] / 100, 0, 999) };
  }

  private word(): string {
    const { knob = "RNG" } = MENUS[this.chosen.menu];
    return typeof knob === "string" ? knob : knob(this.chosen);
  }

  picture(now: Now): MenuPicture {
    const { chosen } = this, { heads = [], keys } = MENUS[chosen.menu];
    const labels: Label[] = [];
    keys.forEach((_, i) => {
      const key = this.key(i + 1, now);
      if (key) labels.push({ x: KEYS[i + 1], words: typeof key.words === "string" ? key.words : key.words(now),
        mark: key.mark?.(chosen, now) ?? "", full: key.full?.(chosen) ?? false,
        colour: key.colour?.(chosen) ?? "white" });
    });
    return { title: chosen.menu, knob: this.word(), labels,
      heads: heads.map(([words, first, last]) => ({ words, from: KEYS[first] - 38, to: KEYS[last] + 38 })) };
  }
}
