/** The two scales at the ball's edge: localizer below, glide slope or the flight management's path at the right.
 * AOM volume 2, PDF pages 519, 520 and 550. */
import type { Colour } from "../kit/colours.ts";
import { between } from "../kit/numbers.ts";
import type { Guide } from "./radio.ts";

/** `vnav`: our own path in dots and its alert (vnav.ts), which come before the path of the simulator's GPS. */
export function deviations(primary: Guide, preview: Guide | undefined, nose: number, colour: Colour,
  vnav?: { readonly path?: number; readonly vta: boolean }) {
  const beam = primary.loc ? primary : preview?.loc ? preview : undefined;
  const tint: Colour = beam === primary ? colour : "grey";                  // a preview is dim white
  // flown away from the runway the needle turns over, so that it is still flown towards
  const back = beam !== undefined && Math.abs(between(nose, beam.course)) > 92 ? -1 : 1;
  const path = vnav?.path ?? (primary.fms ? primary.slope : undefined);
  return {
    lateral: beam && { at: beam.ok ? beam.lateral * back : undefined, colour: tint },
    slope: beam || path !== undefined ? {
      beam: beam?.slope, colour: tint, path, vta: !!vnav?.vta,
      failed: beam === primary && beam.slope === undefined && back === 1,   // GS in red
    } : undefined,
  };
}
export type Deviations = ReturnType<typeof deviations>;
