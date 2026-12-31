/** Draws the message window and the menu line. */
import { crossed } from "../kit/cross.ts";
import type { Pen } from "../kit/pen.ts";
import type { Window } from "./alerts.ts";
import type { Menu } from "./menus.ts";

export function drawMessages(pen: Pen, { rows, above, below, crossed: empty }: Window): void {
  if (empty) crossed(pen, 446, 28, 270, 386, "amber");
  rows.forEach(({ text, colour }, i) => {
    if (text === "END") pen.text(text, 581, 34 + i * 26, { size: 18 });
    else if (text) pen.text(text, 451, 34 + i * 26, { size: 18, align: "left", colour });
  });
  const count = (sign: string, many: number, x: number) =>
    many && pen.text(sign + String(many).padStart(2, "0") + sign, x, 401, { size: 18 });
  count("\u2191", above, 530);
  count("\u2193", below, 632);
}

/** Where the keys are: -62, -40, -21, -1, 18 and 37 mm from the middle of the glass, five units to the millimetre. */
const KEYS = [55, 165, 260, 360, 455, 550], KNOB = 690, ROW = 819, NEXT = 844;

export function drawMenu(pen: Pen, { title, words, knob, torque }: Menu): void {
  const small = { size: 16.5, narrow: 0.92 };
  pen.text(title, 360 - (torque ? 40 : 0), 790, { size: 17 });
  for (const { key, words: name, value, mark } of words) {
    const x = KEYS[key], high = value === undefined && !name.includes("\n") ? 26 : 51, full = mark === "full";
    const frame = full ? { colour: "white", fill: "white" } as const : { colour: "cyan" } as const;
    if (mark) pen.box(x - 44, ROW - 13, 88, high, { ...frame, width: 2.5 });
    pen.text(name, x, ROW, { ...small, colour: full ? "black" : "white" });
    if (value !== undefined) pen.text(value, x, NEXT, small);
  }
  if (torque) {
    const { left, right, manual, byHand } = torque;
    pen.text("AUT-TQ-MAN", 502, 790, { size: 14 });
    if (!byHand) pen.box(KEYS[4] - 44, ROW - 13, 88, 51, { colour: "cyan", width: 2.5 });
    pen.text(`L${left.padStart(6)}\nR${right.padStart(6)}`, KEYS[4], ROW, { size: 16.5, narrow: 0.8 });
    if (manual !== undefined) {
      if (byHand) pen.box(KEYS[5] - 42, ROW - 13, 84, 26, { colour: "cyan", width: 2.5 });
      pen.text(manual, KEYS[5], ROW, small);
    }
  }
  pen.text(knob, KNOB, 806, { size: 18 });
}
