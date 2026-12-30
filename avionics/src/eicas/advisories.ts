/** The cyan messages whose condition the simulator can tell; see cautions.ts. */
import { HYDRAULIC_ADVISORIES } from "./hydraulics.ts";
import { on, type Message } from "./message.ts";
import { AIR_ADVISORIES } from "./messages_air.ts";


export const ADVISORIES: readonly Message[] = [
  { words: "AUTOFEATHER ARM", held: "", page: 679, when: plane => on(plane.autofeather) },
  { words: "APU START/STOP", held: "", page: 679,                          // while it speeds up or down: estimate
    when: plane => on(plane.apu) ? plane.apuSpeed < 95 : plane.apuSpeed > 5 },
  { words: "P-BRK ON", held: "2", page: 708, when: plane => on(plane.parkingBrake) && !on(plane.wrongBrake) },
  // autopilot, PDF page 154
  { words: "AP OFF-YD/FD AVAIL", held: "", page: 154,
    when: plane => !on(plane.autopilot) && on(plane.yawDamper) && on(plane.director) },
  { words: "AP/YD OFF-FD AVAIL", held: "2", page: 154,
    when: plane => !on(plane.autopilot) && !on(plane.yawDamper) && on(plane.director) },
  // flight controls
  { words: "RUDDER MAN UNLIMIT", held: "2", page: 330, when: plane => on(plane.rudderFree) },
  { words: "PUSH DISARM", held: "123", page: 329, when: plane => on(plane.pusherOff) },
  { words: "SHAKER-PUSHER ICE", held: "", page: 330, when: (_plane, one, other) => on(one.horns) || on(other.horns) },
  // fuel
  { words: "FUEL BALANCE", held: "23", page: 373,                          // above 210 lb the amber one takes its place
    when: (_plane, one, other) => Math.abs(one.fuel - other.fuel) > 160 && Math.abs(one.fuel - other.fuel) <= 210 },
  { words: "FUEL XFEED ACTIVE", held: "23", page: 374, when: plane => on(plane.crossFeed) },
  { words: "# FUEL QTY ACCUR", each: "LR", held: "23", page: 375, when: (_plane, one) => on(one.fuelInexact) },
  ...HYDRAULIC_ADVISORIES,
  ...AIR_ADVISORIES,
  // the reversion switches and the beacon, PDF pages 668 to 673
  { words: "CAT 2 SG REV", held: "", page: 671, when: plane => plane.sourceSg !== 1 },
  { words: "CAT 2 ATT/HDG", held: "", page: 671, when: plane => plane.sourceAtt !== 1 },
  { words: "CAT 2 ADC", held: "", page: 671, when: plane => plane.sourceAdc !== 1 },
  { words: "DAU 1-2 REV", held: "", page: 671, when: plane => plane.sourceDau !== 1 },
  { words: "ELT ACTIV", held: "", page: 673, when: plane => on(plane.beacon) },
];
