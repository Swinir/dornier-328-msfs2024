/** The chronometer in the glareshield: the time of day, or a stop watch. MODE changes between them, START STOP runs
 * the watch, RESET takes it to zero. Our own reading of what the three buttons say: an estimate. */
import { display, Press, type Values } from "../kit/display.ts";
import { digits } from "../kit/numbers.ts";

export function clock(side: number) {
  const place = side === 2 ? "R" : "L";
  const sources = {
    time: ["E:ZULU TIME", "seconds"],
    mode: [`L:DO328_CLOCK_MODE_${place}`, "number"],
    start: [`L:DO328_CLOCK_START_${place}`, "number"],
    reset: [`L:DO328_CLOCK_RESET_${place}`, "number"],
  } as const;
  const sample: Values<typeof sources> = { time: 51753, mode: 0, start: 0, reset: 0 };
  return display({
    width: 440, height: 220, rate: 5, sources, power: [side === 2 ? "NON_ESS_2:WALL_R_N1" : "EMERG:A04", "supply"],
    samples: { day: sample },
    start: () => ({ watch: false, runs: false, gone: 0, mode: new Press(), go: new Press(), reset: new Press() }),
    step(now, memory, seconds) {
      if (memory.mode.pressed(now.mode)) memory.watch = !memory.watch;
      if (memory.go.pressed(now.start)) memory.runs = !memory.runs;
      if (memory.runs) memory.gone += seconds;
      if (memory.reset.pressed(now.reset)) memory.gone = 0;
      const shown = memory.watch ? memory.gone : now.time;
      const [hours, minutes, rest] = [shown / 3600 % 24, shown / 60 % 60, shown % 60].map(Math.floor);
      return memory.watch && !hours ? { name: "ET", big: `${digits(minutes, 2)}:${digits(rest, 2)}`, small: "" }
        : { name: memory.watch ? "ET" : "GMT", big: `${digits(hours, 2)}:${digits(minutes, 2)}`,
          small: digits(rest, 2) };
    },
    draw(pen, { name, big, small }) {
      pen.text(big, 26, 120, { size: 84, align: "left", width: 9, narrow: 0.8 });
      pen.text(small, 414, 137, { size: 50, align: "right", width: 6, narrow: 0.8 });
      pen.text(name, 414, 60, { size: 26, align: "right", width: 4 });
    },
  });
}
