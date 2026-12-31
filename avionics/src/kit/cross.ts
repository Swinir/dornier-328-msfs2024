/** The X over a field or a whole screen that has no data: red, or amber over the message window. */
import type { Colour } from "./colours.ts";
import type { Pen } from "./pen.ts";

export function crossed(pen: Pen, x: number, y: number, wide: number, high: number, colour: Colour = "red"): void {
  pen.line([[x, y], [x + wide, y + high]], { colour, width: 4 });
  pen.line([[x + wide, y], [x, y + high]], { colour, width: 4 });
}
