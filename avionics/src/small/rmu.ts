/** A radio management unit: the two in the pedestal tune all the radios and stand in for the big screens. */
import { display } from "../kit/display.ts";
import { drawRmu } from "./rmu_draw.ts";
import { hands } from "./rmu_logic.ts";
import { Memory } from "./rmu_memory.ts";
import { pictureOf } from "./rmu_picture.ts";
import { SAMPLES, sourcesOf } from "./rmu_sources.ts";

export function rmu(side: number) {
  return display({
    width: 504, height: 688, rate: 15, sources: sourcesOf(side), samples: SAMPLES,
    power: [side === 2 ? "BUS_2:REAR_U1 ESS:A24" : "BUS_1:A07 ESS:A23", "supply"],
    start: () => new Memory(side === 2 ? 2 : 1),
    step(now, memory, seconds) {
      const send = hands(now, memory, seconds);
      return { ...pictureOf(now, memory), light: 0.15 + 0.85 * memory.light / 100, send };
    },
    draw: drawRmu,
  });
}
