/** The DOORS page. AOM volume 2, PDF pages 77 to 80 and 607. */
import { box, line, note, type Parts, shape, words } from "./parts.ts";
import { type Now, on } from "./sources.ts";

/** Percent of a door's way from which it counts as open. */
const AJAR = 1;
const X = 356;

/** A door as a slanted leaf at the skin, red and named OPEN when it is not shut. The way is outwards. */
function door(open: boolean, y: number, way: -1 | 1, lean: number, far = 126): Parts {
  const skin = X + way * far, colour = open ? "red" : "green";
  const leaf = [[-lean, -18], [8 - lean, -18], [8 + lean, 18], [lean, 18]] as const;
  return [shape(leaf.map(([out, down]) => [skin + way * out, y + down] as const), { colour, fill: colour, width: 1 }),
  open && note("OPEN", skin + way * 74, y, "red")];
}

export function doors(now: Now): Parts {
  const open = [now.door0, now.door1, now.door2].map(way => way > AJAR);
  return [
    shape([[X, 70], [X + 102, 124], [X + 126, 176], [X + 126, 640], [X + 78, 750], [X - 78, 750], [X - 126, 640],
      [X - 126, 176], [X - 102, 124]]),
    line([[X - 126, 236], [X + 126, 236]]), line([[X - 126, 640], [X + 126, 640]]),
    words("COCKPIT", X, 134), words("HATCH", X - 42, 186, { align: "right" }),
    // the hatch in the cockpit's roof does not open in this aircraft
    box(X - 22, 164, 44, 44, { colour: "green", fill: "green" }),
    words("C\nA\nB\nI\nN", X, 384), words("BAGGAGE", X, 698),
    door(open[0], 284, -1, -10), words("PAX", X - 100, 284, { align: "left" }),
    door(on(now.exit2), 284, 1, -10), words("EMERG", X + 100, 284, { align: "right" }),
    door(on(now.exit1), 578, -1, -10), words("EMERG", X - 100, 578, { align: "left" }),
    door(open[2], 578, 1, -10), words("SERVICE", X + 100, 578, { align: "right" }),
    door(open[1], 692, -1, 10, 106),
    on(now.doorSwitch) && note("SWITCH FAIL", X, 536, "amber"),
  ];
}
