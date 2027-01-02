/** The computer behind the flight management unit: it owns the plan, takes the pilot's entries and the route of the
 * simulator's tablet, and follows the legs. It goes on while the unit's own screen is dark, for the real one is part of
 * another box (AOM volume 2, PDF page 915).
 *
 * Two plans can be there: this one, and the one that the simulator's GPS flies. docs/ARCHITECTURE.md says which counts
 * when. */
import type { Orders } from "../kit/display.ts";
import { type Base, EMPTY, type Facility, type Keeper, Left, type Leg, type Message, type Plan,
  Refused } from "./fms_base.ts";
import { Finder, legOf, limits } from "./fms_entry.ts";
import { fromFixes, fromRoute, toRoute, useful } from "./fms_load.ts";
import type { Hold } from "../kit/holds.ts";
import { Holds } from "./fms_hold.ts";
import type { Said } from "./fms_page.ts";
import { placesOf as milesOn } from "./fms_plan.ts";
import { Perf } from "./fms_perf.ts";
import { caught, closed, direct, divert, HERE as PPOS, insert, limit, open, remove, setDestination, setOrigin,
  shown } from "./fms_route.ts";
import { Sender } from "./fms_send.ts";
import type { Now } from "./fms_sources.ts";
import { type Steer, steer } from "./fms_steer.ts";
import { check, Offset } from "./fms_offset.ts";
import { Library, paperShelf, type Shelf } from "./fms_stored.ts";
import type { Tablet } from "./fms_tablet.ts";

/** Within so many miles of an airport the unit takes it as the origin by itself: issue #41, section 4, step 3. */
const HERE = 3;
/** How often a route is looked up again when some of its places did not come: estimate. */
const TRIES = 3;
/** Seconds until an entry that gets no answer is given up: estimate. */
const PATIENCE = 20;
/** Miles from the destination within which the way to the alternate is offered: Honeywell's manual of the same family.
 */
export const NEAR = 25;

const placesOf = (plan: Plan): string => shown(plan).map(one => `${one.ident} ${one.gap ?? ""}`).join();

export class Brain {
  readonly base: Base;
  readonly finder: Finder;
  /** What is waiting for a yes: a change of the leg that is being flown. */
  pending: Plan | undefined;
  question = "";
  /** Several places of one name, of which the pilot has to choose. */
  choice: { readonly found: readonly Facility[]; readonly answer: (one?: Facility) => void } | undefined;
  /** Words of the unit that wait for the scratch pad. */
  readonly told: Message[] = [];
  readonly stored: Library;
  /** The stored plan that was picked, by its name. */
  wanted = "";
  readonly offset = new Offset();
  readonly holds = new Holds();
  private marked: readonly [number, number] = [0, 0];
  private since = 1;                                        // seconds
  /** An entry is being looked up. */
  busy = false;
  /** The pilot has typed something into this plan: the tablet's route does not replace it by itself any more. */
  touched = false;
  plan: Plan = EMPTY;
  /** Speeds, times and fuel. */
  readonly perf = new Perf();
  found: Steer | undefined;
  /** The unit follows the legs itself; else the simulator's GPS flies the same plan and says where we are. */
  leads = false;
  private readonly keeper: Keeper;
  private readonly tablet: Tablet;
  private readonly sender = new Sender();
  private now: Now | undefined;
  private known = "";
  /** The route or list that was looked at last: the same one again says nothing new. */
  private last: unknown;
  /** The places of the route that was taken: with others the simulator's GPS does not fly our plan any more. */
  private taken = "";
  private tries = 0;
  private loading = false;
  /** Where the airport beside the aircraft was looked for. */
  private looked = "";

  constructor(base: Base, keeper: Keeper, tablet: Tablet, shelf: Shelf = paperShelf()) {
    this.base = base;
    this.keeper = keeper;
    this.tablet = tablet;
    this.stored = new Library(shelf);
    this.finder = new Finder(base, found => new Promise((take, leave) => {
      if (this.loading) return take(found[0]);              // nobody has typed it
      this.choice = { found, answer: one => {
        this.choice = undefined;
        if (one) take(one);
        else leave(new Left());
      } };
    }));
  }

  private get flying(): boolean {
    return !!this.now && !(this.now.ground > 0.5);
  }

  /** A plan from outside. */
  private adopt(plan: Plan): void {
    this.keep(plan);
    this.taken = placesOf(plan);
  }

  private keep(plan: Plan): void {
    this.keeper.write(plan);
    this.plan = this.keeper.read();
  }

  /** Makes a plan of the pilot's the one that counts. In the air a change of the active leg waits for a yes. */
  change(plan: Plan, question = ""): "asks" | undefined {
    const to = (one: Plan) => shown(one).find(({ leg }) => leg >= one.active);
    const [before, after] = [to(this.plan), to(plan)];
    const other = before?.ident !== after?.ident || before?.lat !== after?.lat;
    if (shown(this.plan).length > 1 && (question || this.flying && before && other)) {
      this.pending = plan;
      this.question = question || "CHANGE ACTIVE LEG?";
      return "asks";
    }
    this.keep(plan);
    this.touched = plan.legs.length > 0;                    // an empty plan may be filled by the tablet again
    return undefined;
  }

  /** The answer to the question. */
  confirm(yes: boolean): void {
    const { pending } = this;
    this.pending = undefined;
    if (!yes || !pending) return;
    this.touched = true;
    this.keep(pending);
  }

  /** Does something that may have to ask the navigation data. Gives the message for what it cannot do. */
  async attempt(work: () => Promise<Plan>, question = ""): Said {
    if (this.busy) return undefined;
    this.busy = true;
    let late: ReturnType<typeof setTimeout> | undefined;
    try {
      const plan = await Promise.race([work(), new Promise<never>((_, failed) => {
        const wait = () => {
          late = setTimeout(() => this.choice ? wait() : failed(new Refused("NOT IN DATA BASE")), PATIENCE * 1000);
        };
        wait();
      })]);
      return this.change(plan, question);
    } catch (wrong) {
      if (wrong instanceof Left) return "left";
      if (!(wrong instanceof Refused)) console.error("DO328 FMS:", wrong);
      return wrong instanceof Refused ? wrong.words : "NOT IN DATA BASE";
    } finally {
      clearTimeout(late);
      this.busy = false;
    }
  }

  private get here() {
    return this.now && { lat: this.now.lat, lon: this.now.lon };
  }

  /** The airport at the start. In the air it is behind us and stays. */
  origin(entry: string) {
    return this.attempt(async () => {
      if (this.flying && shown(this.plan).length > 1) throw new Refused("INVALID ENTRY");
      const { leg, runway } = await this.finder.airport(entry, this.here);
      return setOrigin(this.plan, leg, runway);
    });
  }

  destination(entry: string) {
    return this.attempt(async () => {
      const { leg, runway } = await this.finder.airport(entry, this.here);
      return setDestination(this.plan, leg, runway);
    });
  }

  alternate(entry: string | undefined) {
    return this.attempt(async () => {
      const leg = entry === undefined ? undefined : (await this.finder.airport(entry, this.here)).leg;
      return { ...this.plan, alternate: leg?.icao, alternateAt: leg?.at };
    });
  }

  /** Goes on to the alternate from the destination. */
  toAlternate() {
    return this.attempt(async () => {
      const airport = this.plan.alternate && await this.base.load(this.plan.alternate);
      if (!airport) throw new Refused("NOT IN DATA BASE");
      return divert(this.plan, legOf(airport));
    });
  }

  /** Places, airways and the rest before the leg at `index`; the open end of the plan is one of these too. */
  enter(index: number, entry: string) {
    return this.attempt(async () => {
      const { plan } = this, before = plan.legs.slice(0, index).filter(leg => leg.at).pop();
      if (index < plan.active && this.flying) throw new Refused("INVALID ENTRY");
      return insert(plan, index, await this.finder.legs(entry, before));
    });
  }

  erase(index: number) {
    return this.attempt(async () => {
      if (this.flying && index < this.plan.active) throw new Refused("INVALID DELETE");
      return remove(this.plan, index);
    });
  }

  /** Straight from here to a leg ahead, as the key DIR offers it. No question is asked: the key says it. */
  async direct(index: number): Said {
    const { now } = this;
    if (!now || this.busy) return "NOT AVAILABLE";
    const at = { lat: now.lat, lon: now.lon };
    return this.keeping(() => {
      const plan = direct(this.plan, index, { ident: PPOS, at, icao: this.base.own(PPOS, at) });
      [this.holds.on, this.holds.draft, this.pending] = [false, undefined, undefined];
      this.keep(plan);
      this.touched = true;
    });
  }

  /** The limits of a place; none for DEL. */
  limits(index: number, entry: string | undefined) {
    return this.attempt(async () => {
      if (entry === undefined) return limit(this.plan, index, { feet: undefined, limit: undefined, speed: undefined });
      const found = limits(entry);
      if (!found) throw new Refused("INVALID ENTRY");
      return limit(this.plan, index, found);
    });
  }

  /** Makes a stored plan the active one. */
  recall(name: string, back = false) {
    return this.attempt(async () => {
      const plan = this.stored.plan(name, back), { now } = this;
      if (!plan) throw new Refused("NOT IN DATA BASE");
      return this.flying && now ? caught(plan, now, this.track(now)) : plan;
    }, "REPLACE ACTIVE PLAN?");
  }

  /** Keeps the active plan: on the ground only. */
  async store(name: string): Said {
    return this.keeping(() => {
      if (this.flying) throw new Refused("NOT AVAILABLE");
      this.stored.store(name, this.plan);
    });
  }

  async forget(name: string): Said {
    return this.keeping(() => {
      this.stored.drop(name);
      if (this.wanted === name) this.wanted = "";
    });
  }

  private keeping(work: () => void): Message | undefined {
    try {
      work();
      return undefined;
    } catch (wrong) {
      if (!(wrong instanceof Refused)) console.error("DO328 FMS:", wrong);
      return wrong instanceof Refused ? wrong.words : "NOT AVAILABLE";
    }
  }

  /** Opens the page of a holding pattern at a leg. */
  async hold(leg: number): Said {
    return this.now && this.holds.open(this.plan, leg, this.now) ? "hold" : "INVALID ENTRY";
  }

  /** Puts a pattern into the plan, or takes it out. */
  held(leg: number, hold: Hold | undefined) {
    this.holds.draft = undefined;
    if (!hold) this.holds.on = false;
    return this.attempt(async () => limit(this.plan, leg, { hold }));
  }

  get openEnd(): number | undefined {
    return closed(this.plan) ? undefined : open(this.plan);
  }

  /** A plan that is whole can be kept while the aircraft stands. */
  get stores(): boolean {
    return !this.flying && !!this.plan.origin && closed(this.plan);
  }

  /** The way to the alternate is offered near the destination. */
  get diverts(): boolean {
    if (!this.plan.alternate || !this.found || !this.flying) return false;
    const { places, index } = this.found;
    return index === places.length - 1 && this.found.distance < NEAR;
  }

  /** The values as the pages need them: with this plan and where we are on it. */
  seen(now: Now): Now {
    if (!this.plan.legs.length) return now;
    const { found } = this;
    if (!found) return { ...now, route: [], plan: 0, next: "", previous: "" };
    const { places, index, distance, track, aside } = found, [previous, next] = [places[index - 1], places[index]];
    if (!this.leads) return { ...now, route: places, index };
    return { ...now, route: places, plan: 1, index, next: next.ident, previous: previous.ident, distance, track, aside,
      height: 0 };
  }

  /** Miles to the end of the climb and to the start of the descent, which goes down to the landing elevation of the
   * pressure panel at the angle of PERF INIT. `now` as the pages have it. */
  ends(now: Now): { top?: number; start?: number } {
    const { altitude, climb, speed, wanted } = now, start = this.perf.descent(now, milesOn(now), this.arrives);
    return { start, ...(climb > 200 && wanted > altitude + 100 && { top: (wanted - altitude) / climb / 60 * speed }) };
  }

  /** Whether a leg is one of the arrival or the approach. */
  private arrives = (leg: number): boolean => ["arrival", "approach"].includes(this.plan.legs[leg]?.part);

  /** The same for the maps: 0 for none. */
  private marks(now: Now, seconds: number): readonly [number, number] {
    this.since += seconds;
    if (this.since < 1) return this.marked;
    this.since = 0;
    const { top = 0, start = 0 } = this.found && this.flying ? this.ends(this.seen(now)) : {};
    const told = (miles: number) => miles > 0 && miles < this.found!.rest ? Math.round(miles * 10) / 10 : 0;
    return this.marked = [top && told(top), start && told(start)];
  }

  /** Called at every picture, and while the screen is dark. `messages` lights the lamp. */
  follow(now: Now, seconds: number, messages: boolean): Orders {
    this.now = now;
    this.tablet.update(seconds);
    this.take(now);
    this.tablet.answer(() => shown(this.plan).length > 1 ? toRoute(this.plan) : undefined);
    const beside = this.offset.miles !== 0 || this.plan.legs.some((leg, i) => leg.hold && i >= this.plan.active);
    this.leads = beside || placesOf(this.plan) !== this.taken || !(now.plan > 0.5) || !this.agrees(now);
    this.found = this.steered(now);
    if (this.offset.miles && !check(this.plan, this.found, now)) {
      this.offset.miles = 0;
      this.told.push("OFFSET CANCEL");
    }
    const next = this.found?.places[this.found.index + 1];
    if (this.leads && this.found && !this.busy && !this.pending && this.holds.passes(this.plan, this.found) && next) {
      this.keep({ ...this.plan, active: next.leg });
      this.found = this.steered(now);
    }
    this.perf.follow(now, this.found?.rest);
    const seen = this.found && this.flying ? this.seen(now) : undefined;
    return this.sender.orders(this.found, this.leads, messages, this.offset.miles, this.marks(now, seconds),
      this.holds.on, seen && this.perf.profile(seen, milesOn(seen), this.arrives));
  }

  private steered(now: Now): Steer | undefined {
    return steer(this.plan, now, this.offset.miles, this.holds.on);
  }

  /** While the simulator's GPS flies this plan its next place is ours: it is found by its name. */
  private agrees(now: Now): boolean {
    const places = shown(this.plan), at = places.map((one, i) => one.ident === now.next ? i : -1).filter(i => i > 0)
      .sort((a, b) => Math.abs(a - now.index) - Math.abs(b - now.index))[0];
    if (at === undefined) return false;
    const { leg } = places[at];
    if (leg !== this.plan.active && !this.busy && !this.pending) this.keep({ ...this.plan, active: leg });
    return true;
  }

  /** Takes a route from the tablet: one that the pilot sends always, the planned one while nothing was typed here. */
  private take(now: Now): void {
    if (this.loading || this.busy || this.pending) return;
    const sent = this.tablet.sent();
    if (useful(sent)) return this.load(sent, now, true);
    if (this.touched) return;
    const { route } = this.tablet, found = useful(route) ? route : now.route;
    if (found === this.last) return this.nearby(now);
    this.last = found;
    if (useful(route)) {
      const said = JSON.stringify(route);
      if (said !== this.known) this.tries = 0;
      if (said !== this.known || this.tries > 0 && this.tries < TRIES) this.load(route, now, false);
      return;
    }
    if (route === undefined && now.route.length < 2) return this.nearby(now);
    // the simulator has a plan that the tablet does not know
    const told = JSON.stringify(now.route);
    if (now.route.length > 1 && told !== this.known) {
      this.known = told;
      this.adopt(caught(fromFixes(now.route, this.base), now, this.track(now)));
    } else if (now.route.length < 2) this.nearby(now);
  }

  private track(now: Now): number | undefined {
    return now.speed > 40 ? now.course + now.magvar : undefined;
  }

  private load(route: unknown, now: Now, sent: boolean): void {
    this.known = JSON.stringify(route);
    this.loading = true;
    fromRoute(route, this.base, this.finder).then(({ plan, whole }) => {
      if (this.busy || this.pending || this.touched && !sent) { // the pilot was faster
        if (!this.touched) [this.known, this.last] = ["", undefined];
        return;
      }
      this.touched = false;
      this.tries = whole ? 0 : this.tries + 1;
      const { alternate, alternateAt } = this.plan;
      if (shown(plan).length > 1) {
        const mine = { ...plan, ...(alternate && { alternate, alternateAt }) };
        this.adopt(now.ground > 0.5 ? mine : caught(mine, now, this.track(now)));
      }
    }).catch(wrong => { console.error("DO328 FMS:", wrong); }).then(() => { this.loading = false; });
  }

  /** The airport where the aircraft stands is the origin. It is looked for once at each place, about half a mile wide:
   * the aircraft may first be somewhere else while the flight loads. */
  private nearby(now: Now): void {
    const place = `${now.lat.toFixed(2)} ${now.lon.toFixed(2)}`;
    if (place === this.looked || !(now.ground > 0.5) || this.plan.legs.length || now.lat === 0 && now.lon === 0) return;
    this.looked = place;
    this.base.airport({ lat: now.lat, lon: now.lon }, HERE).then(found => {
      if (!found || this.plan.legs.length || this.touched) return;
      const leg: Leg = { ...legOf(found), part: "origin" };
      this.keep({ ...EMPTY, origin: leg.icao, legs: [leg] });
    }, () => { this.looked = ""; });
  }
}
