/** INTERTANK XFER of the refuelling panel, which sits under the right wing and is not in the model: fuel from one wing
 * to the other, on the ground. AOM volume 2, PDF pages 371 and 372. The system is systems/core/src/fuel/refuel.rs. */
import type { Now } from "../kit/scheme.ts";
import { h, type Node } from "../kit/tree.ts";
import { type Order, parked } from "./ground.ts";

/** The places of the switch, and psi from which a pump pushes. */
const WAYS = ["Off", "To LH", "To RH"] as const, PUSH = 1;
/** Pixels that the row takes from the picture above it. */
export const ROW = 76;

/** What a tap on `xfer-0` to `xfer-2` tells the simulator. The panel is open while fuel is to move: its MASTER. */
export function transfer(name: string): readonly Order[] {
  const way = Number(name.slice("xfer-".length));
  return [{ variable: "L:DO328_REFUEL_MASTER", unit: "number", value: way ? 1 : 0 },
    { variable: "L:DO328_REFUEL_TRANSFER", unit: "number", value: way }];
}

/** What is still missing: the electric pump of the wing that gives. */
function says(way: number, now: Now): string {
  if (!way) return "The left wing's pump fills the right one, and the right one's the left.";
  const [from, to] = way === 1 ? ["RH", "LH"] : ["LH", "RH"];
  return now(`FUEL_ELPMP_${from}_PRSS`) > PUSH ? `${from} to ${to}, about half a kilogram a second.`
    : `Switch on the ${from} electric pump.`;
}

/** The row under the picture; none while the aircraft moves. */
export function refuelRow(now: Now): Node | undefined {
  if (!parked(now)) return undefined;
  const way = Math.round(now("REFUEL_TRANSFER"));
  return h("div", { class: "chips refuel" }, h("span", { class: "says" }, "Move fuel"),
    WAYS.map((words, i) => h("div", { class: "chip" + (i === way ? " chosen" : ""), role: "button",
      "data-press": "xfer-" + i }, words)),
    h("span", { class: "hint" }, says(way, now)));
}
