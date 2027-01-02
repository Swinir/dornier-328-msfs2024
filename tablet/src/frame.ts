/** The app's frame: the buttons of the pages, the title, the word on whether the systems run, and the page. It knows
 * neither the simulator nor the browser: `view` gives a tree, `press` takes what was tapped. */
import type { Pulse } from "./kit/alive.ts";
import { details } from "./kit/details.ts";
import { mark, picture, size } from "./kit/draw.ts";
import { type Now, type Scheme, subjects } from "./kit/scheme.ts";
import { h, type Node } from "./kit/tree.ts";
import { aircraft, column, DIRT, type Dirt, pedals, state } from "./pages/aircraft.ts";
import { autopilot, choose } from "./pages/autopilot.ts";
import { Brief, type Desk, NOBODY } from "./pages/brief.ts";
import { type Choice, failures, FIRST, pick } from "./pages/failures.ts";
import { refuelRow, ROW, transfer } from "./pages/refuel.ts";
import { ground, order, type Order } from "./pages/ground.ts";
import { levers, press as lever } from "./pages/levers.ts";
import { load, sheet } from "./pages/load.ts";
import { type Page, PAGES } from "./pages/index.ts";
import { Runway } from "./pages/runway.ts";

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
  /** The page Aircraft shows the calibration of the levers. */
  private calibrating = false;
  /** The reset of a livery has been tapped once, and waits for the second tap. */
  private asked = false;
  private page: Page = PAGES[0];
  private open?: string;
  private choice: Choice = FIRST;
  private readonly called: Record<string, number> = {};
  readonly brief: Brief;
  private readonly runway = new Runway();

  constructor(desk: Desk = NOBODY) {
    this.brief = new Brief(desk);
  }

  /** Takes a tap on what is called `name`. Gives what the simulator is to be told. */
  press(name: string, now: Now): readonly Order[] {
    const sure = this.asked;
    this.asked = name === "forget" && !sure;
    if (name === "state" || name === "state-failures" || name === "forget" && sure) return state(name, now);
    if (name === "forget") return [];
    const page = PAGES.find(one => "page-" + one.id === name);
    if (page) [this.page, this.open] = [page, undefined];
    else if (name.startsWith("dirt")) {
      this.dirt = name === "dirt1" ? 1 : 0;
      return [{ variable: "L:" + DIRT, unit: "number", value: this.dirt }];
    } else if (name.startsWith("column-")) return column(name, now);
    else if (name === "pedals") return pedals(now);
    else if (name === "lever-open" || name === "lever-close") this.calibrating = name === "lever-open";
    else if (name.startsWith("lever-")) return lever(name, now);
    else if (name.startsWith("auto-")) return choose(name);
    else if (name.startsWith("fail-")) {
      const [choice, orders] = pick(name, now, this.choice);
      this.choice = choice;
      return orders;
    } else if (name.startsWith("load-")) return load(name, now);
    else if (name.startsWith("xfer-")) return transfer(name);
    else if (name.startsWith("brief-")) return this.brief.press(name, now);
    else if (name.startsWith("run-")) this.runway.press(name, now);
    else if (name.startsWith("do-")) {
      const given = order(name, now);
      if (given) this.called[name.slice(3)] = now("GROUND_TIME");
      return given ? [given] : [];
    } else this.open = name === "close" || name === this.open ? undefined : name;
    return [];
  }

  /** The app on a glass of this many pixels. */
  view(wide: number, high: number, now: Now, pulse: Pulse): Node {
    const lying = wide >= high, scale = wide / (lying ? LYING : STANDING), notice = this.page.scheme && NOTICES[pulse];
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
    if (this.page.id === "failures") return [failures(room.wide > room.high, now, this.choice)];
    if (this.page.id === "autopilot") return [autopilot(now)];
    if (this.page.id === "runway") return [this.runway.view(now)];
    if (this.page.id === "load") {
      return [sheet(room.wide > room.high, now, this.brief.step === "shut" ? undefined : this.brief.view(now))];
    }
    if (this.page.id === "ground") return [ground(room, now, this.called)];
    if (!scheme) return [this.calibrating ? levers(now) : aircraft(this.dirt, now, this.asked)];
    const row = this.page.id === "fuel" ? refuelRow(now) : undefined;
    const high = room.high - (row ? ROW : 0);
    return [picture(scheme, { wide: room.wide, high }, now, blind, this.open), row, this.told(scheme, now, blind)];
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
