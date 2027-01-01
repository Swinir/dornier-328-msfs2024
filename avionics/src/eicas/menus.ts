/** The menu line over the six keys and the knob. KEY_0, "<", goes back. The first press of a value's key boxes it and
 * gives it to the knob, the next press takes the box away. AOM volume 2, PDF pages 689 to 696. */
import { clamp } from "../kit/numbers.ts";
import { type Rating, Refs, type Setting, type Speed } from "./refs.ts";

type Page = "MAIN" | "COPY" | "AHRS" | "REF DATA" | "T/O" | "T/O TQ" | "CLIMB" | "CRUISE" | "LANDG" | "SINGLE ENGINE";
/** What stands over one key: its words, a second row under them, and how it is marked. */
export interface Word { readonly key: number; readonly words: string; readonly value?: string;
  readonly mark?: "box" | "full" }
export interface Menu {
  readonly title: string;
  readonly words: readonly Word[];
  readonly knob: "MSG" | "SET";
  /** Both torques side by side, with the heading AUT-TQ-MAN over them. */
  readonly torque?: { readonly left: string; readonly right: string; readonly manual?: string;
    readonly byHand: boolean };
}

/** The pages under REF DATA, in the order of the keys 1 to 5. */
const RATED: readonly { page: Page; rating: Rating; words: string }[] = [
  { page: "T/O", rating: "T/O", words: "T/O" }, { page: "CLIMB", rating: "CLB", words: "CLIMB" },
  { page: "CRUISE", rating: "CRZ", words: "CRUISE" }, { page: "LANDG", rating: "LDG", words: "LANDG" },
  { page: "SINGLE ENGINE", rating: "SE", words: "SINGLE\nENGINE" },
];
const VALUES: Partial<Record<Page, readonly (readonly [Setting, string] | undefined)[]>> = {
  "T/O": [["flapsUp", "FLAPS"], ["v1", "V1"], ["vr", "VR"], ["v2", "V2"]],
  "T/O TQ": [["celsius", "TEMP\u00b0C"], ["fahrenheit", "TEMP\u00b0F"]],
  CLIMB: [["vcl", "VCL"]],
  CRUISE: [["vc", "VC"], ["vlrng", "VLRNG"], ["vstd", "VSTD"]],
  LANDG: [["flapsDown", "FLAPS"], ["vflo", "VFLO"], ["vref", "VREF"]],
  "SINGLE ENGINE": [["vsec", "VSEC"]],
};
/** These have the computed torque on key 4 and, but for the cruise, one set by hand on key 5. */
const TORQUED: readonly Page[] = ["T/O TQ", "CLIMB", "CRUISE", "LANDG", "SINGLE ENGINE"];
const ABOVE: Partial<Record<Page, Page>> = { COPY: "MAIN", AHRS: "MAIN", "REF DATA": "MAIN", "T/O TQ": "T/O" };
/** So long after its last click the knob goes back to the messages: an estimate. */
const REST = 15;

export class Menus {
  readonly refs = new Refs();
  /** On photos of a parked aircraft the screen shows REF DATA. */
  private page: Page = "REF DATA";
  private readonly boxed = new Set<Setting>();
  private set?: Setting;
  private quiet = 0;
  private readonly free: [boolean, boolean] = [false, false];
  private copied?: 1 | 2;

  /** Presses are the numbers of the keys that went down. The answer is the clicks left for the messages. */
  step(presses: readonly number[], clicks: number, sensed: number, seconds: number): number {
    this.quiet += seconds;
    for (const key of presses) this.press(key);
    if (this.set && this.quiet > REST) this.set = undefined;
    if (!this.set || !clicks) return clicks;
    this.quiet = 0;
    this.refs.turn(this.set, clicks, sensed);
    return 0;
  }

  /** After a landing the data are void and the menu starts again; a flight that is joined in the air is in cruise. */
  clear(rating?: Rating): void {
    this.refs.clear();
    this.refs.rating = rating;
    this.boxed.clear();
    this.open("REF DATA");
  }

  /** The go-around button: PDF page 694. */
  goAround(): void {
    this.refs.goAround();
    this.boxed.clear();
    this.open("REF DATA");
  }

  private open(page: Page): void {
    this.page = page;
    this.set = undefined;
  }

  private press(key: number): void {
    const { page, refs } = this;
    if (key === 0) return this.open(ABOVE[page] ?? (page === "MAIN" ? "MAIN" : "REF DATA"));
    if (page === "MAIN") {
      const next = ({ 2: "REF DATA", 3: "COPY", 4: "AHRS" } as const)[key];
      if (next) this.open(next);
    } else if (page === "REF DATA") {
      refs.rating = RATED[key - 1].rating;
      refs.missed = false;
      this.open(RATED[key - 1].page);
    } else if (page === "AHRS") {                                 // NORM or DG on 1 and 2, on 4 and 5
      if (key !== 3) this.free[key > 3 ? 1 : 0] = key === 2 || key === 5;
    } else if (page === "COPY") {
      if (key === 2) this.copied = 1;
      if (key === 4) this.copied = 2;
    } else if (page === "T/O" && key === 5) this.open("T/O TQ");
    else if (TORQUED.includes(page) && key === 4) {
      this.byHand(false);
    } else if (TORQUED.includes(page) && key === 5 && page !== "CRUISE") {
      const again = this.set === "torque";
      this.byHand(true);
      if (!again) this.give("torque");
    } else {
      const value = VALUES[page]?.[key - 1]?.[0];
      if (!value) return;
      if (this.boxed.delete(value)) this.set = this.set === value ? undefined : this.set;
      else {
        this.boxed.add(value);
        this.give(value);
      }
    }
  }

  private give(value: Setting): void {
    this.set = value;
    this.quiet = 0;
  }
  private byHand(yes: boolean): void {
    if (this.refs.rating) this.refs.byHand[this.refs.rating] = yes;
    this.set = undefined;
  }

  private value(what: Setting, sensed: number): string {
    const { refs } = this, celsius = clamp(refs.celsius ?? sensed, -99, 99);
    if (what === "flapsUp" || what === "flapsDown") return String(refs[what]);
    if (what === "celsius") return celsius.toFixed(0);
    if (what === "fahrenheit") return (celsius * 1.8 + 32).toFixed(0);
    return String(refs.speeds[what as Speed]);
  }

  look(sensed: number): Menu {
    const { page, refs } = this, knob = this.set ? "SET" : "MSG";
    const chosen = (key: number, words: string, yes: boolean): Word => ({ key, words, mark: yes ? "box" : undefined });
    if (page === "MAIN") {
      const words = [{ key: 2, words: "REF\nDATA" }, { key: 3, words: "COPY" }, { key: 4, words: "AHRS" }];
      return { title: page, knob, words };
    }
    if (page === "REF DATA") {
      return { title: page, knob, words: RATED.map(({ words, rating }, i) =>
        ({ key: i + 1, words, mark: rating === refs.rating && !refs.missed ? "full" : undefined })) };
    }
    if (page === "COPY") {
      const { copied } = this;
      return { title: page, knob, words: [chosen(2, "1\u21922", copied === 1), chosen(4, "2\u21921", copied === 2)] };
    }
    if (page === "AHRS") {
      const [one, two] = this.free;
      const title = "AHRS1" + " ".repeat(16) + "AHRS2";              // each over its own two keys
      return { title, knob, words: [chosen(1, "NORM", !one), chosen(2, "DG\nSET", one),
        chosen(4, "NORM", !two), chosen(5, "DG\nSET", two)] };
    }
    const words = (VALUES[page] ?? []).map((row, i): Word => row
      ? { key: i + 1, words: row[1], value: this.value(row[0], sensed),
        mark: this.boxed.has(row[0]) ? "box" : undefined }
      : { key: i + 1, words: "" });
    if (page === "T/O") words.push({ key: 5, words: "T/O\nTQ" });
    if (!TORQUED.includes(page) || !refs.rating) return { title: page, knob, words };
    const auto = refs.computed(refs.rating)?.toFixed(1) ?? "---";
    return { title: page, knob, words, torque: {
      left: auto, right: auto, byHand: Boolean(refs.byHand[refs.rating]),
      manual: page === "CRUISE" ? undefined : refs.manual[refs.rating].toFixed(1),
    } };
  }
}
