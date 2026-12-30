/** The app's frame: the buttons of the pages, the title, the word on whether the systems run, and the page. It knows
 * neither the simulator nor the browser: `view` gives a tree, `press` takes what was tapped. */
import type { Pulse } from "./kit/alive.ts";
import { details } from "./kit/details.ts";
import { mark, picture, size } from "./kit/draw.ts";
import { type Now, type Scheme, subjects } from "./kit/scheme.ts";
import { h, type Node } from "./kit/tree.ts";
import { aircraft, DIRT, type Dirt } from "./pages/aircraft.ts";
import { ground, order, type Order } from "./pages/ground.ts";
import { type Page, PAGES } from "./pages/index.ts";
import { probe, probeOrder, tried } from "./pages/probe.ts";

/** The app is drawn on a sheet this wide lying, this wide standing, and then scaled to the glass. */
const LYING = 1400, STANDING = 980;
/** Room at the top for the tablet's own clock and battery bar, which lies over the app, and at the bottom for its row
 * of buttons, which does too. Both measured on the standing tablet in the sim. */
const BAR = 54, DOCK = 80;
const RAIL = 132, BUTTONS = 104, HEAD = 66, NOTICE = 76;

const NOTICES: Readonly<Record<Pulse, readonly [title: string, text: string] | undefined>> = {
  never: ["The aircraft's systems do not run",
    "So there are no values to show. The sim's console says why: search it for WASM."],
  still: ["The values stand still", "The sim is paused, or the aircraft's systems have stopped."],
  running: undefined,
};
const LEGEND = ["live", "ready", "dead", "fault"] as const;

const icon = (paths: readonly string[]): Node =>
  h("svg", { viewBox: "0 0 24 24", style: size(38) }, paths.map(d => h("path", { d })));

export class Frame {
  dirt: Dirt = 0;
  private page: Page = PAGES[0];
  private open?: string;
  private readonly called: Record<string, number> = {};
  /** The last tries of the probe. */
  private tries: readonly (readonly string[])[] = [];

  /** Takes a tap on what is called `name`. Gives what the simulator is to be told, if anything. */
  press(name: string, now: Now): Order | undefined {
    const page = PAGES.find(one => "page-" + one.id === name);
    if (page) [this.page, this.open] = [page, undefined];
    else if (name.startsWith("dirt")) {
      this.dirt = name === "dirt1" ? 1 : 0;
      return { variable: "L:" + DIRT, unit: "number", value: this.dirt };
    } else if (name.startsWith("probe-")) {
      const given = probeOrder(name, now), last = given && tried(now);
      if (last && last.join() !== this.tries[0]?.join()) this.tries = [last, ...this.tries].slice(0, 7);
      return given;
    } else if (name.startsWith("do-")) {
      const given = order(name, now);
      if (given) this.called[name.slice(3)] = now("GROUND_TIME");
      return given;
    } else this.open = name === "close" || name === this.open ? undefined : name;
    return undefined;
  }

  /** The app on a glass of this many pixels. */
  view(wide: number, high: number, now: Now, pulse: Pulse): Node {
    const lying = wide >= high, scale = wide / (lying ? LYING : STANDING);
    const told = this.page.scheme || this.page.id === "probe";
    const notice = told ? NOTICES[pulse] : undefined;
    const sheet = { wide: Math.round(wide / scale), high: Math.round(high / scale) };
    const room = { wide: sheet.wide - (lying ? RAIL : 0),
      high: sheet.high - BAR - DOCK - HEAD - (lying ? 0 : BUTTONS) - (notice ? NOTICE : 0) };
    return h("div", { class: "do328 " + (lying ? "lying" : "standing"),
      style: `width:${sheet.wide}px;height:${sheet.high}px;transform:scale(${scale.toFixed(4)})` },
    h("div", { class: "nav" }, PAGES.map(one =>
      h("div", { class: "tab" + (one === this.page ? " here" : ""), role: "button", "data-press": "page-" + one.id },
        icon(one.icon), h("span", {}, one.name)))),
    h("div", { class: "main" },
      h("div", { class: "title" }, h("h1", {}, this.page.name), this.page.scheme && h("div", { class: "legend" },
        LEGEND.map((kind, i) => h("span", {}, h("svg", { viewBox: "-14 -14 28 28", style: size(28) },
          mark(kind === "fault" ? "live" : kind, kind === "fault", 0, 0)), this.page.scheme!.words[i] ?? "Fault")))),
      notice && h("div", { class: "notice " + pulse }, h("svg", { viewBox: "-16 -16 32 32", style: size(44) },
        mark("ready", pulse === "never", 0, 0)), h("div", {}, h("strong", {}, notice[0]), h("span", {}, notice[1]))),
      h("div", { class: "page", style: `height:${room.high}px` }, this.inside(room, now, pulse === "never"))));
  }

  private inside(room: { wide: number; high: number }, now: Now, blind: boolean): readonly (Node | undefined)[] {
    const { scheme } = this.page;
    if (this.page.id === "probe") return [probe(now, this.tries)];
    if (!scheme) return [this.page.id === "ground" ? ground(room, now, this.called) : aircraft(this.dirt)];
    return [picture(scheme, room, now, blind, this.open), this.told(scheme, now, blind)];
  }

  /** The details stand on the side away from what was tapped. */
  private told(scheme: Scheme, now: Now, blind: boolean): Node | undefined {
    const one = subjects(scheme).find(subject => subject.id === this.open);
    if (!one) return undefined;
    const wire = scheme.wires.find(({ contact }) => contact === one);
    const column = wire ? wire.way[wire.way.length - 1][0] : scheme.parts.find(part => part === one)!.at[0];
    return details(one, now, blind, column > (scheme.columns - 1) / 2);
  }
}
