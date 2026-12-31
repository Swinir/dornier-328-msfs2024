/** The navigation page of a radio management unit: a part of the compass with the course and the bearings, for when the
 * big screens are dark (AOM volume 2, PDF pages 614 to 617). Both units show the first radios and the first heading. */
import type { Colour } from "../kit/colours.ts";
import { WRONG } from "../kit/apart.ts";
import { held, measured } from "../kit/dme.ts";
import { attitude, works } from "../kit/health.ts";
import { between, circle, clamp, heading, marks } from "../kit/numbers.ts";
import { type Pen, polar } from "../kit/pen.ts";
import type { Memory } from "./rmu_memory.ts";
import { type Now, of, there as answers } from "./rmu_sources.ts";

/** Marker lights: the colours of the page's text, the blue one lighter to be readable. */
const MARKERS: readonly { words: string; colour: Colour }[] = [
  { words: "OM", colour: "cyan" }, { words: "MM", colour: "yellow" }, { words: "IM", colour: "white" },
];

export function navigationOf(now: Now, memory: Memory) {
  const n = 1, lost = now.failHeading > 0.5 || !attitude(now, n), { nav, adf } = memory.tuning;
  const there = answers(now, "nav", n), heard = there && of(now, "hasNav", n) > 0.5;
  const adfThere = answers(now, "adf", n), localizer = heard && of(now, "localizer", n) > 0.5;
  const miles = measured(now, n, there), to = of(now, "toFrom", n), khz = of(now, "adf", n), mhz = of(now, "nav", n);
  return {
    page: "navigation" as const, cursor: memory.cursor, lost,
    heading: circle(now.heading + (works(now, "ahrsWrong", n) ? 0 : WRONG.heading)),
    foreign: { nav: nav.foreign, adf: adf.foreign },
    nav: there && mhz > 0 && mhz < 1000 ? mhz.toFixed(2) : "---.--",
    adf: adfThere && khz >= 0 && khz < 1e4 ? khz.toFixed(1) : "---.-",
    course: circle(of(now, "course", n)), localizer,
    /** The way to each station. A localizer gives none. */
    vor: heard && !localizer && !lost ? circle(of(now, "radial", n) + 180) : undefined,
    beacon: !lost && adfThere && of(now, "adfSignal", n) > 0
      ? circle(of(now, "beacon", n)) : undefined,
    aside: heard ? clamp(of(now, "cdi", n) / 127, -1, 1) : undefined,
    slope: localizer && of(now, "slope", n) > 0.5 ? clamp(of(now, "gsi", n) / 119, -1, 1) : undefined,
    way: !heard || localizer ? "" : to > 0.5 && to < 1.5 ? "TO" : to > 1.5 && to < 2.5 ? "FR" : "",
    dme: miles === undefined ? "---.-" : clamp(miles, 0, 999.9).toFixed(1), held: held(now, n),
    marker: MARKERS[Math.round(now.marker) - 1],
  };
}
type Picture = ReturnType<typeof navigationOf>;

const X = 252, Y = 492, FAR = 300, HALF = 45;
const missed = (value: number | undefined, colour: Colour): Colour => value === undefined ? "amber" : colour;
const bearing = (value: number | undefined) => value === undefined ? "---" : heading(value);

export function drawNavigation(pen: Pen, picture: Picture): void {
  compass(pen, picture.heading, picture.lost);
  pointer(pen, picture, picture.vor, "cyan", 0);
  pointer(pen, picture, picture.beacon, "white", 1);
  course(pen, picture);
  if (picture.localizer) slope(pen, picture.slope);
  const label = { size: 20, narrow: 0.9 }, value = { size: 24, narrow: 0.85 };
  const missing = (words: string, colour: Colour = "white"): Colour => words.includes("-") ? "amber" : colour;
  const tuned = (words: string, foreign: boolean) => foreign ? "amber" : missing(words);
  const { nav, adf, foreign, cursor } = picture, toward = picture.lost ? "---" : heading(picture.course) + "°";
  corner(pen, 8, 14, "NAV", nav, tuned(nav, foreign.nav), cursor === "nav");
  corner(pen, 370, 14, "ADF", adf, tuned(adf, foreign.adf), cursor === "adf");
  corner(pen, 8, 596, "CRS", toward, missing(toward, "green"), cursor === "course");
  corner(pen, 370, 596, "DME", picture.dme, missing(picture.dme, "white"), false);
  if (picture.held) pen.text("H", 480, 614, { size: 20, narrow: 0.9, colour: "amber" });      // as on the big screens
  if (!picture.localizer) {
    pen.text(bearing(picture.vor) + "°", 20, 394, { ...value, align: "left", colour: missed(picture.vor, "cyan") });
    pen.arc(27, 426, 7, 0, 360, { colour: "cyan" });
    pen.text("VOR", 46, 426, { ...label, align: "left", colour: "cyan" });
  }
  pen.text(bearing(picture.beacon) + "°", 20, 476, { ...value, align: "left", colour: missed(picture.beacon, "white") });
  pen.shape([[27, 498], [36, 508], [27, 518], [18, 508]]);
  pen.text("ADF", 46, 508, { ...label, align: "left" });
  if (picture.way) pen.text(picture.way, 172, 646, { size: 24, colour: "green" });
  if (picture.marker) pen.text(picture.marker.words, 332, 646, { size: 24, colour: picture.marker.colour });
}

/** A name with its value under it in a corner; the yellow box says that the knob turns it. */
function corner(pen: Pen, x: number, y: number, name: string, value: string, colour: Colour, boxed: boolean): void {
  pen.text(name, x + 63, y + 18, { size: 20, narrow: 0.9 });
  pen.text(value, x + 63, y + 54, { size: 26, narrow: 0.82, colour });
  if (boxed) pen.box(x, y + 34, 126, 40, { colour: "yellow", width: 4 });
}

function compass(pen: Pen, now: number, lost: boolean): void {
  pen.shape([[214, 20], [290, 20], [290, 62], [X, 88], [214, 62]]);
  if (lost) {
    pen.text("HDG", X, 268, { size: 28, colour: "red" });
    pen.text("FAIL", X, 306, { size: 28, colour: "red" });
  } else pen.text(heading(now), X, 43, { size: 24, narrow: 0.9 });
  pen.shape([[X, 186], [X - 9, 168], [X + 9, 168]], { fill: "white", bare: true });
  pen.arc(X, Y, FAR, -HALF, HALF);
  for (const at of marks(now - HALF, now + HALF, 5)) {
    const turn = at - now, long = at % 10 ? 9 : 17;
    pen.line([polar(X, Y, turn, FAR), polar(X, Y, turn, FAR - long)]);
    if (at % 30 || Math.abs(turn) > HALF - 3) continue;
    const words = { 0: "N", 9: "E", 18: "S", 27: "W" }[circle(at) / 10] ?? String(circle(at) / 10);
    pen.at(...polar(X, Y, turn, FAR - 36), turn, () => pen.text(words, 0, 0, { size: 22 }));
  }
}

/** A bearing: a circle or a diamond that slides outside the arc, or an arrow at the side where it lies. */
function pointer(pen: Pen, { heading: now }: Picture, at: number | undefined, colour: Colour, row: number): void {
  if (at === undefined) return;
  const turn = between(now, at);
  if (Math.abs(turn) <= HALF) {
    const [x, y] = polar(X, Y, turn, FAR + 13);
    if (row) pen.shape([[x, y - 12], [x + 10, y], [x, y + 12], [x - 10, y]], { colour, fill: "tube" });
    else pen.arc(x, y, 9, 0, 360, { colour, fill: "tube" });
    return;
  }
  const way = Math.sign(turn), x = X + way * 224, y = 168 + row * 30;
  for (const more of row ? [0, 9] : [0]) {
    pen.line([[x - way * (12 + more), y - 9], [x - way * more, y], [x - way * (12 + more), y + 9]], { colour });
  }
}

function course(pen: Pen, picture: Picture): void {
  // without a heading the dots lie level and the pointer is gone
  pen.at(X, Y, picture.lost ? 0 : between(picture.heading, picture.course), () => {
    const how = { colour: "green", width: 5 } as const;
    if (!picture.lost) {
      pen.line([[0, -86], [0, -196]], how);
      pen.shape([[0, -238], [-13, -196], [13, -196]], { ...how, fill: "green", width: 2 });
      pen.line([[0, 86], [0, 128]], how);
    }
    for (const x of [-96, -48, 48, 96]) pen.arc(x, 0, 5);
    if (picture.lost) return;
    if (picture.aside === undefined) {
      pen.line([[-30, -74], [30, -24]], { colour: "red", width: 5 });
      pen.line([[30, -74], [-30, -24]], { colour: "red", width: 5 });
    } else pen.line([[picture.aside * 96, -80], [picture.aside * 96, 80]], how);
  });
  pen.line([[X, Y - 20], [X, Y + 24]], { width: 5 });
  pen.line([[X - 22, Y + 2], [X + 22, Y + 2]], { width: 5 });
  pen.line([[X - 10, Y + 22], [X + 10, Y + 22]], { width: 4 });
}

function slope(pen: Pen, aside: number | undefined): void {
  for (const y of [-96, -48, 48, 96]) pen.arc(462, 420 + y, 5);
  pen.line([[448, 420], [476, 420]], { width: 4 });
  if (aside === undefined) {
    pen.line([[446, 396], [478, 444]], { colour: "red", width: 5 });
    pen.line([[478, 396], [446, 444]], { colour: "red", width: 5 });
    return;
  }
  // Positive: the glide path is under the aeroplane.
  const y = 420 + aside * 96;
  pen.shape([[450, y], [434, y - 10], [434, y + 10]], { colour: "green", fill: "green" });
}
