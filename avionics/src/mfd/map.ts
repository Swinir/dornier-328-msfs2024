/** The flight plan on the map and beside it as a height profile. AOM volume 2, PDF pages 555 to 567. */
import type { Colour } from "../kit/colours.ts";
import { between, clamp } from "../kit/numbers.ts";
import { racetrack } from "../kit/holds.ts";
import { type Fix, type Limit, nearest } from "../kit/route.ts";
import { type Choices, RANGES } from "./choices.ts";
import { beyond, type Chart, course, project, type Spot } from "../kit/geo.ts";
import { ARC, FOOT, LINE, PLAN, PROFILE, ROSE, WALLS } from "./layout.ts";
import { type Other, others } from "./others.ts";
import { on, type Now } from "./sources.ts";

/** PDF page 490. */
const MOST = 16;
/** Seconds before the active waypoint in which its name flashes, PDF page 560. */
const SOON = 60;
/** The traffic ring, in nautical miles, and the widest range that shows traffic. PDF page 883. */
const RING = 2, NEAR = 25;

export interface Point { readonly x: number; readonly y: number; readonly ident: string; readonly colour: Colour }
export interface MapPicture {
  readonly points: readonly Point[];
  readonly line: readonly (readonly [number, number])[];
  readonly gaps: readonly number[];                         // the points to which no line leads: the plan is open there
  readonly ends: readonly { readonly x: number; readonly y: number; readonly name: string }[];
  readonly holds: readonly (readonly (readonly [number, number])[])[];
  readonly aircraft: { readonly x: number; readonly y: number; readonly turn: number };
  readonly cursor: readonly [number, number] | undefined;
  readonly cursorText: string;
  readonly labels: string;                                  // at both ends of the range ring
  readonly traffic: number;                                 // the ring of dots, 0 when not shown
  readonly others: readonly Other[];
  readonly level: number;                                   // where the chosen altitude is reached, 0 when not shown
}

/** Knots from which the track says which way the aircraft goes. Estimate. */
const MOVES = 40;

/** The legs that are still ahead: the waypoint that was left, the active one and those after it. Without a flight plan
 * the active waypoint alone. */
export function ahead(now: Now): { fixes: readonly Fix[]; active: number } {
  const { route, wpId } = now;
  let at = -1;
  // the plan's own figure and the simulator's can differ by one, so the name decides, the one nearest to the figure
  route.forEach((fix, i) => {
    if (fix.ident === wpId && (at < 0 || Math.abs(i - now.wpIndex) < Math.abs(at - now.wpIndex))) at = i;
  });
  const track = now.groundSpeed > MOVES ? now.track - now.heading + now.trueHeading : undefined;
  if (at < 0 && route.length > 1) at = nearest(route, now, track).index;
  if (at < 0) {
    const known = wpId !== "" && (now.wpLat !== 0 || now.wpLon !== 0);
    return { fixes: known ? [{ ident: wpId, lat: now.wpLat, lon: now.wpLon }] : [], active: 0 };
  }
  const first = Math.max(0, at - 1);
  return { fixes: route.slice(first, first + MOST), active: at - first };
}

export function chart(now: Now, chosen: Choices, middle: Spot): Chart {
  const range = RANGES[chosen.range];
  if (chosen.format === "plan") return { middle, x: PLAN.x, y: PLAN.y, up: 0, scale: PLAN.radius / range };
  const { x, y, radius } = chosen.format === "rose" ? ROSE : { ...ARC, radius: ARC.full };
  return { middle, x, y, up: now.trueHeading, scale: radius / range };
}

/** The manual shows the plan on the arc and on the north-up plan. On the compass rose it is our own wish (issue #93):
 * the legs and their names alone, the card's edge being the range. */
export function map(now: Now, chosen: Choices, lit: boolean): MapPicture {
  const here = { lat: now.lat, lon: now.lon }, plan = chosen.format === "plan", range = RANGES[chosen.range];
  const arc = chosen.format === "arc";
  const { fixes, active } = on(now.failHeading) || on(now.failNav) ? { fixes: [], active: 0 } : ahead(now);
  const scrolled = fixes[clamp(active + chosen.scroll, 0, Math.max(0, fixes.length - 1))];
  const drawn = chart(now, chosen, plan && scrolled ? scrolled : here), places = fixes.map(fix => project(drawn, fix));
  const [x, y] = project(drawn, here), soon = now.wpTime < SOON && now.groundSpeed > 30;
  const points = chosen.idents ? fixes.map((fix, i): Point => ({
    x: places[i][0], y: places[i][1], colour: i === active ? "magenta" : "white",
    ident: i === active && soon && !lit ? "" : fix.ident,
  })) : [];
  const cursor = chosen.format === "rose" ? undefined : chosen.cursor;
  if (cursor?.to !== undefined && scrolled) {
    const { bearing, distance } = course(here, scrolled);
    Object.assign(cursor, { bearing: bearing - now.trueHeading + now.heading, distance });
  }
  const spot = cursor && spotOf(now, cursor);
  const level = levelOff(now) * drawn.scale;
  const traffic = arc && chosen.tcas && range <= NEAR;
  return {
    points, line: places, gaps: fixes.map((fix, i) => fix.gap ? i : 0).filter(Boolean),
    ends: ([["TOC", now.toc], ["TOD", now.tod]] as const).map(([name, far]) => ({ name, at: onWay(now, fixes, active,
      far) })).filter(one => one.at).map(({ name, at }) => { const [x, y] = project(drawn, at!); return { x, y, name }; }),
    holds: fixes.filter(fix => fix.hold).map(fix =>
      racetrack(fix, fix.hold!, fix.feet || now.altitude).map(spot => project(drawn, spot))),
    cursor: spot && project(drawn, spot), aircraft: { x, y, turn: plan ? now.trueHeading : 0 },
    cursorText: cursor ? `${Math.round((cursor.bearing % 360 + 360) % 360)}\u00b0/${cursor.distance.toFixed(1)}NM` : "",
    labels: String(arc ? range / 2 : range), level: arc && level < ARC.full ? level : 0,
    traffic: traffic ? RING * drawn.scale : 0, others: traffic && !on(now.failHeading) ? others(now, drawn) : [],
  };
}

/** The place so many miles ahead on the legs; none for 0 and behind the last place on the map. */
export function onWay({ wpDistance }: Now, fixes: readonly Fix[], active: number, far: number): Spot | undefined {
  let left = far - wpDistance;
  for (let i = Math.max(1, active); far > 0 && i < fixes.length; i++) {
    const back = course(fixes[i], fixes[i - 1]);
    if (i > active) left -= back.distance;
    if (left <= 0) return beyond(fixes[i], back.bearing, -left);
  }
  return undefined;
}

/** Where the cursor stands. Its bearing is a magnetic one from the aircraft. */
export const spotOf = (now: Now, { bearing, distance }: { bearing: number; distance: number }): Spot =>
  beyond(now, bearing - now.heading + now.trueHeading, distance);

/** Nautical miles until the chosen altitude at this climb or descent, 0 when that says nothing. */
export function levelOff(now: Now): number {
  const way = now.selAltitude - now.altitude, minutes = way / now.vertical;
  // below 200 feet a minute and within 100 feet the arc would only jump about: estimate
  return Math.abs(now.vertical) < 200 || Math.abs(way) < 100 || minutes < 0 || on(now.ground) ? 0
    : minutes * now.groundSpeed / 60;
}

export interface ProfilePicture {
  readonly selected: number | undefined;                    // the dashed line of the chosen altitude
  readonly points: readonly (Point & { readonly feet: string; readonly limit: Limit })[];
  readonly climb: readonly [number, number] | undefined;    // where the flight path leaves the box
}
/** PDF page 558: no more points than these. */
const STEPS = 5;

/** The places ahead that have a height, with the miles to them along the plan. */
function heights(now: Now): (Fix & { readonly far: number })[] {
  const { fixes, active } = ahead(now), found: (Fix & { far: number })[] = [];
  let far = now.wpDistance;
  if (on(now.failNav) || now.wpId === "" || far < 0) return [];
  for (let i = active; i < fixes.length && found.length < STEPS; i++) {
    const fix = fixes[i], feet = i === active ? fix.feet || now.wpAltitude : fix.feet;
    if (i > active && fix.gap) break;
    if (i > active) far += course(fixes[i - 1], fix).distance;
    if (feet && feet > 0) found.push({ ...fix, feet, far });
  }
  return found;
}

/** The same range as the map. */
export function profile(now: Now, chosen: Choices): ProfilePicture {
  const long = WALLS[1] - PROFILE.x, scale = (FOOT - LINE) / 2 / PROFILE.reach;
  const up = (feet: number): number => PROFILE.y - clamp((feet - now.altitude) * scale, -86, 86);
  const wide = long / RANGES[chosen.range], away = Math.abs(now.selAltitude - now.altitude) <= PROFILE.reach;
  // pixels up for one ahead
  const per = now.groundSpeed > 60 ? now.vertical / now.groundSpeed * 60 / wide * scale : 0;
  const steep = clamp(per, -5, 5), far = Math.min(long, 80 / Math.max(0.001, Math.abs(steep)));
  return {
    selected: away && now.selAltitude > 0 ? up(now.selAltitude) : undefined,
    points: heights(now).filter(({ far }) => far * wide < long - 40).map(({ ident, feet = 0, far, limit = "at" }) => ({
      x: PROFILE.x + far * wide, y: up(feet), ident, limit, feet: feet < 18000 ? String(Math.round(feet))
        : `FL${Math.round(feet / 100)}`, colour: ident === now.wpId ? "magenta" as const : "white" as const })),
    climb: per ? [PROFILE.x + far, PROFILE.y - steep * far] : undefined,
  };
}
/** The angle from the heading to a magnetic direction. */
export const turned = (now: Now, direction: number): number => between(now.heading, direction);
