/** The antenna's sweep. The Primus 660 looks twelve times a minute across 120 degrees and twenty-four times across 60
 * degrees (pilot's manual A28-1146-111): 24 degrees a second either way. */

/** Degrees from one line of the picture to the next. */
export const LINE = 1;
const RATE = 24;

/** One line that is due: degrees from the nose, and the number of the sweep it belongs to. */
export interface Due { readonly angle: number; readonly sweep: number }

export class Sweep {
  private step = 0;                                          // the next line, from the left edge
  private way = 1;
  private sweep = 0;
  private part = 0;                                          // of a line, left over from the last time

  /** The lines that the antenna has passed in so many seconds, `open` degrees to each side. */
  next(seconds: number, open: number): Due[] {
    const lines = 2 * open / LINE, due: Due[] = [];
    this.part += seconds * RATE / LINE;
    this.step = Math.min(this.step, lines - 1);
    for (; this.part >= 1 - 1e-9; this.part--) {
      due.push({ angle: (this.step + 0.5) * LINE - open, sweep: this.sweep });
      this.step += this.way;
      if (this.step < 0 || this.step >= lines) {
        this.way = -this.way;
        this.step += this.way;
        this.sweep++;
      }
    }
    return due;
  }
}
