/** The navigation formats as plain values: arc, compass rose and north-up plan. AOM volume 2, PDF pages 555 to 574. */
import type { Colour } from "../kit/colours.ts";
import { turned } from "../kit/health.ts";
import { stateOf } from "../kit/traffic.ts";
import { between, circle, clamp, heading } from "../kit/numbers.ts";
import type { Bearing, Nav } from "../pfd/panel.ts";
import type { Choices, Format } from "./choices.ts";
import { type Guide, guide, type Pointer, pointer } from "./guide.ts";
import { ARC } from "./layout.ts";
import { map, type MapPicture, profile, type ProfilePicture } from "./map.ts";
import { on, type Now } from "./sources.ts";

export interface Said { readonly text: string; readonly colour: Colour }
export interface NavPicture {
  readonly format: Format;
  readonly up: number | undefined;                          // the heading at the top, none when it failed
  readonly heading: Said;
  readonly shared: string;                                  // both sides use one heading reference
  readonly screens: string;                                 // or one symbol generator
  readonly selected: Said;
  readonly bug: { readonly angle: number; readonly off: -1 | 0 | 1 } | undefined;
  readonly drift: number | undefined;                       // where the track is, from the heading
  readonly flight: string;
  readonly source: Said;
  readonly preview: string;
  readonly course: { readonly label: string; readonly value: Said };
  readonly aside: string;                                   // distance from the leg
  readonly held: boolean;                                   // the distance is that of a held DME
  readonly goal: readonly [distance: Said, ident: Said, label: string, time: Said];
  readonly wind: { readonly angle: number; readonly text: string } | undefined;
  readonly traffic: Said | undefined;
  readonly radar: readonly Said[];
  readonly air: readonly (readonly [label: string, value: Said])[];
  readonly map: MapPicture;
  readonly profile: ProfilePicture | undefined;
  readonly rose: RosePicture | undefined;
  readonly note: string;
}
export interface RosePicture {
  readonly colour: Colour;
  readonly course: { readonly angle: number; readonly lateral: number; readonly to: -1 | 0 | 1 } | undefined;
  readonly pointers: readonly (Pointer | undefined)[];      // with bearings from the heading
  readonly slope: number | undefined;
}
/** What this pilot has chosen on the guidance and display panel. */
export interface Panel {
  readonly nav: Nav;
  readonly preview: Nav | undefined;
  readonly same: boolean;                                   // both pilots look at the same source
  readonly bearings: readonly [Bearing, Bearing];
}

const gone = (text: string): Said => ({ text, colour: "amber" });

/** The radar is not simulated. Standby is shown as the aircraft shows it, and any other mode as a radar that does not
 * answer: amber, PDF pages 563 and 564. On the ground the photos show the forced standby in cyan. */
export function radar(now: Now, chosen: Choices): Said[] {
  if (!chosen.radar) return [];
  const { mode, tilt } = chosen, said: Said[] = [];
  said.push(mode === "STBY" ? { text: on(now.ground) ? "FSTBY" : "STBY", colour: "cyan" }
    : gone(mode === "TEST" ? "FAIL" : mode));
  const arrow = tilt > 0 ? "\u2191" : tilt < 0 ? "\u2193" : "";
  said.push({ text: `T ${Math.abs(tilt).toFixed(1)}${arrow}`, colour: "cyan" });
  if (!chosen.fixed) said.push({ text: `G ${chosen.gain}%`, colour: "cyan" });
  const more = [chosen.target ? "TGT" : "", chosen.sector ? "SECT" : "", !chosen.react ? "" : "RCT"].filter(Boolean);
  if (mode !== "STBY" && more.length) said.push({ text: more.slice(0, 2).join(" "), colour: "cyan" });
  return said;
}

/** Below an hour minutes alone, from then on 1+16. */
export const lasting = (minutes: number): string => minutes < 60 ? String(minutes)
  : `${Math.floor(minutes / 60)}+${String(minutes % 60).padStart(2, "0")}`;

function rose(now: Now, panel: Panel, { fms, ok, course, lateral, to, slope }: Guide): RosePicture {
  const failed = on(now.failHeading), from = (angle: number) => between(now.heading, angle);
  return {
    colour: fms ? "magenta" : "green", slope,
    // a radio's course stays when the signal is lost, only its bar goes
    course: failed || fms && !ok ? undefined : { angle: from(course), lateral: ok ? lateral : NaN, to },
    pointers: panel.bearings.map((source, i) => {
      const found = pointer(now, source, i ? 2 : 1);
      return found && { word: found.word,
        bearing: failed || found.bearing === undefined ? undefined : from(found.bearing) };
    }),
  };
}

export function navigation(now: Now, chosen: Choices, panel: Panel, lit: boolean, airless = false): NavPicture {
  const { format } = chosen, plan = format === "plan", failed = on(now.failHeading);
  const exceed = chosen.menu === "MAIN 2/2" && chosen.exceed;
  const guided = guide(now, panel.nav), colour: Colour = guided.fms ? "magenta" : "green";
  const said = (text: string | undefined, dashes: string): Said => text === undefined ? gone(dashes) : { text, colour };
  const turn = between(now.heading, now.selHeading), edge = format === "arc" && Math.abs(turn) > ARC.open;
  const { distance, minutes } = guided;
  const course = failed || guided.fms && !guided.ok ? undefined : heading(guided.course);
  // the simulator counts to the right of the leg as positive, estimate
  const aside = guided.fms && guided.ok ? now.wpCross : 0, common = (name: string, knob: number) =>
    knob === 1 || plan ? "" : name + (knob || 1);
  const aired = (value: number): Said => airless ? gone("---") : { text: String(Math.round(value)), colour: "white" };
  return {
    format, up: failed ? undefined : circle(now.heading),
    heading: failed ? gone("---") : { text: heading(now.heading), colour: "white" },
    shared: common("HDG", turned(now, "sourceAtt")), screens: common("SG", turned(now, "sourceSg")),
    selected: failed ? gone("---") : { text: heading(now.selHeading), colour: "cyan" },
    bug: failed || plan ? undefined
      : { angle: edge ? Math.sign(turn) * ARC.open : turn, off: !edge ? 0 : turn < 0 ? -1 : 1 },
    drift: failed || plan || now.groundSpeed < 30 ? undefined : between(now.heading, now.track),
    flight: (now.flight || now.tail).toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 8),
    source: { text: guided.word, colour: guided.fms && !guided.ok ? "red" : panel.same ? "amber" : colour },
    preview: panel.preview ? guide(now, panel.preview).word : "",
    course: { label: guided.fms ? "DTK" : "CRS", value: said(course, "---") },
    aside: Math.abs(aside) >= 0.05 ? `${Math.min(99.9, Math.abs(aside)).toFixed(1)}${aside > 0 ? "R" : "L"}` : "",
    held: guided.held,
    goal: [said(distance === undefined ? undefined : `${distance.toFixed(distance < 1000 ? 1 : 0)}NM`, "---.-NM"),
      said(guided.ident, ""), guided.fms ? "ETE" : "TTG",
      said(minutes === undefined ? undefined : lasting(minutes), "---")],
    wind: failed || now.wind < 3 || on(now.ground) ? undefined
      : { angle: circle(now.windFrom + 180 - (plan ? 0 : now.trueHeading)), text: String(Math.round(now.wind)) },
    traffic: chosen.tcas && format === "arc" && stateOf(now.trafficState).text ? stateOf(now.trafficState) : undefined,
    radar: radar(now, chosen),
    air: [["SAT", aired(now.outside)], ["TAS", aired(clamp(now.tas, 0, 999))],
      ["GS", { text: String(Math.round(clamp(now.groundSpeed, 0, 999))), colour: "magenta" }]],
    map: map(now, chosen, lit),
    profile: format === "rose" || exceed ? undefined : profile(now, chosen),
    rose: format === "rose" ? rose(now, panel, guided) : undefined,
    note: exceed && !chosen.recorder.last ? "NO EXCEEDANCE\nRECORDED" : "",
  };
}
