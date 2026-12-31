/** The drawing layer: a canvas with the few shapes that the screens are made of. Lengths are pixels, angles degrees
 * clockwise from the top, as on a compass. */
import { COLOURS, type Colour } from "./colours.ts";
import { ADVANCE, HIGH, strokes } from "./letters.ts";

export type Canvas = Pick<CanvasRenderingContext2D, "save" | "restore" | "beginPath" | "closePath" | "moveTo" | "lineTo"
  | "arc" | "rect" | "clip" | "stroke" | "fill" | "fillRect" | "clearRect" | "translate" | "rotate" | "setLineDash" | "strokeStyle"
  | "fillStyle" | "lineWidth" | "lineCap" | "lineJoin" | "globalAlpha">;
export type Places = readonly (readonly [x: number, y: number])[];
export interface Line { colour?: Colour; width?: number; dash?: readonly number[] }
export interface Shape extends Line { fill?: Colour; bare?: boolean }
export interface Words extends Line { size?: number; align?: "left" | "middle" | "right"; narrow?: number }

const TURN = Math.PI / 180;

export class Pen {
  private readonly on: Canvas;

  constructor(on: Canvas) {
    this.on = on;
    on.lineCap = "round";
    on.lineJoin = "round";
  }

  private ink({ colour = "white", width = 3, dash = [] }: Line): void {
    this.on.strokeStyle = COLOURS[colour];
    this.on.lineWidth = width;
    this.on.setLineDash(dash as number[]);
  }

  private path(places: Places, closed: boolean): void {
    this.on.beginPath();
    places.forEach(([x, y], i) => i ? this.on.lineTo(x, y) : this.on.moveTo(x, y));
    if (closed) this.on.closePath();
  }

  line(places: Places, how: Line = {}): void {
    this.ink(how);
    this.path(places, false);
    this.on.stroke();
  }

  /** A closed outline; `fill` paints its inside first. */
  shape(places: Places, how: Shape = {}): void {
    this.path(places, true);
    if (how.fill) {
      this.on.fillStyle = COLOURS[how.fill];
      this.on.fill();
    }
    if (how.bare) return;
    this.ink(how);
    this.on.stroke();
  }

  box(x: number, y: number, wide: number, high: number, how: Shape = {}): void {
    this.shape([[x, y], [x + wide, y], [x + wide, y + high], [x, y + high]], how);
  }

  /** A part of a circle from one angle to another, clockwise. */
  arc(x: number, y: number, radius: number, from = 0, to = 360, how: Shape = {}): void {
    this.on.beginPath();
    this.on.arc(x, y, radius, (from - 90) * TURN, (to - 90) * TURN);
    if (how.fill) {
      this.on.fillStyle = COLOURS[how.fill];
      this.on.fill();
    }
    if (how.bare) return;
    this.ink(how);
    this.on.stroke();
  }

  /** Words, or lines of words, whose middle height is at y. `size` is the height of a capital letter. */
  text(words: string | number, x: number, y: number, how: Words = {}): void {
    const { size = 24, align = "middle", narrow = 1 } = how, high = size / HIGH, wide = high * 0.86 * narrow;
    this.ink({ width: Math.max(1.5, size / 9), ...how });
    String(words).split("\n").forEach((row, down) => {
      const long = Pen.long(row, size, narrow), foot = y + size / 2 + down * size * 1.5;
      let left = align === "left" ? x : align === "right" ? x - long : x - long / 2;
      this.on.beginPath();
      for (const letter of row) {
        for (const stroke of strokes(letter)) {
          stroke.forEach(([u, v], i) => i ? this.on.lineTo(left + u * wide, foot - v * high)
            : this.on.moveTo(left + u * wide, foot - v * high));
        }
        left += ADVANCE * wide;
      }
      this.on.stroke();
    });
  }

  /** How long a row of words becomes. */
  static long(row: string, size: number, narrow = 1): number {
    return row.length ? (row.length * ADVANCE - (ADVANCE - 4)) * size / HIGH * 0.86 * narrow : 0;
  }

  /** Draws inside an outline only. */
  inside(places: Places, draw: () => void): void {
    this.on.save();
    this.path(places, true);
    this.on.clip();
    draw();
    this.on.restore();
  }

  /** Cuts a sector out of the picture, `open` degrees to each side of the top, so that what is under it shows. */
  cut(x: number, y: number, radius: number, open: number): void {
    this.on.save();
    this.on.beginPath();
    this.on.moveTo(x, y);
    this.on.arc(x, y, radius, (-open - 90) * TURN, (open - 90) * TURN);
    this.on.closePath();
    this.on.clip();
    this.on.clearRect(x - radius, y - radius, radius * 2, radius * 2);
    this.on.restore();
  }

  window(x: number, y: number, wide: number, high: number, draw: () => void): void {
    this.inside([[x, y], [x + wide, y], [x + wide, y + high], [x, y + high]], draw);
  }

  /** Draws with the origin at a place, turned clockwise. */
  at(x: number, y: number, turn: number, draw: () => void): void {
    this.on.save();
    this.on.translate(x, y);
    this.on.rotate(turn * TURN);
    draw();
    this.on.restore();
  }

  /** Paints the whole screen; `share` below 1 lets what is under it shine through. */
  cover(wide: number, high: number, colour: Colour = "black", share = 1): void {
    this.on.globalAlpha = share;
    this.on.fillStyle = COLOURS[colour];
    this.on.fillRect(0, 0, wide, high);
    this.on.globalAlpha = 1;
  }
}

/** The place at an angle and distance from a middle. */
export function polar(x: number, y: number, angle: number, far: number): readonly [number, number] {
  return [x + far * Math.sin(angle * TURN), y - far * Math.cos(angle * TURN)];
}
