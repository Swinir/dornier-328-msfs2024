/** The compass under the ball: AOM volume 2, PDF pages 523 to 527. Angles are degrees to the right of the nose. */
import type { Colour } from "../kit/colours.ts";
import { between, blink, circle, heading } from "../kit/numbers.ts";
import { Setting } from "./flash.ts";
import type { Bearing, Panel } from "./panel.ts";
import { type Guide, guide, radio } from "./radio.ts";
import type { Now } from "./sources.ts";

/** How far the scale reaches to each side: 260 degrees in all, or the arc's, which is estimated from the figure. */
const ROSE = 130, ARC = 62;
const NAMES: Readonly<Record<number, string>> = { 0: "N", 90: "E", 180: "S", 270: "W" };

export class Compass {
  private readonly setting = new Setting();
  private clock = 0;

  update(now: Now, seconds: number, panel: Panel, side: number, sources: { heading: string; screens: string }) {
    this.clock += seconds;
    const nose = circle(now.heading), fail = now.failHeading > 0.5, reach = panel.arc ? ARC : ROSE;
    const angle = (direction: number) => between(nose, direction);
    const main = guide(now, panel.nav), preview = panel.preview ? radio(now, side === 2 ? 2 : 1) : undefined;
    const bug = this.setting.read(panel.own ? now.selHeading : now.crossHeading, now.ground > 0.5, panel.heard);
    // without a display controller no course is known, but the flight management has its own
    const lost = fail || !main.ok && main.fms || !main.fms && !panel.heard;
    const turning = preview !== undefined && panel.sinceCourse < 15;         // the preview's course for 15 seconds
    // amber when both pilots look at the same source, or when the other pilot's is shown
    const colour: Colour = panel.same || main.nav === 3 - side ? "amber" : main.fms ? "magenta" : "green";
    const soon = main.fms && now.wpTime > 0 && now.wpTime < 60;
    return {
      fail, reach, source: sources.heading, screens: sources.screens, nose,
      labels: marksOf(nose, reach),
      bug: fail || bug === undefined ? undefined : seen(angle(bug), reach),
      bugText: fail || bug === undefined ? "---" : heading(bug),
      course: lost ? undefined : { ...pointer(main, angle, reach), colour },
      preview: fail || !preview?.ok ? undefined : pointer(preview, angle, reach),
      courseLabel: main.fms && !turning ? "DTK" : "CRS",
      courseText: lost ? "---" : heading(turning ? preview.course : main.course),
      courseColour: (lost ? "amber" : turning ? "white" : colour) as Colour,
      name: { text: main.word, colour: (main.ok ? colour : "red") as Colour },
      previewName: preview && { text: preview.word, colour: (preview.ok ? "white" : "red") as Colour },
      distance: main.distance === undefined ? "---NM" : `${main.distance.toFixed(main.distance < 99.95 ? 1 : 0)}NM`,
      distanceColour: (main.distance === undefined ? "amber" : colour) as Colour,
      held: main.held,
      ident: soon && !blink(this.clock) ? "" : main.ident.slice(0, 6),
      approach: main.fms && main.ok && now.gpsApproach > 0.5,
      track: fail || now.groundSpeed < 20 ? undefined : seen(angle(now.track), reach),
      bearings: panel.bearings.map((kind, i) => bearing(now, kind, i, fail, angle)),
    };
  }
}
export type Rose = ReturnType<Compass["update"]>;

/** An angle on the scale, or the end of the scale where an arrow shows the shorter way. */
const seen = (angle: number, reach: number) => ({ angle, off: Math.abs(angle) <= reach ? 0 : Math.sign(angle) });

/** Every 30 degrees a name: N, 3, 6, E, ... */
function marksOf(nose: number, reach: number) {
  const found: { angle: number; text: string }[] = [];
  for (let mark = 0; mark < 360; mark += 30) {
    const angle = between(nose, mark);
    if (Math.abs(angle) <= reach) found.push({ angle, text: NAMES[mark] ?? String(mark / 10) });
  }
  return found;
}

function pointer(from: Guide, angle: (direction: number) => number, reach: number) {
  return { ...seen(angle(from.course), reach), lateral: from.ok ? from.lateral : undefined, to: from.to };
}

/** A bearing pointer, whose name stays when its station is silent. A localizer has no bearing. */
function bearing(now: Now, kind: Bearing, which: number, fail: boolean, angle: (direction: number) => number) {
  if (kind === "OFF") return undefined;
  if (kind === "FMS") return { name: "FMS", angle: fail || now.wpId === "" ? undefined : angle(now.wpBearing) };
  if (kind === "ADF") {
    const unit = which === 1 && now.adfTwo > 0.5 ? 2 : 1;
    const ok = now[`adfSignal${unit}`] > 0 && !(now.failAdf > 0.5) && !fail;
    return { name: "ADF" + unit, angle: ok ? angle(now[`adf${unit}`]) : undefined };
  }
  const unit = which === 1 ? 2 : 1, from = radio(now, unit);
  return { name: "VOR" + unit, angle: from.ok && !from.loc && !fail ? angle(now[`radial${unit}`] + 180) : undefined };
}
