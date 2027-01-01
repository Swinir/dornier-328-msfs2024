/** The cyan messages whose condition the simulator can tell; see cautions.ts. */
import { CONTROLS_ADVISORIES } from "./messages_controls.ts";
import { HYDRAULIC_ADVISORIES } from "./hydraulics.ts";
import { on, type Message } from "./message.ts";
import { AIR_ADVISORIES } from "./messages_air.ts";
import { APU_ADVISORIES } from "./messages_apu.ts";
import { AVIONICS_ADVISORIES } from "./messages_avionics.ts";
import { turned } from "../kit/health.ts";

export const ADVISORIES: readonly Message[] = [
  { words: "AUTOFEATHER ARM", held: "", page: 679, when: plane => on(plane.autofeather) },
  ...APU_ADVISORIES,
  { words: "P-BRK ON", held: "2", page: 708, when: plane => on(plane.parkingBrake) && !on(plane.wrongBrake) },
  // autopilot, PDF page 154
  { words: "AP OFF-YD/FD AVAIL", held: "", page: 154,
    when: plane => !on(plane.autopilot) && on(plane.yawDamper) && on(plane.director) },
  { words: "AP/YD OFF-FD AVAIL", held: "2", page: 154,
    when: plane => !on(plane.autopilot) && !on(plane.yawDamper) && on(plane.director) },
  { words: "CPL DATA INVALID", held: "23", page: 154, when: plane => on(plane.invalid) },
  { words: "FGC ATT/HDG DATA", held: "23", page: 154, when: plane => on(plane.oneAttitude) },
  { words: "FGC FLCH MISMANAGE", held: "23", page: 154, when: plane => on(plane.powerMisfit) },
  { words: "FGC MADC DATA", held: "23", page: 154, when: plane => on(plane.oneAirData) },
  { words: "FGC NAV SOURCE", held: "2", page: 154, when: plane => on(plane.wrongSource) },
  { words: "FGC OVSP PROTECT", held: "2", page: 154, when: plane => on(plane.tooFast) },
  { words: "FGC SERVO PWR OFF", held: "2", page: 154, when: plane => on(plane.servosOff) },
  { words: "FGC SYSTEM TEST", held: "23", page: 154, when: plane => on(plane.selfTest) },
  // flight controls
  { words: "RUDDER MAN UNLIMIT", held: "2", page: 330, when: plane => on(plane.rudderFree) },
  ...CONTROLS_ADVISORIES,
  { words: "SHAKER-PUSHER ICE", held: "", page: 330, when: (_plane, one, other) => on(one.horns) || on(other.horns) },
  // fuel
  { words: "FUEL BALANCE", held: "23", page: 373,                          // above 210 lb the amber one takes its place
    when: (_plane, one, other) => Math.abs(one.fuel - other.fuel) > 160 && Math.abs(one.fuel - other.fuel) <= 210 },
  { words: "FUEL XFEED ACTIVE", held: "23", page: 374, when: plane => on(plane.crossFeed) },
  { words: "# FUEL QTY ACCUR", each: "LR", held: "23", page: 375, when: (_plane, one) => on(one.fuelInexact) },
  ...HYDRAULIC_ADVISORIES,
  ...AIR_ADVISORIES,
  ...AVIONICS_ADVISORIES,
  // the reversion switches and the beacon, PDF pages 668 to 673
  { words: "CAT 2 SG REV", held: "", page: 671, when: plane => turned(plane, "sourceSg") !== 1 },
  { words: "CAT 2 ATT/HDG", held: "", page: 671, when: plane => turned(plane, "sourceAtt") !== 1 },
  { words: "CAT 2 ADC", held: "", page: 671, when: plane => turned(plane, "sourceAdc") !== 1 },
  { words: "DAU 1-2 REV", held: "", page: 671, when: plane => turned(plane, "sourceDau") !== 1 },
  // a new line on the page SYS MAINT that nobody has looked at yet: mfd/sys_maint.ts; when it is held is an estimate
  { words: "SYSTEM MAINT 1-2", held: "23", page: 672, when: plane => on(plane.maintained) },
  { words: "ELT ACTIV", held: "", page: 673, when: plane => on(plane.beacon) },
];
