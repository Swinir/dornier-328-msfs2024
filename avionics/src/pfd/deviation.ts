/** The two scales at the ball's edge: localizer below, glide slope or the flight management's path at the right.
 * AOM volume 2, PDF pages 519, 520 and 550. */
import type { Colour } from "../kit/colours.ts";
import { between } from "../kit/numbers.ts";
import type { Guide } from "./radio.ts";

export function deviations(primary: Guide, preview: Guide | undefined, nose: number, colour: Colour) {
  const beam = primary.loc ? primary : preview?.loc ? preview : undefined;
  const tint: Colour = beam === primary ? colour : "grey";                  // a preview is dim white
  // flown away from the runway the needle turns over, so that it is still flown towards
  const back = beam !== undefined && Math.abs(between(nose, beam.course)) > 92 ? -1 : 1;
  const path = primary.fms && primary.slope !== undefined ? primary : undefined;
  return {
    lateral: beam && { at: beam.ok ? beam.lateral * back : undefined, colour: tint },
    slope: beam || path ? {
      beam: beam?.slope, colour: tint, path: path?.slope,
      failed: beam === primary && beam.slope === undefined && back === 1,   // GS in red
    } : undefined,
  };
}
export type Deviations = ReturnType<typeof deviations>;
