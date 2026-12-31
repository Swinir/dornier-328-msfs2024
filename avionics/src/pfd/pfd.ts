/** The primary flight display: ball, speed and altitude tapes, vertical speed and compass on one screen. After the
 * aircraft's operating manual, AOM volume 2, PDF pages 513 to 551, and photos of the lit cockpit.
 *
 * `step` puts the parts' decisions together, the draw_ files only draw them. */
import { display } from "../kit/display.ts";
import { Altitude, vertical } from "./altitude.ts";
import { Attitude, steep } from "./attitude.ts";
import { Compass } from "./compass.ts";
import { deviations } from "./deviation.ts";
import { drawAltitude, drawVertical } from "./draw_altitude.ts";
import { drawBall } from "./draw_ball.ts";
import { drawCompass } from "./draw_compass.ts";
import { drawSpeed } from "./draw_speed.ts";
import { drawAround, drawDeviations, drawModes } from "./draw_words.ts";
import { Guidance } from "./modes.ts";
import { Panel } from "./panel.ts";
import { guide, radio } from "./radio.ts";
import { SAMPLES } from "./samples.ts";
import { SelfTest } from "./self_test.ts";
import { sources } from "./sources.ts";
import { Speed } from "./speed.ts";

/** Which of two units a source knob gives this side: 0 is unit 1, 2 is unit 2, between them each side has its own. */
export const unit = (knob: number, side: number): 1 | 2 => knob < 0.5 ? 1 : knob > 1.5 ? 2 : side === 2 ? 2 : 1;
/** The name of a source is shown when both pilots have the same one, PDF page 520. */
const named = (name: string, knob: number): string => knob < 0.5 ? name + 1 : knob > 1.5 ? name + 2 : "";

export function pfd(side: number) {
  return display({
    width: 730, height: 895, rate: 20, sources: sources(side), samples: SAMPLES,
    power: [side === 2 ? "BUS_2:A27 DISPLAY:A27" : "ESS:A11 DISPLAY:A11", "supply"],
    dimmer: side === 2 ? "L:DO328_DIM_EFIS2_INNER" : "L:DO328_DIM_EFIS1_INNER",
    start: () => ({
      panel: new Panel(side), guidance: new Guidance(), attitude: new Attitude(), speed: new Speed(),
      altitude: new Altitude(), compass: new Compass(), test: new SelfTest(),
    }),
    step(read, memory, seconds) {
      const { panel } = memory, test = memory.test.update(read, seconds, side), { now } = test;
      panel.update(now, seconds);
      const mode = memory.guidance.update(now, seconds), primary = guide(now, panel.nav);
      const preview = panel.preview ? radio(now, side === 2 ? 2 : 1) : undefined;
      const declutter = steep(-now.pitch, now.bank);
      const altitude = memory.altitude.update(now, seconds, panel, unit(now.adcSource, side),
        unit(now.adcSource, 3 - side), mode.slope, declutter);
      const rose = memory.compass.update(now, seconds, panel, side,
        { heading: test.screens ? "TEST" : named("HDG", now.attSource), screens: named("SG", now.sgSource) });
      const speed = memory.speed.update(now, seconds, declutter, mode.limiting);
      const ball = memory.attitude.update(now, seconds, panel, mode, primary, altitude.below);
      return {
        mode, altitude, rose, test, speed: { ...speed, trend: test.trend ?? speed.trend }, send: panel.orders(),
        ball: { ...ball, glide: ball.glide || test.glide },
        vertical: vertical(now, mode.vs && !declutter, mode.limiting),
        deviations: declutter ? undefined : deviations(primary, preview, rose.nose, rose.name.colour),
        sources: { attitude: named("ATT", now.attSource), air: named("ADC", now.adcSource) },
      };
    },
    draw(pen, shown) {
      drawBall(pen, shown.ball, shown.mode.lowBank);
      if (!shown.ball.declutter) drawModes(pen, shown.mode, shown.ball.fail);
      drawAround(pen, shown.ball, shown.mode, shown.sources, shown.test.units);
      if (shown.deviations) drawDeviations(pen, shown.deviations);
      drawSpeed(pen, shown.speed);
      drawAltitude(pen, shown.altitude, shown.test.radio);
      drawVertical(pen, shown.vertical);
      drawCompass(pen, shown.rose, shown.test.units);
    },
  });
}
