/** The FLIGHT CONTROL page: surfaces, trims, roll spoilers and flaps. AOM volume 2, PDF pages 333 to 336 and 587. */
import type { Colour } from "../kit/colours.ts";
import { flapsApart, told } from "../kit/hydraulics.ts";
import { clamp } from "../kit/numbers.ts";
import { polar } from "../kit/pen.ts";
import { percentOf } from "../kit/trim.ts";
import type { Choices } from "./choices.ts";
import { box, line, note, notes, type Parts, ring, shape, tip, value, words } from "./parts.ts";
import { type Now, on, pair } from "./sources.ts";

/** Pixels for a surface at its stop. */
const FULL = 34;
/** Flap positions in degrees, and pixels for a degree. PDF page 336. */
const FLAPS = [0, 12, 20, 32], DEGREE = 4.4, HINGE = 617;
/** Aileron degrees at which its roll spoiler starts, and at its stop; the spoiler's own stop. PDF page 353. */
const START = 4, STOP = 30, SPOILER = 68;

/** A surface as a block that grows up or down from its hinge line. */
const block = (x: number, wide: number, hinge: number, up: number, colour: Colour = "cyan") =>
  box(x, Math.min(hinge, hinge - up), wide, Math.abs(up), { colour, fill: colour, width: 1 });

function surfaces(now: Now): Parts {
  const way = (up: number) => clamp(up, -100, 100) / 100 * FULL, turn = clamp(now.rudder, -100, 100) / 100 * 48;
  // the simulator's left aileron is up when negative, its right one when positive: data/model-behaviours.json
  const rolls = on(now.aileronsParted), lifts = on(now.elevatorsParted);
  const [left, right] = (rolls ? pair(now, "aileronUp") : [-now.aileron1, now.aileron2]).map(way);
  const [lift, other] = (lifts ? pair(now, "elevatorUp") : [now.elevator, now.elevator]).map(way);
  const joined = (parted: boolean) => ({ width: 6, colour: parted ? "amber" : "white" } as const);
  const stops = (xs: readonly number[], y: number): Parts => xs.map(x => [-1, 1].map(way =>
    line([[x - 7, y + way * (FULL + 4)], [x + 7, y + way * (FULL + 4)]])));
  return [
    words("LH", 52, 48), words("RH", 678, 48),
    block(222, 92, 103, lift), block(370, 92, 103, other), stops([214, 470], 103),
    line([[196, 103], [488, 103]]), line([[314, 103], [370, 103]], joined(lifts)),
    words("ELEVATOR", 188, 103, { align: "right" }),
    box(Math.min(342, 342 + turn), 168, Math.abs(turn), 88, { colour: "cyan", fill: "cyan", width: 1 }),
    line([[342, 60], [342, 316]]), words("RUDDER", 280, 212, { align: "right" }),
    [-1, 1].map(way => line([[342 + way * 52, 256], [342 + way * 52, 268]])),
    block(68, 130, 292, left), block(494, 130, 292, right), stops([60, 632], 292),
    line([[52, 292], [640, 292]]), line([[198, 292], [494, 292]], joined(rolls)), words("AILERON", 130, 240),
  ];
}

/** The speed of the elevator's trim: fast up to 200 kt, slow above, amber when it is the wrong one. PDF page 330. */
function trimSpeed(now: Now): { readonly text: string; readonly colour: Colour } {
  const wrong = on(now.trimFast) || on(now.trimSlow), fast = wrong ? on(now.trimFast) : now.ias < 200;
  return { text: fast ? "TRIM SPEED FAST" : "TRIM SPEED SLOW", colour: wrong ? "amber" : "cyan" };
}

function trims(now: Now): Parts {
  const x = 234, y = 468, [roll, turn] = [now.aileronTrim * 0.4, now.rudderTrim * 0.74].map((way, i) =>
    clamp(way, i ? -74 : -40, i ? 74 : 40));
  // 25 % to each tick
  // both pointers amber while the tabs stand apart, else one white one for both: PDF page 332
  const apart = on(now.tabsApart), colour = apart ? "amber" : "white", tabs = pair(now, "tab").map(percentOf);
  const [nose, right] = (apart ? tabs : [now.elevatorTrim, now.elevatorTrim]).map(at =>
    440 - clamp(at, -100, 100) * 0.68);
  const curve = (radius: number) => [-40, -30, -20, -10, 0, 10, 20, 30, 40].map(angle => polar(x, y, angle, radius));
  return [
    words("TRIM", 118, 386), shape([...curve(102), ...curve(92).reverse()], { width: 2 }),
    [-40, -20, 0, 20, 40].map(angle => line([polar(x, y, angle, 92), polar(x, y, angle, 102)], { width: 2 })),
    on(now.aileronSignal) && [polar(x, y, roll, 90)].map(([tx, ty]) => tip(tx, ty, 0)), words("AIL", x, 420),
    box(160, 458, 148, 9, { width: 2 }),
    [-1, 0, 1].map(tick => line([[x + tick * 37, 458], [x + tick * 37, 467]], { width: 2 })),
    on(now.rudderSignal) && tip(x + turn, 470, 0),
    words("RUD", x, 500),
    box(363, 372, 9, 136, { width: 2 }), box(364, 412, 7, 40, { colour: "green", fill: "green", width: 1 }),
    [...'ELEV'].map((letter, i) => words(letter, 332, 404 + i * 26)), words("NU", 408, 382), words("ND", 408, 500),
    on(now.elevatorSignal1) && tip(361, nose, 90, colour),
    on(now.elevatorSignal2) && tip(374, right, 270, colour),
  ];
}

function flaps(now: Now): Parts {
  const angles = pair(now, "flap"), wanted = FLAPS[clamp(Math.round(now.lever), 0, 3)];
  // in transit amber, at the lever's position cyan
  const colours = angles.map((angle): Colour => Math.abs(angle - wanted) < 1 ? "cyan" : "amber");
  const spoiler = (up: number): number => clamp((up * STOP / 100 - START) / (STOP - START), 0, 1) * SPOILER;
  // ours follow the pressure too; without them, estimated from the ailerons
  const [left, right] = told(now) ? pair(now, "spoiler").map(up => up / 100 * SPOILER)
    : [spoiler(-now.aileron1), spoiler(now.aileron2)];
  const y = (angle: number) => HINGE + angle * DEGREE;
  return [
    block(76, 54, HINGE, left), block(548, 54, HINGE, right), words("ROLL", 103, 534), words("ROLL", 575, 534),
    [103, 575].map(x => line([[x - 30, 547], [x + 30, 547]], { width: 2 })),
    [252, 372].map((x, i) => block(x, 70, HINGE, -clamp(angles[i], 0, 34) * DEGREE, colours[i])),
    line([[66, HINGE], [628, HINGE]]), words("FLAPS", 347, 600),
    FLAPS.slice(1).map(angle => [words(String(angle), 347, y(angle), { size: 15 }),
      [-1, 1].map(way => line([[347 + way * 15, y(angle)], [347 + way * 23, y(angle)]], { width: 2 }))]),
    angles.map((angle, i) => value(String(Math.round(angle)), i ? 508 : 186, 706, 50, "\u00b0",
      colours[i] === "cyan" ? "white" : "amber")),
  ];
}

export function flightControl(now: Now, { limiter }: Choices): Parts {
  const [left, right] = pair(now, "flap"), apart = flapsApart(now, left, right), { told: rudder } = limiter;
  const speed = trimSpeed(now);
  return [
    surfaces(now), trims(now), flaps(now),
    on(now.elevatorsParted) && note("ELEV DISCONNECT", 560, 146, "amber", 230),
    note(rudder.text, 560, 172, rudder.colour, 230),
    on(now.aileronsParted) && note("AIL DISCONNECT", 560, 198, "amber", 230),
    on(now.tabsApart) && note("PITCH TRIM ASYM", 347, 346, "amber", 180), note(speed.text, 556, 412, speed.colour, 190),
    // PDF page 587 has a line for each; the second comes with the first: page 652
    notes(347, 546, 180, [[apart, "FLAP ASYM", "amber"], [apart || on(now.flapFail), "FLAP CTRL FAIL", "amber"]]),
    ring(342, 292, 3, { fill: "white" }),
  ];
}
