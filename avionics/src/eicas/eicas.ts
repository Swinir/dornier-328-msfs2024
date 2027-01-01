/** The engine and crew alerting display, the middle screen. There is one, so the side does not matter. Its manual is
 * chapter 13 of AOM volume 2, from PDF page 621. */
import { display, type Orders, Press, Turn } from "../kit/display.ts";
import { crossed } from "../kit/cross.ts";
import { tempered, works } from "../kit/health.ts";
import { Alerts, CROSSED, packed } from "./alerts.ts";
import { CALL, Calls } from "./calls.ts";
import { drawEngines } from "./draw-engines.ts";
import { drawFlight } from "./draw-flight.ts";
import { drawMenu, drawMessages } from "./draw-words.ts";
import { engines } from "./engine.ts";
import { Cabin, flight } from "./flight.ts";
import { Menus } from "./menus.ts";
import { Marks } from "./monitor.ts";
import { Held, Past } from "./plane.ts";
import { SAMPLES } from "./samples.ts";
import { tested } from "./self_test.ts";
import { SOURCES } from "./sources.ts";

/** One click of the knob, in the steps of its variable (tools/model/controls.py). */
const CLICK = 1;
/** The simulator has two variables for the master caution light that it leaves to the aircraft. */
const CAUTION = "MASTER CAUTION ACTIVE", ANSWERED = "MASTER CAUTION ACKNOWLEDGED";
/** For the single chime: our systems take it back to 0 (systems/sim/src/warnings/reads.rs). */
const CHIME = "L:DO328_NEW_CAUTION";

export function eicas(_side: number) {
  return display({
    width: 730, height: 895, rate: 12, sources: SOURCES, dimmer: "L:DO328_DIM_EICAS", samples: SAMPLES,
    power: ["ESS:A13 DISPLAY:A13", "supply"],
    start: () => ({
      told: {} as Record<string, number>,
      around: undefined as number | undefined, clock: 0, begun: false, lit: false, past: new Past(), held: new Held(), marks: new Marks(), alerts: new Alerts(),
      calls: new Calls(),
      menus: new Menus(),
      cabin: new Cabin(), knob: new Turn(CLICK), answer: new Press(), keys: [0, 1, 2, 3, 4, 5].map(() => new Press()),
    }),
    step(now, memory, seconds) {
      const { menus, held } = memory, plane = memory.past.look(now, seconds);
      memory.clock += seconds;
      if (!memory.begun && !plane.ground) menus.clear("CRZ");     // a flight that begins in the air
      if (plane.landed) menus.clear();
      if (memory.around !== undefined && now.around > memory.around && !plane.ground) menus.goAround();
      memory.around = now.around;
      memory.begun = true;

      const down = [now.key0, now.key1, now.key2, now.key3, now.key4, now.key5];
      const pressed = memory.keys.map((key, i) => key.pressed(down[i]) ? i : -1).filter(i => i >= 0);
      const turned = memory.knob.clicks(now.knob);
      // without any display controller the last choices stay: page 614
      const heard = works(now, "control", 1) || works(now, "control", 2);
      menus.refs.flapsNow = Math.round(now.flapLeft);
      menus.refs.blind = !tempered(now);
      menus.refs.sensed = [now.altitude, now.outside];
      const clicks = menus.step(heard ? pressed : [], heard ? turned : 0, now.outside, seconds);
      const answered = memory.answer.pressed(now.acknowledged);
      const { fresh, amber: waiting, window: messages, answered: message, second, apart } = plane.warned && plane.drawn
        ? memory.alerts.step(plane, answered, clicks, seconds, now.uninhibited > 0.5)
        : { fresh: false, amber: false, window: CROSSED, answered: undefined, second: packed([]), apart: false };
      const { window, caution } = tested(messages, [now.test1, now.test2]), amber = waiting || caution;

      const send: Orders[number][] = [];
      if (fresh) send.push([ANSWERED, "bool", 0], [CHIME, "number", 1]);
      if (fresh || amber !== memory.lit) send.push([CAUTION, "bool", amber ? 1 : 0]);
      memory.lit = amber;
      const call = memory.calls.step(plane, message);
      if (call) send.push([CALL, "number", call]);
      const told = [...menus.refs.told(), ["L:DO328_FWC_APART", Number(apart)] as [string, number],
        ...second.map((value, i): [string, number] => [`L:DO328_FWC2_${i + 1}`, value])];
      for (const [name, value] of told) {
        if (memory.told[name] !== value) send.push([name, "number", value]);
        memory.told[name] = value;
      }

      const { rating, target, flapsUp } = menus.refs, takeoff = rating === "T/O" && plane.low;
      return {
        send, window, rating, drawn: plane.drawn, menu: menus.look(now.outside),
        engines: engines(plane, held, memory.marks, seconds, memory.clock, target),
        flight: flight(plane, memory.cabin.step(plane, seconds), takeoff, flapsUp,
          memory.marks.lit("trim", plane.trimDiffers, seconds)),
      };
    },
    draw(pen, { drawn, engines, rating, window, flight, menu }) {
      if (!drawn) {
        crossed(pen, 0, 0, 730, 895);
        return;
      }
      drawEngines(pen, engines, rating);
      drawMessages(pen, window);
      drawFlight(pen, flight);
      drawMenu(pen, menu);
    },
  });
}
