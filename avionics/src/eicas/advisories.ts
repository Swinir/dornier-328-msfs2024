/** The cyan messages whose condition the simulator can tell; see cautions.ts. */
import { on, type Message } from "./message.ts";
import { RUNS, type Plane } from "./plane.ts";
import type { Side } from "./sources.ts";

const turning = (one: Side) => one.np >= RUNS && !on(one.alternatorOff);
/** Air for a side's pack: its own engine's, or the other one's through the open cross-bleed valve (page 123). */
const packAir = (plane: Plane, one: Side, other: Side) => one.nh >= RUNS && on(one.bleed)
  || on(plane.crossBleed) && other.nh >= RUNS && on(other.bleed);
const down = (plane: Plane) => Math.max(plane.gearLeft, plane.gearRight) > 99;

export const ADVISORIES: readonly Message[] = [
  { words: "AUTOFEATHER ARM", held: "", page: 679, when: plane => on(plane.autofeather) },
  { words: "APU START/STOP", held: "", page: 679,                          // while it speeds up or down: estimate
    when: plane => on(plane.apu) ? plane.apuSpeed < 95 : plane.apuSpeed > 5 },
  { words: "P-BRK ON", held: "2", page: 708, when: plane => on(plane.parkingBrake) && !plane.leaving },
  { words: "ANTI SKID INOP", held: "12", page: 707,
    when: plane => !on(plane.antiSkid) && down(plane) && !(on(plane.ground) && plane.stopped) },
  { words: "NWS INOP", held: "12", page: 707,
    when: plane => on(plane.steeringOff) && !(on(plane.ground) && plane.stopped) },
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
  // hydraulics
  { words: "HYD MAIN PMP INOP", held: "123", page: 402,
    when: (plane, one, other) => on(plane.hydMainOff) || !turning(one) && !turning(other) },
  { words: "HYD STBY PMP MAN", held: "", page: 402, when: plane => plane.hydStandby === 2 || plane.hydValve === 2 },
  { words: "HYD STBY PMP OFF", held: "1", page: 402,
    when: (plane, one, other) => plane.hydStandby === 0 && (one.np >= RUNS || other.np >= RUNS) },
  // ice; the message stays for five minutes after the last ice (page 446)
  { words: "ICE DETECTED", held: "12", page: 431, stay: 300,
    when: (plane, one, other) => on(plane.iceTest)
      || plane.ice > 1 && (!on(plane.ground) || one.np >= RUNS && other.np >= RUNS) },
  // air and oxygen
  { words: "AIR COND ON", held: "123", page: 121,
    when: (plane, one, other) => on(plane.ground) && !plane.stopped
      && [[one, other], [other, one]].some(([it, far]) => !on(it.packOff) && packAir(plane, it, far)) },
  { words: "# PACK INOP", each: "LR", held: "123", page: 123,
    when: (plane, one, other) => !(on(plane.ground) && plane.stopped)
      && (on(one.packOff) || !packAir(plane, one, other)) },
  { words: "CPCS CTRL MODE MAN", held: "2", page: 122, when: plane => on(plane.cabinManual) },
  { words: "OXY-PAX OFF", held: "", page: 671, when: plane => on(plane.oxygenOff) },
  // the reversion switches and the beacon, PDF pages 668 to 673
  { words: "CAT 2 SG REV", held: "", page: 671, when: plane => plane.sourceSg !== 1 },
  { words: "CAT 2 ATT/HDG", held: "", page: 671, when: plane => plane.sourceAtt !== 1 },
  { words: "CAT 2 ADC", held: "", page: 671, when: plane => plane.sourceAdc !== 1 },
  { words: "DAU 1-2 REV", held: "", page: 671, when: plane => plane.sourceDau !== 1 },
  { words: "ELT ACTIV", held: "", page: 673, when: plane => on(plane.beacon) },
];
