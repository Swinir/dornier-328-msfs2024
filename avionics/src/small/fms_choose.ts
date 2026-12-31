/** The choice of departure, arrival and approach. One page shows what is chosen and leads to the lists; REVIEW shows
 * the legs, ACTIVATE puts them into the plan. What can be chosen and in which order is from Honeywell's manual for a
 * later unit of the same family; the look of the pages is an estimate. */
import { clamp } from "../kit/numbers.ts";
import type { Chosen, Facility, Plan, Runway } from "./fms_base.ts";
import { Refused } from "./fms_base.ts";
import type { Brain } from "./fms_brain.ts";
import { legOf } from "./fms_entry.ts";
import { type Action, Page, type Said } from "./fms_page.ts";
import { leg as way, type Place } from "./fms_plan.ts";
import { placeLine } from "./fms_plan_page.ts";
import * as procedures from "./fms_procs.ts";
import { setDeparture, setLanding, shown } from "./fms_route.ts";
import type { LineKey, Now } from "./fms_sources.ts";

type Kind = "departure" | "arrival";
/** The lists: of a departure the runway, the procedure and its way out; of an arrival also the approach and its ways
 * in. */
type List = "RUNWAYS" | "SIDS" | "DEPARTURE TRANS" | "STARS" | "ARRIVAL TRANS" | "APPROACHES" | "APPROACH TRANS";
/** Lines of a list on one page. */
const LINES = 6;

export class Chooser {
  private readonly brain: Brain;
  private kind: Kind = "departure";
  private airport: Facility | undefined;
  private list: List | undefined;
  private review: Plan | undefined;
  private runway: Runway | undefined;
  /** The departure or the arrival, and the approach. */
  private main: Chosen | undefined;
  private approach: Chosen | undefined;

  constructor(brain: Brain) {
    this.brain = brain;
  }

  prompt(kind: Kind): Action {
    return { go: "procedure", run: () => this.open(kind) };
  }

  private async open(kind: Kind): Said {
    const { plan, base } = this.brain, icao = kind === "departure" ? plan.origin : plan.destination;
    if (!icao || this.brain.busy) return "NOT AVAILABLE";
    const airport = await base.load(icao).catch(() => undefined);
    if (!airport) return "NOT IN DATA BASE";
    const start = kind === "departure";
    Object.assign(this, { kind, airport, review: undefined, runway: start ? plan.takeoff : plan.landing,
      main: start ? plan.departure : plan.arrival, approach: start ? undefined : plan.approach });
    this.list = start && !this.runway ? "RUNWAYS" : undefined;
    return undefined;
  }

  private get all(): any {
    return this.kind === "departure" ? this.airport?.departures : this.airport?.arrivals;
  }

  /** What a list offers, and what a choice does. Then the next list opens by itself, if there is one. */
  private offers(list: List): { name: string; mine: boolean; choose: () => void }[] {
    const airport = this.airport!, { runway } = this, next = (after?: List) => { this.list = after; };
    const none = (mine: boolean, choose: () => void) => ({ name: "NONE", mine, choose });
    const ways = (one: Chosen, all: any, keep: (way: Chosen) => void) =>
      [none(one.transitionIndex < 0, () => keep(procedures.chosen(all, one.name, one.index, -1, runway))),
        ...procedures.transitions(all?.[one.index]).map(({ name, index }) => ({ name,
          mine: index === one.transitionIndex,
          choose: () => keep(procedures.chosen(all, one.name, one.index, index, runway)) }))];
    const main = (found: readonly procedures.Item[], after: List) =>
      [none(!this.main, () => { this.main = undefined; next(); }), ...found.map(({ name, index }) => ({ name,
        mine: index === this.main?.index, choose: () => {
          this.main = procedures.chosen(this.all, name, index, -1, runway);
          next(procedures.transitions(this.all[index]).length ? after : undefined);
        } }))];
    switch (list) {
      case "RUNWAYS": return this.brain.base.runways(airport).map(one => ({ name: one.name,
        mine: one.name === runway?.name, choose: () => { this.land(one); next(this.kind === "departure" ? "SIDS"
          : undefined); } }));
      case "SIDS": return main(procedures.departures(airport, runway), "DEPARTURE TRANS");
      case "STARS": return main(procedures.arrivals(airport, runway), "ARRIVAL TRANS");
      case "APPROACHES": return [none(!this.approach, () => { this.approach = undefined; next(); }),
        ...procedures.approaches(airport, runway).map(({ name, index }) => ({ name,
          mine: index === this.approach?.index,
          choose: () => {
            const one = airport.approaches[index], called = procedures.runwayName(one.runwayNumber,
              one.runwayDesignator);
            const to = this.brain.base.runways(airport).find(({ name }) => name === called);
            if (to) this.land(to);
            this.approach = procedures.chosen(airport.approaches, name, index, -1);
            next(procedures.transitions(one).length ? "APPROACH TRANS" : undefined);
          } }))];
      case "APPROACH TRANS": return this.approach ? ways(this.approach, airport.approaches,
        way => { this.approach = way; next(); }) : [];
      default: return this.main ? ways(this.main, this.all, way => { this.main = way; next(); }) : [];
    }
  }

  /** Another runway: what does not lead to it or from it goes, as in the manual named above. */
  private land(runway: Runway): void {
    const airport = this.airport!, { main, approach, kind } = this;
    this.runway = runway;
    const offered = kind === "departure" ? procedures.departures(airport, runway) : procedures.arrivals(airport,
      runway);
    this.main = main && offered.some(one => one.index === main.index)
      ? procedures.chosen(this.all, main.name, main.index, main.transitionIndex, runway) : undefined;
    if (approach && !procedures.approaches(airport, runway).some(one => one.index === approach.index)) {
      this.approach = undefined;
    }
  }

  /** The plan with what is chosen. */
  private async made(): Promise<Plan> {
    const { airport, runway, main, approach, brain: { base, plan } } = this;
    if (!airport) throw new Refused("NOT IN DATA BASE");
    if (this.kind === "departure") {
      return setDeparture(plan, runway, main, main ? await procedures.departureLegs(airport, main, base) : []);
    }
    const { down, missed } = approach ? await procedures.approachLegs(airport, approach, base) : { down: [],
      missed: [] };
    return setLanding(plan, legOf(airport), { landing: runway, arrival: main, approach,
      arrivalLegs: main ? await procedures.arrivalLegs(airport, main, base) : [], approachLegs: down,
      missedLegs: missed });
  }

  private activate(): Action {
    return { go: "plan", run: () => this.brain.attempt(() => this.made()) };
  }

  private async look(): Said {
    try {
      this.review = await this.made();
      return undefined;
    } catch (wrong) {
      return wrong instanceof Refused ? wrong.words : "NOT IN DATA BASE";
    }
  }

  page(now: Now, asked: number): Page {
    const name = this.kind.toUpperCase();
    if (!this.airport) return new Page(name);
    if (this.review) return this.reviewed(this.review, now, asked);
    return this.list ? this.listed(this.list, asked) : this.summary(`${this.airport.icaoStruct.ident} ${name}`);
  }

  private back(page: Page): Page {
    return page.prompt(8, "LINE_L4", this.kind.toUpperCase(), { go: "procedure",
      run: () => { this.list = this.review = undefined; } });
  }

  private listed(list: List, asked: number): Page {
    const offers = this.offers(list), sheets = Math.max(1, Math.ceil(offers.length / LINES));
    const sheet = clamp(asked, 1, sheets), page = new Page(list, sheet, sheets);
    offers.slice(sheet * LINES - LINES, sheet * LINES).forEach(({ name, mine, choose }, i) => {
      const row = 3 + (i % 3) * 2, key = `LINE_${i < 3 ? "L" : "R"}${i % 3 + 1}` as LineKey;
      const words = name.slice(0, 11), how = { colour: "green", inverse: mine } as const;
      if (i < 3) page.put(row, 0, words, how);
      else page.right(row, words, how);
      page.keys[key] = { go: "procedure", run: choose };
    });
    if (!offers.length) page.put(4, 5, "NOT IN DATA BASE", { colour: "amber" });
    return this.back(page);
  }

  private summary(title: string): Page {
    const page = new Page(title), start = this.kind === "departure", { main, approach, runway } = this;
    const line = (n: 1 | 2 | 3, side: "L" | "R", label: string, value: string | undefined, list: List) => {
      const row = 1 + n * 2, key = `LINE_${side}${n}` as LineKey;
      if (side === "L") page.put(row - 1, 1, label, { small: true });
      else page.right(row - 1, label + " ", { small: true });
      page.prompt(row, key, "", { go: "procedure", run: () => { this.list = list; } });
      const words = (value || "-----").slice(0, 10), how = { colour: value ? "green" : "white" } as const;
      page.put(row, side === "L" ? 1 : 23 - words.length, words, how);
    };
    line(1, "L", "RUNWAY", runway?.name, "RUNWAYS");
    line(2, "L", start ? "SID" : "STAR", main?.name, start ? "SIDS" : "STARS");
    if (main) line(3, "L", "TRANSITION", main.transition, start ? "DEPARTURE TRANS" : "ARRIVAL TRANS");
    if (!start) line(1, "R", "APPROACH", approach?.name, "APPROACHES");
    if (approach) line(2, "R", "APPR TRANS", approach.transition, "APPROACH TRANS");
    return page.prompt(8, "LINE_L4", "REVIEW", { go: "procedure", run: () => this.look() })
      .prompt(8, "LINE_R4", "ACTIVATE", this.activate());
  }

  /** The legs of what is chosen, three to a page, with the place before them. */
  private reviewed(plan: Plan, now: Now, asked: number): Page {
    const places = shown(plan), mine = this.kind === "departure" ? ["departure"] : ["arrival", "approach",
      "destination"];
    const rows = places.map((to, i): Place & { mine: boolean } => {
      const from = places[i - 1], flown = from && way(from, to);
      return { ident: to.ident, height: to.feet, limit: to.limit, speed: to.speed,
        mine: mine.includes(plan.legs[to.leg].part),
        ...(flown && { course: flown.course - now.magvar, miles: flown.miles }) };
    }).filter(one => one.mine);
    const sheets = Math.max(1, Math.ceil(rows.length / 3)), sheet = clamp(asked, 1, sheets);
    const page = new Page("PROCEDURE", sheet, sheets);
    rows.slice(sheet * 3 - 3, sheet * 3).forEach((place, i) => placeLine(page, i, place, "green", null));
    if (!rows.length) page.put(4, 6, "NO WAYPOINTS");
    return this.back(page).prompt(8, "LINE_R4", "ACTIVATE", this.activate());
  }
}
