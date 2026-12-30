/** The display's own test, while EFIS/EICAS of the TEST menu is held. AOM volume 2, PDF pages 495 to 497. */
import type { Choices } from "./choices.ts";
import type { Now } from "./sources.ts";

/** Seconds with test figures; after them the failure flags show. */
const FIGURES = 4;

export function tested(now: Now, { menu, held, heldFor }: Choices): Now {
  if (menu !== "TEST" || held !== 4) return now;
  return heldFor < FIGURES
    ? { ...now, wpId: now.wpId || "TEST", wpDistance: 100, wpTime: 3600, groundSpeed: 250, gpsCdi: -63, cdi1: -51,
      cdi2: -51 }
    : { ...now, failHeading: 1, failNav: 1 };
}
