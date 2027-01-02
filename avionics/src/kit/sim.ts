/** The link to the simulator: reads the values, keeps the time and lets a display draw itself.
 *
 * BaseInstrument, registerInstrument, RegisterViewListener and SimVar are there in the simulator's cockpit. Page:
 * "JavaScript instruments" of the 2024 SDK. */
import type { Display, Orders, Source, Values } from "./display.ts";
import { Pen } from "./pen.ts";
import { Facilities, type Listener } from "./facilities.ts";
import { Flown, LED, leads, unpack } from "./flown.ts";
import { planned } from "./planned.ts";
import { failed } from "./limiter.ts";
import { Mirror } from "./mirror.ts";
import { type Fix, read, Route } from "./route.ts";
import { Keeper } from "./state.ts";
import { fed, GUIDES, running } from "./supply.ts";
import { Ground } from "./terrain/ground.ts";
import { TerrainScope } from "./terrain/scope.ts";
import { Feeler } from "./traffic.ts";
import { type Beam, Scope } from "./weather.ts";

declare class BaseInstrument extends HTMLElement {
  get templateID(): string;
  readonly urlConfig: { index?: number };
  connectedCallback(): void;
  Update(): void;
}
declare function registerInstrument(tag: string, made: CustomElementConstructor): void;
declare function RegisterViewListener(name: string, ready?: () => void, once?: boolean): Listener;
declare const Coherent: {
  call(name: string, ...given: unknown[]): Promise<unknown>;
  on(name: string, heard: (...given: unknown[]) => void): void;
};
declare const SimVar: {
  GetSimVarValue(name: string, unit: string): unknown;
  SetSimVarValue(name: string, unit: string, value: number): Promise<unknown>;
};

/** A listener of the simulator, made at the first use and once for the whole page, as the SDK asks. It may be called
 * once the simulator has said that it is there; when it never says so, after two seconds (estimate). One that cannot be
 * made is tried again the next time. */
function listener(name: string): () => Promise<Listener> {
  let made: Promise<Listener> | undefined;
  return () => made ??= new Promise<Listener>(done => {
    const one: Listener = RegisterViewListener(name, () => setTimeout(() => done(one), 0), true);
    setTimeout(() => done(one), 2000);
  }).catch(wrong => { made = undefined; throw wrong; });
}
export const ROUTES = listener("JS_LISTENER_PLANNEDROUTE");
const [PLANS, PLACES, TRAFFIC, MAPS] = ["FLIGHTPLAN", "FACILITY", "AIR_TRAFFIC", "MAPS"].map(one => listener("JS_LISTENER_" + one));
/** Where the flight plan comes from: the route of the 2024 simulator, or else the call before it (route.ts). The flight
 * management unit looks after the first one itself (small/fms_tablet.ts), with a listener of its own for the places. */
const routeOf = (unit: boolean): Route => new Route([
  ...(unit ? [] : [{ number: 1, name: "GET_EFB_ROUTE",
    ask: planned(async () => (await ROUTES()).call("GET_EFB_ROUTE"), new Facilities(PLACES)) }]),
  { number: 2, name: "GET_FLIGHTPLAN", ask: async () => read(await (await PLANS()).call("GET_FLIGHTPLAN")) },
]);

const KEYS = listener("JS_LISTENER_KEYEVENT");
const TOGA = "AUTO_THROTTLE_TO_GA", PRESSED = "L:DO328_GA_PRESSED";

/** The player's key for take-off and go-around power. The simulator does nothing with it on an aircraft without an
 * autothrottle (seen there on 2027-01-01), so one page listens for it and counts it as a press of the button. */
export async function hearToga(): Promise<void> {
  await KEYS();
  Coherent.on("keyIntercepted", key => {
    if (key === TOGA) void SimVar.SetSimVarValue(PRESSED, "number", figure(PRESSED, "number") + 1);
  });
  await Coherent.call("INTERCEPT_KEY_EVENT", TOGA, 0);                  // 0: the simulator gets it too
}

/** The terrain's tiles lie beside the screens' pages: tools/terrain/. */
const TERRAIN = "/Pages/VCockpit/Instruments/Do328/terrain/";
function file(name: string): Promise<Uint8Array> {
  return new Promise((done, failed) => {
    const asked = new XMLHttpRequest(), none = () => failed(new Error("not read: " + name));
    asked.open("GET", TERRAIN + name);
    asked.responseType = "arraybuffer";
    // a file of the package's own may answer with the status 0, so what came tells
    asked.onload = () => asked.response?.byteLength && asked.status !== 404 ? done(new Uint8Array(asked.response)) : none();
    asked.onerror = none;
    asked.send();
  });
}
let ground: Ground | undefined;

type Any = Display<any, any, any>;
/** What a picture has for a screen outside the simulator (mirror.ts). */
type Outside = { url: string; words: string; dark: string };
/** Supplies, failures and the places of the traffic change seldom and are many: they are read once in so many seconds,
 * estimate. */
const SELDOM = 0.5;
const seldom = ([name, unit]: Source): boolean => unit === "supply" || /^L:DO328_(FAIL_|TCAS_\d)/.test(name);
/** One page tells our systems of the traffic and hears the take-off key, also while its screen is dark. */
const feels = (name: string, index: number): boolean => name === "mfd" && index === 1;
/** One page keeps the cockpit for the next flight (state.ts), also while its screen is dark. */
const keeps = (name: string): boolean => name === "volts";
/** More seconds than this between two pictures were a pause or a load, and do not count. */
const LONGEST = 1;

/** A value that is not there yet counts as 0 or as no text: the simulator may start the page before the aircraft. */
export function clean(value: unknown, unit: string): string | number {
  if (unit === "string") return typeof value === "string" ? value : "";
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}
const figure = (...one: Source): number => Number(ask(one));
/** `led`: our flight management unit follows its own plan, so its values stand for those of the simulator's GPS. */
function ask([name, unit, instead]: Source, led = false): string | number {
  if (led && LED[name]) {
    const value = clean(SimVar.GetSimVarValue(LED[name], "number"), "number");
    return unit === "string" ? unpack(Number(value)) : value;
  }
  if (unit === "supply") return fed(name, figure);
  const guidance = unit === "guidance";
  if (instead?.length && !(guidance ? figure(GUIDES, "number") > 0 : running(figure))) {
    return instead.reduce((sum, one) => sum + figure(...one), 0);
  }
  return clean(SimVar.GetSimVarValue(name, guidance ? "number" : unit), unit);
}

/** The simulator's light sensor for glass cockpits, 0 in the dark to 1 in the sun. */
const SENSOR: Source = ["GLASSCOCKPIT AUTOMATIC BRIGHTNESS", "number"];
/** Share of the picture's brightness that is left in the dark. The sensor tells 0.15 on a clear night over a city; with
 * the knobs at half the tapes and the sky burned out there at twice this share (seen in the simulator, 2026-12-31). */
const DARK = 0.1;
/** Where the knobs start, and what a small screen without a knob has. */
const HALF = 50;
const within = (part: number): number => Math.min(1, Math.max(0, part));

/** How much of the light a dimmer from 0 to 100 leaves, and the sensor. The knobs start at half, which has to be read
 * in the sun and must not blind at night, and the tubes never go quite dark: estimates. */
export const brightness = (dimmer: number, sensor = 1): number =>
  (0.1 + 0.9 * Math.sqrt(within(dimmer / 100))) * (DARK + (1 - DARK) * within(sensor) ** 2);

/** Draws one picture at the canvas's own sharpness. */
export function paint(canvas: HTMLCanvasElement, shown: Any, picture: unknown, light = 1): void {
  const on = canvas.getContext("2d");
  if (!on) return;
  on.setTransform(canvas.width / shown.width, 0, 0, canvas.height / shown.height, 0, 0);
  const pen = new Pen(on);
  pen.cover(shown.width, shown.height);
  if (light <= 0) return;
  const { under } = (picture ?? {}) as { under?: Beam };
  if (under) pen.cut(under.x, under.y, under.radius, under.open);
  on.save();
  shown.draw(pen, picture);
  on.restore();
  if (light < 1) pen.cover(shown.width, shown.height, "black", 1 - light);
}

/** Makes the simulator take the new picture. What is painted on a canvas does not count as a change of the page there:
 * the glass kept an old picture for minutes (seen on 2026-12-30), until a style changed. Nobody sees this one. */
function show(canvas: HTMLCanvasElement): void {
  canvas.style.opacity = canvas.style.opacity === "1" ? "0.999" : "1";
}

/** Makes a page of one kind of display. `all` has every kind, for a screen that can stand in for another one. */
export function register(name: string, all: Readonly<Record<string, (side: number) => Any>>): void {
  class Screen extends BaseInstrument {
    private own?: Any;
    private shown?: Any;                                    // what it draws: its own picture or that of another screen
    private place?: number;
    private memory: unknown;
    private last = 0;
    private route?: Route;
    private readonly flown = new Flown();
    private told = "";
    private kept: Record<string, unknown> = {};             // what is read seldom, and when it was
    private keptAt = 0;
    private hears = false;
    private keeper?: Keeper;
    private keeperAt = 0;
    private readonly feeler = new Feeler(TRAFFIC);
    private scope?: Scope;
    private mirror?: Mirror;
    private blank = "";
    private terrain?: TerrainScope;

    get templateID(): string {
      return "DO328_" + name.toUpperCase();
    }

    Update(): void {
      super.Update();
      const canvas = this.querySelector<HTMLCanvasElement>("canvas:not(.radar)"), now = Date.now() / 1000;
      if (feels(name, Number(this.urlConfig?.index) || 1)) {
        if (!this.hears) {
          this.hears = true;
          void hearToga();
        }
        void this.feeler.update(now, (...one) => figure(...one), (...one) => void SimVar.SetSimVarValue(...one));
      }
      if (keeps(name) && now - this.keeperAt >= 1) {
        this.keeperAt = now;
        this.keeper ??= new Keeper({ read: (variable, unit) => clean(SimVar.GetSimVarValue(variable, unit), unit),
          write: (variable, value, unit = "number") => void SimVar.SetSimVarValue(variable, unit, value),
          // the simulator marks the page "loading", then "briefing", then "ingame"
          flying: () => (document.body.getAttribute("gamestate") ?? "ingame") === "ingame" });
        this.keeper.step();
      }
      if (!canvas) return;
      const own = this.own ??= all[name](Number(this.urlConfig?.index) || 1), gone = now - this.last;
      if (gone >= 0 && gone < 1 / own.rate) return;
      this.last = now;
      const shown = this.choose(own);
      const seconds = gone > 0 && gone < LONGEST ? gone : 0;
      if (own.power && !ask(own.power)) {
        this.memory = undefined;                            // a unit that comes back on starts afresh
        if (own.dark) this.order(own.dark(this.values(own, seconds), seconds));
        this.radar(canvas, shown, undefined, seconds);
        paint(canvas, shown, undefined, 0);
        show(canvas);
        this.mirror?.show(this.blank, now);
        return;
      }
      this.memory ??= shown.start();
      const picture = shown.step(this.values(shown, seconds), this.memory, seconds);
      const { send = [] } = (picture ?? {}) as { send?: Orders };
      // the screen that this one stands in for gives its orders itself while it has power
      if (shown === own || (shown.power && !ask(shown.power))) this.order(send);
      this.radar(canvas, shown, (picture as { under?: Beam } | undefined)?.under, seconds);
      this.outside((picture as { mirror?: Outside } | undefined)?.mirror, now);
      const dimmer = own.dimmer ? Number(ask([own.dimmer, "number"])) : HALF;
      paint(canvas, shown, picture, brightness(dimmer, figure(...SENSOR)));
      show(canvas);
    }

    /** The same screen on a device of the player's desk. */
    private outside(shown: Outside | undefined, now: number): void {
      if (!shown) return;
      this.mirror ??= new Mirror(shown.url, url => new WebSocket(url));
      this.blank = shown.dark;
      this.mirror.show(shown.words, now);
    }

    /** The radar's picture, beneath the canvas: our terrain on a canvas of its own, and the simulator's map in an
     * image beneath that, for its rain, or for the ground where we have no terrain. */
    private radar(canvas: HTMLCanvasElement, { width, height }: Any, beam: Beam | undefined, seconds: number): void {
      const place = <E extends Node>(made: E, before: Node | null) => canvas.parentNode!.insertBefore(made, before);
      if (beam) this.terrain ??= new TerrainScope(ground ??= new Ground(file));
      const ours = this.terrain?.show(beam, () => {
        const sheet = document.createElement("canvas");
        sheet.className = "radar";
        return place(sheet, canvas);
      }, width, height, seconds, canvas.width / width);
      const map = ours ? undefined : beam;
      if (!map && !this.scope) return;
      this.scope ??= new Scope(`DO328_${name.toUpperCase()}_${Number(this.urlConfig?.index) || 1}`, MAPS,
        (...all) => Coherent.call(...all));
      this.scope.show(map, () => place(document.createElement("img"), canvas.parentNode!.firstChild ?? canvas), width,
        height, this.last);
    }

    private values(shown: Any, seconds: number): Values<any> {
      const values: Record<string, unknown> = {}, led = !shown.dark && leads(figure);
      if (Math.abs(this.last - this.keptAt) >= SELDOM) {
        this.kept = {};
        this.keptAt = this.last;
      }
      for (const key of Object.keys(shown.sources)) {
        const source: Source = shown.sources[key];
        values[key] = source[1] === "route" ? this.plan(seconds, !!shown.dark)
          : seldom(source) ? this.kept[source[0]] ??= ask(source) : ask(source, led);
      }
      return values as Values<any>;
    }

    private order(send: Orders): void {
      for (const [order, unit, value] of send) SimVar.SetSimVarValue(order, unit, value);
    }

    /** The display that the knob asks for. Without our systems the knobs do not stand where they rest. */
    private choose(own: Any): Any {
      if (!own.stands || !running(figure)) return this.shown ??= own;
      // a reversionary panel that has failed leaves each screen its own picture
      const place = failed(figure("L:DO328_FAIL_REV_CTRL", "number")) ? 1
        : Math.round(figure(own.stands.variable, "number"));
      if (this.shown && place === this.place) return this.shown;
      const [other, side] = own.stands.places[place] ?? [];
      this.place = place;
      this.memory = undefined;
      return this.shown = other && side ? all[other](side) : own;
    }

    /** The flight plan: that of our flight management unit if it has one, but for the unit itself. Which source gave
     * it, and how many places, is to be seen from outside: two variables for each screen, and a line on the console
     * when that changes. */
    private plan(seconds: number, unit: boolean): readonly Fix[] {
      const flown = unit ? undefined : this.flown.read(figure), own = this.route ??= routeOf(unit);
      const asked = flown ? { name: "flight management unit", source: 3 } : own;
      const fixes = flown ?? own.update(seconds), said = `${asked.name}, ${fixes.length} places`;
      if (said !== this.told) {
        const screen = `${name.toUpperCase()}_${Number(this.urlConfig?.index) || 1}`;
        this.told = said;
        console.info(`DO328 ${screen} flight plan: ${said}`);
        SimVar.SetSimVarValue("L:DO328_ROUTE_SOURCE_" + screen, "number", asked.source);
        SimVar.SetSimVarValue("L:DO328_ROUTE_PLACES_" + screen, "number", fixes.length);
      }
      return fixes;
    }
  }
  registerInstrument("do328-" + name, Screen);
}
