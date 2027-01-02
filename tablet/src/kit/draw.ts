/** The drawing kit: a schematic and its values as a picture. Each state has a colour, a form and a word or number, so
 * that none is told by its colour alone. The colours stand in style.css. */
import { type Box, box, middle, type Sheet, type Spot, way } from "./geometry.ts";
import { fitting } from "./letters.ts";
import { type Contact, type Now, type Part, type Power, type Reading, type Scheme, type Wire } from "./scheme.ts";
import { h, type Node } from "./tree.ts";

/** Half the length of a contact, the wire to be seen on each side of it, and half of what a finger may hit. */
const LONG = 19, SEEN = 4, REACH = 32;
/** Pixels of a part's name when there is room enough. */
const NAME = 23;
const points = (spots: readonly Spot[]): string => spots.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
const line = (from: Spot, to: Spot, kind: string): Node =>
  h("polyline", { points: points([from, to]), class: kind });

/** The size of a small drawing. The tablet's browser takes no notice of an svg's own `width` and `height`: in the sim
 * 1.9.37.0 each was stretched to the width of its box. So the size stands in its style. */
export const size = (pixels: number): string => `width:${pixels}px;height:${pixels}px`;

/** Live is a full disc, ready a ring, dead a short bar, and what has failed a triangle with a mark. */
export function mark(power: Power, fault: boolean, x: number, y: number): Node {
  if (fault) {
    return h("g", { class: "fault" },
      h("polygon", { points: points([[x, y - 11], [x + 12, y + 10], [x - 12, y + 10]]) }),
      h("rect", { x: x - 1.5, y: y - 4, width: 3, height: 7, class: "cut" }),
      h("rect", { x: x - 1.5, y: y + 5, width: 3, height: 3, class: "cut" }));
  }
  if (power === "dead") return h("rect", { x: x - 8, y: y - 2, width: 16, height: 4, class: "dead" });
  return h("circle", { cx: x, cy: y, r: power === "live" ? 8 : 6.5, class: power });
}

/** The sign for pulled breakers: a button that stands out, with its number. */
const sign = (count: number, x: number, y: number): Node =>
  h("g", { class: "pulled" }, h("rect", { x: x - 32, y: y - 9, width: 12, height: 7 }),
    h("rect", { x: x - 29, y: y - 2, width: 6, height: 9 }), h("text", { x: x - 14, y: y + 7 }, String(count)));

function part(one: Part, { x, y, wide, high }: Box, now: Now, blind: boolean, picked: boolean): Node {
  const seen: Reading = blind ? { power: "dead", values: ["-"] } : one.read(now);
  const { power, fault, values } = seen, count = blind ? 0 : one.pulled?.(now) ?? 0, top = y + high * 0.42,
    low = y + high * 0.84;
  return h("g", { "data-press": one.id,
    class: `part ${one.kind} ${power}${fault ? " fault" : ""}${picked ? " picked" : ""}` },
    h("rect", { x, y, width: wide, height: high, rx: one.kind === "source" ? 14 : 3, class: "body" }),
    one.kind === "bus" && h("rect", { x, y, width: wide, height: 8, class: "bar" }),
    h("text", { x: x + 12, y: top, class: "name",
      style: `font-size:${fitting(one.name, NAME, wide - 44)}px` }, one.name),
    !blind && mark(power, !!fault, x + wide - 20, top - 8),
    count > 0 && sign(count, x + wide - 34, top - 8),
    fault ? h("text", { x: x + 12, y: low, class: "value" }, fault) : values.map((value, i) =>
      h("text", { x: i ? x + wide - 12 : x + 12, y: low, class: i ? "value right" : "value" }, value)));
}

/** A valve as in any drawing of pipes: a disc with a bar that lies along the pipe when it is open and across it when it
 * is shut. */
function valve(place: (along: number, aside: number) => Spot, open: boolean): readonly Node[] {
  const [x, y] = place(0, 0);
  return [h("circle", { cx: x, cy: y, r: 14, class: "body" }),
    open ? line(place(-14, 0), place(14, 0), "blade") : line(place(0, -14), place(0, 14), "blade")];
}

/** A contact as in any circuit diagram: two posts and a blade that lies across them or stands away. */
function contact(one: Contact, corners: readonly Spot[], power: Power, now: Now, blind: boolean,
  picked: boolean): Node {
  const { at: [x, y], long, level } = middle(corners, one.leg ?? 0), HALF = Math.min(LONG, long / 2 - SEEN);
  const closed = !blind && one.passes(now);
  const place = (along: number, aside: number): Spot => level ? [x + along, y + aside] : [x + aside, y + along];
  if (blind) {                                          // how it stands is not known: only its two posts
    return h("g", { "data-press": one.id, class: "contact" + (picked ? " picked" : "") },
      h("rect", { x: x - REACH, y: y - REACH, width: 2 * REACH, height: 2 * REACH, class: "reach" }),
      [-HALF, HALF].map(along => h("circle", { cx: place(along, 0)[0], cy: place(along, 0)[1], r: 4, class: "gone" })));
  }
  const broken = one.fault?.(now) ?? (one.kind === "fuse" && !closed);
  const state = `${closed ? "passes" : "stops"} ${broken ? "fault" : closed ? power : ""}`.trim();
  const kind = `contact ${one.kind} ${state}${picked ? " picked" : ""}`;
  const size = (long: number, thick: number) => level ? { width: long, height: thick } : { width: thick, height: long };
  const [left, top] = level ? [x - HALF, y - 9] : [x - 9, y - HALF];
  return h("g", { "data-press": one.id, class: kind },
    h("rect", { x: x - REACH, y: y - REACH, width: 2 * REACH, height: 2 * REACH, class: "reach" }),
    line(place(-HALF, 0), place(HALF, 0), "gap"),
    one.kind === "valve" ? valve(place, closed) : one.kind === "fuse"
      ? [h("rect", { x: left, y: top, ...size(2 * HALF, 18), rx: 4, class: "body" }),
        closed ? line(place(-HALF, 0), place(HALF, 0), "blade")
          : [line(place(-HALF, 0), place(-7, 0), "blade"), line(place(7, 0), place(HALF, 0), "blade")]]
      : [line(place(-HALF + 2, 0), closed ? place(HALF - 2, 0) : place(HALF - 4, -18), "blade"),
        [-HALF, HALF].map(along => h("circle",
          { cx: place(along, 0)[0], cy: place(along, 0)[1], r: 5, class: "post" })),
        one.kind === "breaker" && h("circle",
          { cx: place(0, closed ? 0 : -10)[0], cy: place(0, closed ? 0 : -10)[1], r: 8,
          class: "knob" })]);
}

/** The state of a wire's two halves, which a contact that lets nothing through parts. Under voltage each half has the
 * state of what it hangs on, and a whole wire that of the better end. Where something flows it is live only between two
 * live ends; elsewhere it is full at most. */
function halves([from, to]: readonly [Power, Power], one: Wire, passes: boolean, flows?: boolean): readonly Power[] {
  if (flows) {
    const full = (end: Power): Power => end === "dead" ? "dead" : "ready";
    if (!passes) return [full(from), full(to)];
    const state = from === "live" && to === "live" ? "live" : full(from);
    return [state, state];
  }
  const better: Power = from === "live" || to === "live" ? "live" : "dead";
  return !one.contact ? [from, from] : passes ? [better, better] : [from, to];
}

function wire(one: Wire, scheme: Scheme, sheet: Sheet, power: (id: string) => Power, now: Now, blind: boolean,
  open?: string): { live: boolean; lines: Node; contact?: Node } {
  const corners = way(scheme, sheet, one), ends = [power(one.from), power(one.to)] as const;
  const closed = one.contact ? !blind && one.contact.passes(now) : true;
  const [first, second] = halves(ends, one, closed, scheme.flows);
  const leg = one.contact?.leg ?? 0, at = middle(corners, leg).at;
  const half = (spots: readonly Spot[], state: Power) => h("polyline",
    { points: points(spots), class: "wire " + state });
  const lines = !one.contact ? [half(corners, first)]
    : [half([...corners.slice(0, leg + 1), at], first), half([at, ...corners.slice(leg + 1)], second)];
  return { live: closed && first === "live", lines: h("g", {}, lines), contact: one.contact
    && contact(one.contact, corners, first, now, blind, open === one.contact.id) };
}

/** The whole schematic. `blind`: the systems do not run, so nothing is known. `open`: what was tapped last. */
export function picture(scheme: Scheme, sheet: Sheet, now: Now, blind: boolean, open?: string): Node {
  const power = (id: string): Power => blind ? "dead" : scheme.parts.find(one => one.id === id)!.read(now).power;
  const wires = scheme.wires.map(one => wire(one, scheme, sheet, power, now, blind, open));
  const order = [...wires].sort((one, other) => Number(one.live) - Number(other.live));       // live ones on top
  return h("svg", { class: "scheme", viewBox: `0 0 ${sheet.wide} ${sheet.high}`, width: sheet.wide,
    height: sheet.high, style: `width:${sheet.wide}px;height:${sheet.high}px` },
    order.map(one => one.lines), wires.map(one => one.contact),
    scheme.parts.map(one => part(one, box(scheme, sheet, one), now, blind, open === one.id)));
}
