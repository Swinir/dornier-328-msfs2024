/** The messages of the second warning computer, as a list over the map: AOM volume 2, PDF page 499. The manual has no
 * picture of it, so its place and form are estimates. */
import { SECOND, unpacked } from "../eicas/alerts.ts";
import { warner } from "../kit/health.ts";
import { box, line, type Parts, words } from "./parts.ts";
import type { Now } from "./sources.ts";

const X = 365, TOP = 130, ROW = 27;

export function second(now: Now): Parts {
  const works = warner(now, 2), rows = works ? unpacked([now.second1, now.second2, now.second3]) : [];
  const wide = 270, high = 44 + SECOND * ROW, left = X - wide / 2, foot = TOP + high;
  return [
    box(left, TOP, wide, high, { fill: "black", width: 2 }), words("FWC2 MSG", X, TOP + 18),
    rows.map(({ text, colour }, i) => words(text, X, TOP + 46 + i * ROW, { colour })),
    !works && [line([[left, TOP], [left + wide, foot]], { colour: "amber" }),
      line([[left, foot], [left + wide, TOP]], { colour: "amber" })],
  ];
}
