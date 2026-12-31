/** The route of the simulator's tablet: JS_LISTENER_PLANNEDROUTE, SDK of 2024. The pilot plans there, and may send the
 * route to the avionics or ask them for theirs. The names of the two buttons' events and of the answer: the SDK's pages
 * on them, and Microsoft's own framework for the event of the question. */
import type { Listener } from "../kit/facilities.ts";

/** Seconds between two looks at the planned route: estimate, as in kit/route.ts. */
const EVERY = 5;

export interface Tablet {
  /** The planned route when it was asked for the last time; undefined before the first answer. */
  readonly route: unknown;
  /** Asks again after a while. */
  update(seconds: number): void;
  /** What the pilot has sent to the avionics since the last call. */
  sent(): unknown;
  /** Answers the pilot's question for the avionics' route. */
  answer(route: () => object | undefined): void;
}
/** No tablet at all, for tests and pictures. */
export const SILENT: Tablet = { route: undefined, update: () => {}, sent: () => undefined, answer: () => {} };

export class Planned implements Tablet {
  route: unknown;
  private pushed: unknown;
  private readonly asked: unknown[] = [];
  private wait = 0;
  private busy = false;
  private heard = false;
  private readonly made: () => Promise<Listener>;

  constructor(made: () => Promise<Listener>) {
    this.made = made;
  }

  update(seconds: number): void {
    this.wait -= seconds;
    if (this.wait > 0 || this.busy) return;
    this.wait = EVERY;
    this.busy = true;
    this.look().catch(() => { this.route ??= null; }).then(() => { this.busy = false; });
  }

  private async look(): Promise<void> {
    const listener = await this.made();
    if (!this.heard) {
      this.heard = true;
      listener.on("AvionicsRouteSync", (route: unknown) => { this.pushed = route; });
      listener.on("AvionicsRouteRequested", (question: unknown) => { this.asked.push(question); });
    }
    this.route = await listener.call("GET_EFB_ROUTE") ?? null;
  }

  sent(): unknown {
    const { pushed } = this;
    this.pushed = undefined;
    return pushed;
  }

  answer(route: () => object | undefined): void {
    for (const question of this.asked.splice(0)) {
      const mine = route();
      if (mine) this.made().then(listener => listener.call("REPLY_TO_AVIONICS_ROUTE_REQUEST", mine, question))
        .catch(() => {});
    }
  }
}
