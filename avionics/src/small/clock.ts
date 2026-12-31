/** The chronometer in the glareshield (AOM volume 2, PDF pages 579 to 581). MODE goes through its six modes, whose
 * names stand along the bottom; what START STOP and RESET do depends on the mode.
 *
 * To set the down counter the crew presses RESET and START STOP together. A mouse presses one at a time, so holding
 * RESET does the same. The time of day and the date come from the simulator and cannot be set, only the hours of the
 * local time can. Each clock tells the systems when its alarm runs, and they decide whether the captain's is heard:
 * systems/sim/src/warnings.rs. */
import { display, type Orders, Press, type Values } from "../kit/display.ts";
import { digits } from "../kit/numbers.ts";

export const MODES = ["LT", "UTC", "FLIGHT", "SW", "DC", "DATE"] as const;
const LT = 0, UTC = 1, FLIGHT = 2, SW = 3, DC = 4, DATE = 5;
const HOUR = 3600, DAY = 24 * HOUR, MOST = 100 * HOUR;
/** Seconds that RESET is held to set the down counter: ours. */
const HOLD = 1.5;
/** Seconds that the alarm flashes. */
const ALARM = 60;
/** What START STOP adds while hours, minutes and seconds are set. */
const PARTS = [HOUR, 60, 1] as const, ROUND = [100, 60, 60] as const;

function begin() {
  return {
    mode: UTC, ahead: undefined as number | undefined, hours: false,
    flight: 0, watch: 0, watching: false,
    // the down counter: seconds left, whether it runs, up after zero, the part being set, the alarm's seconds
    left: 0, counting: false, up: false, part: -1, alarm: 0, held: 0, taken: false,
    told: undefined as boolean | undefined,
    keys: [new Press(), new Press(), new Press()] as const,
  };
}
type Memory = ReturnType<typeof begin>;

export function clock(side: number) {
  const place = side === 2 ? "R" : "L";
  const sources = {
    time: ["E:ZULU TIME", "seconds"], local: ["E:LOCAL TIME", "seconds"],
    month: ["E:ZULU MONTH OF YEAR", "number"], day: ["E:ZULU DAY OF MONTH", "number"], year: ["E:ZULU YEAR", "number"],
    ground: ["SIM ON GROUND", "bool"],
    mode: [`L:DO328_CLOCK_MODE_${place}`, "number"],
    start: [`L:DO328_CLOCK_START_${place}`, "number"],
    reset: [`L:DO328_CLOCK_RESET_${place}`, "number"],
  } as const;
  const day: Values<typeof sources> = {
    time: 51753, local: 58953, month: 6, day: 14, year: 2026, ground: 1, mode: 0, start: 0, reset: 0,
  };
  return display({
    width: 440, height: 220, rate: 10, sources, power: [side === 2 ? "NON_ESS_2:WALL_R_N1" : "EMERG:A04", "supply"],
    samples: { day },
    start: begin,
    step(now, memory, seconds) {
      const [mode, start, reset] = memory.keys.map((key, i) => key.pressed([now.mode, now.start, now.reset][i]));
      memory.ahead ??= Math.round((now.local - now.time) / HOUR);
      if (now.ground < 0.5) memory.flight += seconds;
      if (memory.watching) memory.watch = (memory.watch + seconds) % MOST;
      count(memory, seconds);
      if (mode && !memory.hours && memory.part < 0) memory.mode = (memory.mode + 1) % MODES.length;
      const go = start && memory.alarm <= 0;                // a press that ends the alarm does nothing else
      if (start) memory.alarm = 0;
      if (memory.mode === LT) {
        if (reset) memory.hours = !memory.hours;
        else if (go && memory.hours) memory.ahead += 1;
      } else if (memory.mode === FLIGHT) {
        if (reset && now.ground > 0.5) memory.flight = 0;
      } else if (memory.mode === SW) {
        if (go) memory.watching = !memory.watching;
        if (reset) memory.watch = 0;
      }
      if (memory.mode === DC) setDown(memory, go, reset, now, seconds);
      const rings = memory.alarm > 0, send: Orders[number][] = [];
      if (rings !== memory.told) send.push([`L:DO328_CLOCK_ALARM_${place}`, "number", rings ? 1 : 0]);
      memory.told = rings;
      return { mode: memory.mode, ...face(memory, now), send };
    },
    draw(pen, { mode, parts, dots }) {
      parts.forEach((part, i) => pen.text(part, [84, 232, 370][i], 92,
        { size: i < 2 ? 82 : 56, width: i < 2 ? 9 : 7, narrow: 0.8 }));
      for (const y of dots ? [72, 112] : []) pen.arc(158, y, 5, 0, 360, { fill: "white", bare: true });
      pen.text(MODES[mode], 38 + mode * 73, 190, { size: 20, width: 3.5 });
    },
  });
}

/** The down counter runs, comes to zero, gives the alarm and then counts up. */
function count(memory: Memory, seconds: number): void {
  memory.alarm = Math.max(0, memory.alarm - seconds);
  if (!memory.counting) return;
  memory.left += memory.up ? seconds : -seconds;
  if (memory.left > 0) return;
  [memory.left, memory.up, memory.alarm] = [-memory.left, true, ALARM];
}

/** START STOP and RESET in the mode of the down counter, also while its hours, minutes and seconds are set. */
function setDown(memory: Memory, go: boolean, reset: boolean, now: { start: number; reset: number },
  seconds: number): void {
  if (memory.part >= 0) {
    const part = PARTS[memory.part], round = ROUND[memory.part] * part;
    if (go) memory.left += (memory.left % round) + part >= round ? part - round : part;
    if (reset) memory.part = memory.part < 2 ? memory.part + 1 : -1;
    memory.held = 0;
    memory.taken = true;                                    // the press that ends it does not begin it again
    return;
  }
  const down = now.reset > 0.5;
  memory.held = down ? memory.held + seconds : 0;
  if (!down) memory.taken = false;
  if (down && !memory.taken && (memory.held > HOLD || now.start > 0.5)) {
    Object.assign(memory, { part: 0, left: 0, counting: false, up: false });
  } else if (reset) {
    Object.assign(memory, { left: 0, counting: false, up: false });
  } else if (go) {
    memory.counting = !memory.counting;
    memory.up ||= memory.left <= 0;                         // from zero it counts up
  }
}

/** The three pairs of figures, blank where the crew sets another one, and whether the dots stand between them. */
function face(memory: Memory, now: { time: number; month: number; day: number; year: number }) {
  if (memory.mode === DATE) {
    return { parts: [now.month, now.day, now.year % 100].map(one => digits(one, 2)), dots: false };
  }
  const shown = [now.time + (memory.ahead ?? 0) * HOUR + DAY * 2, now.time, memory.flight, memory.watch, memory.left][
    memory.mode];
  const time = memory.mode <= UTC ? shown % DAY : shown;
  const only = memory.mode === LT && memory.hours ? 0 : memory.mode === DC ? memory.part : -1;
  const dark = memory.mode === DC && memory.alarm > 0 && memory.alarm * 4 % 2 >= 1;      // twice a second
  const parts = [time / HOUR, time / 60 % 60, time % 60].map((one, i) =>
    dark || (only >= 0 && only !== i) ? "" : digits(Math.floor(one), 2));
  return { parts, dots: !dark && only < 0 };
}
