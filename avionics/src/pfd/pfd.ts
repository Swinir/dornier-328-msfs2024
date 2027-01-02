/** The primary flight display: ball, speed and altitude tapes, vertical speed and compass on one screen. After the
 * aircraft's operating manual, AOM volume 2, PDF pages 513 to 551, and photos of the lit cockpit.
 *
 * `step` puts the parts' decisions together, the draw_ files only draw them. */
import { display } from "../kit/display.ts";
import { crossed } from "../kit/cross.ts";
import { turned } from "../kit/health.ts";
import { Altitude, vertical } from "./altitude.ts";
import { Attitude, steep } from "./attitude.ts";
import { Compass } from "./compass.ts";
import { deviations } from "./deviation.ts";
import { drawAltitude, drawVertical } from "./draw_altitude.ts";
import { drawBall } from "./draw_ball.ts";
import { drawCompass } from "./draw_compass.ts";
import { drawSpeed } from "./draw_speed.ts";
import { drawApart, drawAround, drawDeviations, drawModes } from "./draw_words.ts";
import { Guidance } from "./modes.ts";
import { Panel } from "./panel.ts";
import { Weather } from "./radar.ts";
import { guide, radio } from "./radio.ts";
import { SAMPLES } from "./samples.ts";
import { SelfTest } from "./self_test.ts";
import { Comparison, sensed, shown as seen } from "./sensed.ts";
import { sources } from "./sources.ts";
import { pulled, Speed } from "./speed.ts";
import { Vnav } from "./vnav.ts";

/** The name of a source is shown when both pilots have the same one, PDF page 520. */
const named = (name: string, knob: number): string => knob === 1 ? "" : name + (knob || 1);

export function pfd(side: number) {
  return display({
    width: 730, height: 895, rate: 20, sources: sources(side), samples: SAMPLES,
    power: [side === 2 ? "BUS_2:A27 DISPLAY:A27" : "ESS:A11 DISPLAY:A11", "supply"],
    dimmer: side === 2 ? "L:DO328_DIM_EFIS2_INNER" : "L:DO328_DIM_EFIS1_INNER",
    start: () => ({
      panel: new Panel(side), guidance: new Guidance(), attitude: new Attitude(), speed: new Speed(),
      altitude: new Altitude(), compass: new Compass(), radar: new Weather(), test: new SelfTest(), comparison: new Comparison(),
      vnav: new Vnav(),
    }),
    step(read, memory, seconds) {
      const { panel } = memory, units = sensed(read, side), other = sensed(read, 3 - side);
      const test = memory.test.update(units.now, seconds, side), { now } = test;
      const [air, attitude, screens] = (["sourceAdc", "sourceAtt", "sourceSg"] as const)
        .map(knob => turned(read, knob));
      panel.update(now, seconds);
      const mode = memory.guidance.update(now, seconds), primary = guide(now, panel.nav);
      const preview = panel.preview ? radio(now, side === 2 ? 2 : 1) : undefined;
      const declutter = steep(-now.pitch, now.bank);
      const altitude = memory.altitude.update(now, seconds, panel, units.air, units.fed, mode.slope,
        declutter);
      const rose = memory.compass.update(now, seconds, panel, side,
        { heading: test.screens ? "TEST" : named("HDG", attitude), screens: named("SG", screens) });
      const radar = memory.radar.update(now, seconds, panel.arc);
      const speed = memory.speed.update(now, seconds, declutter, mode.limiting, panel.heard);
      const vnav = memory.vnav.update(now, seconds, units.air, primary.fms, declutter);
      const ball = memory.attitude.update(now, seconds, panel, mode, altitude.below, units.fed);
      const apart = memory.comparison.update(read, seen({ ...units, now }, primary),
        seen(other, guide(other.now, panel.cross)), declutter, seconds);
      return {
        drawn: units.drawn, apart, mode, altitude, rose, test, speed: { ...speed, trend: test.trend ?? speed.trend },
        send: [...panel.orders(), ...pulled(units.now)], radar, under: units.drawn ? radar.under : undefined,
        ball, vnav,
        vertical: vertical(now, mode.vs && !declutter, mode.limiting),
        deviations: declutter ? undefined : deviations(primary, preview, rose.nose, rose.name.colour, vnav),
        sources: { attitude: named("ATT", attitude), air: named("ADC", air) },
      };
    },
    draw(pen, shown) {
      if (!shown.drawn) {
        crossed(pen, 0, 0, 730, 895);
        return;
      }
      drawBall(pen, shown.ball, shown.mode.lowBank);
      if (!shown.ball.declutter) drawModes(pen, shown.mode, shown.ball.fail);
      drawAround(pen, shown.ball, shown.mode, shown.sources, shown.test.units);
      if (shown.deviations) drawDeviations(pen, shown.deviations);
      drawSpeed(pen, shown.speed, shown.vnav.speed);
      drawAltitude(pen, shown.altitude, shown.vnav.altitude);
      drawVertical(pen, shown.vertical);
      drawCompass(pen, shown.rose, shown.test.units, shown.radar);
      drawApart(pen, shown.test.radio ? [...shown.apart, "RA"] : shown.apart);
    },
  });
}
