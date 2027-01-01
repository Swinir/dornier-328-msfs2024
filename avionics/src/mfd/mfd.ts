/** The multifunction display: a map and the pages of the systems, chosen with the keys under the glass. */
import { crossed } from "../kit/cross.ts";
import { display, Press } from "../kit/display.ts";
import { blink } from "../kit/numbers.ts";
import { type Bearing, Source } from "../pfd/panel.ts";
import type { Page } from "../kit/pages.ts";
import type { Format } from "./choices.ts";
import { Controls } from "./controls.ts";
import { drawMenu } from "./draw_menu.ts";
import { drawNavigation } from "./draw_nav.ts";
import { navigation, type Panel } from "./nav.ts";
import { flat, paint } from "./parts.ts";
import { picture, Teller } from "./radar.ts";
import { SAMPLES } from "./samples.ts";
import { sensed } from "./sensed.ts";
import { type Now, on, sources } from "./sources.ts";
import { system } from "./systems.ts";
import { exceedance } from "./exceed.ts";
import { second } from "./second.ts";
import { lines, News } from "./sys_maint.ts";
import { tested } from "./self_test.ts";

const BEARINGS: readonly Bearing[] = ["VOR", "ADF", "FMS", "OFF"];

/** The keys of the guidance and display panel that count for this screen too, read as the primary display reads them:
 * see pfd/panel.ts. */
class Chosen {
  private readonly side: number;
  private readonly right = new Source(2);
  private readonly keys = [new Press(), new Press()] as const;
  private readonly bearings: [Bearing, Bearing] = ["VOR", "VOR"];

  constructor(side: number) {
    this.side = side;
  }

  update(now: Now): Panel {
    this.right.update(now.vlKey, now.fmsKey, now.takeover === 2);
    [now.bearing1, now.bearing2].forEach((key, i) => {
      if (this.keys[i].pressed(key)) this.bearings[i] = BEARINGS[(BEARINGS.indexOf(this.bearings[i]) + 1) % 4];
    });
    const left = on(now.gps) ? "FMS" : 1, right = this.right.nav, mine = this.side === 2;
    const preview = mine ? this.right.preview ? 2 : undefined
      : left === "FMS" && on(now.has1) && on(now.loc1) ? 1 : undefined;
    return { nav: mine ? right : left, preview, same: left === right, bearings: this.bearings };
  }
}

const FORMATS: readonly string[] = ["arc", "rose", "plan"] satisfies Format[];
/** The keys and menus. They open with a system page or a navigation format, for pictures and tests. */
function opened(side: number, first?: Page | Format): Controls {
  if (!first || !FORMATS.includes(first)) return new Controls(side, first as Page | undefined);
  const controls = new Controls(side);
  controls.chosen.format = first as Format;
  return controls;
}

/** In the cockpit the screen starts with the map: `first` is for pictures and tests. */
export function mfd(side: number, first?: Page | Format) {
  return display({
    width: 730, height: 895, rate: 12, sources: sources(side), samples: SAMPLES,
    power: [side === 2 ? "BUS_2:A28 DISPLAY:A28" : "ESS:A12 DISPLAY:A12", "supply"],
    dimmer: side === 2 ? "L:DO328_DIM_EFIS2" : "L:DO328_DIM_EFIS1",
    // the knobs of the reversionary controller: quick reference handbook, PDF pages 253 and 254
    stands: { variable: "L:DO328_SOURCE_MFD" + side,
      places: side === 2 ? { 0: ["eicas", 1], 2: ["pfd", 2] } : { 0: ["pfd", 1], 2: ["eicas", 1] } },
    start: () => ({ controls: opened(side, first), panel: new Chosen(side), clock: 0, news: new News(),
      teller: new Teller(side) }),
    step(read: Now, memory, seconds) {
      const { now, drawn, airless, cold, systems } = sensed(read, side);
      const { controls, panel } = memory, { chosen } = controls;
      memory.clock = (memory.clock + seconds) % 3600;
      const send = controls.update(now, seconds), chosenThere = panel.update(now), menu = controls.picture(now);
      const parts = system(now, chosen), told = memory.news.step(lines(now, chosen), chosen.page === "SYS MAINT");
      if (told !== undefined) send.push(["L:DO328_SYSTEM_MAINT", "number", told]);
      send.push(...memory.teller.orders(chosen).map(one => [...one] as [string, string, number]));
      chosen.recorder.step(now, seconds);
      const { recorder: { last } } = chosen, main = chosen.menu === "MAIN 2/2" && !parts;
      const over = main && chosen.second ? second(now) : main && chosen.exceed && last && exceedance(last);
      return { send, menu, drawn, under: parts || !drawn ? undefined : picture(now, chosen).under, parts: parts && flat(parts), empty: !systems, over: over ? flat(over) : undefined,
        nav: parts ? undefined
          : navigation(tested(now, chosen), chosen, chosenThere, blink(memory.clock), airless || cold) };
    },
    draw(pen, { menu, drawn, parts, empty, nav, over }) {
      if (!drawn) {
        crossed(pen, 0, 0, 730, 895);
        return;
      }
      // without the data acquisition units the pages of the systems have nothing to say: the cross is an estimate
      if (parts && empty) crossed(pen, 20, 20, 690, 740, "amber");
      else if (parts) paint(pen, parts);
      else if (nav) drawNavigation(pen, nav);
      if (over) paint(pen, over);
      drawMenu(pen, menu);
    },
  });
}
