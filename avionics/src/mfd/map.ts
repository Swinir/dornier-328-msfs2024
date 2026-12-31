/** The flight plan on the map and beside it as a height profile. AOM volume 2, PDF pages 555 to 567. */
import type { Colour } from "../kit/colours.ts";
import { between, clamp } from "../kit/numbers.ts";
import type { Fix } from "../kit/route.ts";
import { type Choices, RANGES } from "./choices.ts";
import { beyond, type Chart, course, project, type Spot } from "../kit/geo.ts";
import { ARC, FOOT, LINE, PLAN, PROFILE, ROSE, WALLS } from "./layout.ts";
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
  readonly aircraft: { readonly x: number; readonly y: number; readonly turn: number };
  readonly cursor: readonly [number, number] | undefined;
  readonly cursorText: string;
  readonly labels: string;                                  // at both ends of the range ring
  readonly traffic: number;                                 // the ring of dots, 0 when not shown
  readonly level: number;                                   // where the chosen altitude is reached, 0 when not shown
}

/** Knots from which the track says which way the aircraft goes. Estimate. */
const MOVES = 40;

/** The place that the leg nearest to the aircraft leads to, for a plan that the simulator's GPS does not fly: it is
 * then on the flight bag only. Of legs that lie on each other the one along the track counts. Our own choice, no
 * source: estimate. */
function nearest(route: readonly Fix[], now: Now): number {
  const here = { lat: now.lat, lon: now.lon }, moves = now.groundSpeed > MOVES;
  let best = 1, least = Infinity;
  for (let i = 1; i < route.length; i++) {
    const leg = course(route[i - 1], route[i]), away = course(route[i - 1], here);
    const angle = (away.bearing - leg.bearing) * Math.PI / 180, along = away.distance * Math.cos(angle);
    const aside = Math.abs(away.distance * Math.sin(angle));
    let far = along < 0 ? away.distance : along > leg.distance ? course(route[i], here).distance : aside;
    // against the track: as if it were five miles farther
    if (moves && Math.abs(between(now.track - now.heading + now.trueHeading, leg.bearing)) > 90) far += 5;
    if (far < least) [best, least] = [i, far];
  }
  return best;
}

/** The legs that are still ahead: the waypoint that was left, the active one and those after it. Without a flight plan
 * the active waypoint alone. */
export function ahead(now: Now): { fixes: readonly Fix[]; active: number } {
  const { route, wpId } = now;
  let at = -1;
  // the plan's own figure and the simulator's can differ by one, so the name decides, the one nearest to the figure
  route.forEach((fix, i) => {
    if (fix.ident === wpId && (at < 0 || Math.abs(i - now.wpIndex) < Math.abs(at - now.wpIndex))) at = i;
  });
  if (at < 0 && route.length > 1) at = nearest(route, now);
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
  const spot = cursor && beyond(here, cursor.bearing - now.heading + now.trueHeading, cursor.distance);
  const level = levelOff(now) * drawn.scale;
  return {
    points, line: places, cursor: spot && project(drawn, spot), aircraft: { x, y, turn: plan ? now.trueHeading : 0 },
    cursorText: cursor ? `${Math.round((cursor.bearing % 360 + 360) % 360)}\u00b0/${cursor.distance.toFixed(1)}NM` : "",
    labels: String(arc ? range / 2 : range), level: arc && level < ARC.full ? level : 0,
    traffic: arc && chosen.tcas && range <= NEAR ? RING * drawn.scale : 0,
  };
}

/** Nautical miles until the chosen altitude at this climb or descent, 0 when that says nothing. */
export function levelOff(now: Now): number {
  const way = now.selAltitude - now.altitude, minutes = way / now.vertical;
  // below 200 feet a minute and within 100 feet the arc would only jump about: estimate
  return Math.abs(now.vertical) < 200 || Math.abs(way) < 100 || minutes < 0 || on(now.ground) ? 0
    : minutes * now.groundSpeed / 60;
}

export interface ProfilePicture {
  readonly selected: number | undefined;                    // the dashed line of the chosen altitude
  readonly point: Point & { readonly feet: string } | undefined;
  readonly climb: readonly [number, number] | undefined;    // where the flight path leaves the box
}
/** The same range as the map. Only the active waypoint's altitude is known to the simulator's variables. */
export function profile(now: Now, chosen: Choices): ProfilePicture {
  const long = WALLS[1] - PROFILE.x, scale = (FOOT - LINE) / 2 / PROFILE.reach;
  const up = (feet: number): number => PROFILE.y - clamp((feet - now.altitude) * scale, -86, 86);
  const wide = long / RANGES[chosen.range], away = Math.abs(now.selAltitude - now.altitude) <= PROFILE.reach;
  const shown = now.wpId !== "" && now.wpAltitude > 0 && now.wpDistance >= 0 && now.wpDistance * wide < long - 40
    && !on(now.failNav);
  // pixels up for one ahead
  const per = now.groundSpeed > 60 ? now.vertical / now.groundSpeed * 60 / wide * scale : 0;
  const steep = clamp(per, -5, 5), far = Math.min(long, 80 / Math.max(0.001, Math.abs(steep)));
  return {
    selected: away && now.selAltitude > 0 ? up(now.selAltitude) : undefined,
    point: shown ? { x: PROFILE.x + now.wpDistance * wide, y: up(now.wpAltitude), ident: now.wpId, colour: "magenta",
      feet: String(Math.round(now.wpAltitude)) } : undefined,
    climb: per ? [PROFILE.x + far, PROFILE.y - steep * far] : undefined,
  };
}
/** The angle from the heading to a magnetic direction. */
export const turned = (now: Now, direction: number): number => between(now.heading, direction);
