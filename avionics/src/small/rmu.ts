/** A radio management unit: the two in the pedestal tune all the radios and stand in for the big screens. */
import { display } from "../kit/display.ts";
import { failed } from "../kit/limiter.ts";
import { type Shelf, simShelf } from "../kit/shelf.ts";
import { drawRmu } from "./rmu_draw.ts";
import { hands } from "./rmu_logic.ts";
import { Memory } from "./rmu_memory.ts";
import { pictureOf } from "./rmu_picture.ts";
import { SAMPLES, sourcesOf } from "./rmu_sources.ts";

export function rmu(side: number, shelf: Shelf = simShelf(`DO328_RMU_MEMORY_${side === 2 ? 2 : 1}`)) {
  const fresh = (of: 1 | 2): Memory => {
    const memory = new Memory(of);
    memory.restore(shelf.read());
    return memory;
  };
  return display({
    width: 504, height: 688, rate: 15, sources: sourcesOf(side), samples: SAMPLES,
    power: [side === 2 ? "BUS_2:REAR_U1 ESS:A24" : "BUS_1:A07 ESS:A23", "supply"],
    start: () => fresh(side === 2 ? 2 : 1),
    step(now, memory, seconds) {
      if (failed(now.broken)) {                             // dark, its keys dead; it begins anew once it is whole
        Object.assign(memory, fresh(memory.side));
        return { ...pictureOf(now, memory), light: 0, send: [] };
      }
      const send = hands(now, memory, seconds);
      const words = memory.kept();
      if (words !== memory.saved) shelf.write(memory.saved = words);
      return { ...pictureOf(now, memory), light: 0.15 + 0.85 * memory.light / 100, send };
    },
    draw: drawRmu,
  });
}
