/** The standby horizon: a ball behind a round glass, with its own gyro (AOM volume 2, PDF pages 777, 778 and 849; the
 * marks and colours from photos of the instrument). The aeroplane mark is a part of the 3D model and stands in front.
 *
 * The page is square, only the circle inside it is seen. */
import { display, type Values } from "../kit/display.ts";
import { clamp } from "../kit/numbers.ts";
import { drawStandby } from "./standby_draw.ts";

const sources = {
  pitch: ["PLANE PITCH DEGREES", "degrees"],
  bank: ["PLANE BANK DEGREES", "degrees"],
  caged: ["ATTITUDE CAGE", "bool"],
  power: ["CIRCUIT GENERAL PANEL ON", "bool"],
} as const;
const level: Values<typeof sources> = { pitch: 0, bank: 0, caged: 0, power: 1 };

/** Without power the gyro runs on for some minutes, then the ball falls over. Times and angles: estimates. */
const RUN_DOWN = 180, RUN_UP = 20, FALLEN = { up: -12, turn: 38 };

export function standby(_side: number) {
  return display({
    width: 480, height: 480, rate: 20, sources, dimmer: "L:DO328_DIM_STBY",
    // A painted ball is seen without power too. This value is 2 at all times.
    power: ["NUMBER OF ENGINES", "number"],
    samples: {
      level, banked: { ...level, pitch: -8, bank: -25 }, descent: { ...level, pitch: 12, bank: 10 },
      caged: { ...level, pitch: -5, bank: 15, caged: 1 },
    },
    start: () => ({ spin: undefined as number | undefined }),
    step(now, memory, seconds) {
      const powered = now.power > 0.5, caged = now.caged > 0.5;
      memory.spin ??= powered ? 1 : 0;
      memory.spin = clamp(memory.spin + (powered ? seconds / RUN_UP : -seconds / RUN_DOWN), 0, 1);
      // The simulator counts a low nose and a low left wing as positive.
      const up = caged ? 0 : clamp(0 - now.pitch, -90, 90), turn = caged ? 0 : clamp(now.bank, -180, 180);
      const fall = caged ? 0 : clamp(1 - memory.spin * 2, 0, 1);
      return {
        up: up + (FALLEN.up - up) * fall, turn: turn + (FALLEN.turn - turn) * fall,
        flag: caged || !powered || memory.spin < 0.9,
      };
    },
    draw: drawStandby,
  });
}
