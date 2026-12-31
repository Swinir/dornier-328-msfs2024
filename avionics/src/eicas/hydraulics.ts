/** The messages of the hydraulics, the gear and the brakes: AOM volume 2, PDF pages 327, 400 to 402, 707 and 708. Our
 * systems work out the conditions with their times (systems/core/src/hydraulics/notes.rs); where they do not run,
 * some are estimated from the switches. */
import { brakes, BURNT, flapsApart, hot, told } from "../kit/hydraulics.ts";
import { ALTERNATING } from "./holds.ts";
import { on, type Message } from "./message.ts";
import { type Plane, RUNS } from "./plane.ts";
import type { Side } from "./sources.ts";

const down = (plane: Plane) => Math.max(plane.gearLeft, plane.gearRight) > 99;
const powered = (one: Side) => one.np >= RUNS && !on(one.alternatorOff);
const apart = (plane: Plane) => flapsApart(plane, plane.flapLeft, plane.flapRight);

export const HYDRAULIC_CAUTIONS: readonly Message[] = [
  { words: "FLAP ASYM", held: "12", page: 652, when: apart },
  // it comes with FLAP ASYM too: page 652, and the quick reference handbook, page 121
  { words: "FLAP CTRL FAIL", held: "12", page: 327, when: plane => on(plane.flapFail) || apart(plane) },
  { words: "E/P-BRK ACCU PRSS", held: "2", page: 400, when: plane => on(plane.hydAccuLow) },
  { words: "HANDPMP COVER OPEN", held: "23", page: 400, when: plane => on(plane.hydCover) },
  { words: "HYD AUX QTY FAIL", held: "123", page: 400, when: plane => on(plane.hydAuxFail) },
  { words: "HYD AUX QTY LOW", held: "23", page: 400, when: plane => on(plane.hydAuxLow) },
  { words: "HYD MAIN PMP FAIL", held: "2", page: 400, when: plane => on(plane.hydPumpFail) },
  { words: "HYD MAIN PRSS HIGH", held: "23", page: 400, when: plane => on(plane.hydHigh) },
  { words: "HYD MAIN PRSS LOW", held: "12", page: 400,
    when: (plane, one, other) => told(plane) ? on(plane.hydLow) : plane.hydStandby === 0
      && (on(plane.hydMainOff) || Math.max(one.phaseVolts, other.phaseVolts) < ALTERNATING) },
  { words: "HYD MAIN QTY FAIL", held: "123", page: 401, when: plane => on(plane.hydQtyFail) },
  { words: "HYD MAIN QTY LOW", held: "23", page: 401, when: plane => on(plane.hydQtyLow) },
  { words: "HYD MAIN TEMP HIGH", held: "23", page: 401, when: plane => plane.hydHeat > 100 },
  { words: "HYD PRIO VLV CLSD", held: "2", page: 401,
    when: plane => told(plane) ? on(plane.hydRollOnly) : plane.hydValve === 2 },
  { words: "HYD STBY SYS FAIL", held: "2", page: 401, when: plane => on(plane.hydStandbyFail) },
  { words: "NORM BRK PRSS LOW", held: "2", page: 402, when: plane => on(plane.hydBrakesLow) },
  { words: "PROXI SYSTEM", held: "123", page: 402,
    when: plane => plane.hydProxi > 1.5 || on(plane.switchUnit) },       // QRH, page 172
  { words: "ANTI SKID FAIL", held: "12", page: 707, when: plane => on(plane.skidFail) && down(plane) },
  { words: "BRK MAINT", held: "23", page: 707, 
    when: plane => brakes(plane).some(({ heat, dead }) => !dead && heat > BURNT) },
  { words: "BRK TEMP HIGH", held: "", page: 707, when: plane => brakes(plane).some(hot) },
  { words: "GEAR UPLOCK FAIL", held: "3", page: 707, when: plane => on(plane.uplockFail) },
  { words: "NWS BYPASS FAIL", held: "12", page: 707, when: plane => on(plane.bypassFail) },
  { words: "NWS FAIL", held: "12", page: 707, when: plane => on(plane.steeringFail) },
  { words: "NWS PWR UP FAIL", held: "23", page: 707, when: plane => on(plane.steeringStart) },
];

export const HYDRAULIC_ADVISORIES: readonly Message[] = [
  { words: "ANTI SKID INOP", held: "12", page: 707,
    when: plane => (told(plane) ? on(plane.skidInop) : on(plane.skidOff)) && down(plane) },
  { words: "BRK TEMP INOP", held: "23", page: 707, when: plane => brakes(plane).some(({ dead }) => dead) },
  { words: "NWS INOP", held: "12", page: 707, when: plane => on(plane.steeringOff) },
  { words: "PROXI HYD SINGLE", held: "123", page: 400, when: plane => Math.round(plane.hydProxi) === 1 },
  { words: "WOW # INOP", each: "12", held: "23", page: 672,
    when: (plane, _one, _other, i) => on(i ? plane.weightLost2 : plane.weightLost1) },
  { words: "HYD MAIN PMP INOP", held: "123", page: 402,
    when: (plane, one, other) => told(plane) ? on(plane.hydPumpInop)
      : on(plane.hydMainOff) || !powered(one) && !powered(other) },
  { words: "HYD STBY PMP CONT", held: "23", page: 402,
    when: plane => plane.hydStandbyRuns > 2.5 && !on(plane.hydStandbyFail) },
  { words: "HYD STBY PMP MAN", held: "", page: 402,
    when: plane => told(plane) ? Math.round(plane.hydStandbyRuns) === 2
      : plane.hydStandby === 2 || plane.hydValve === 2 },
  { words: "HYD STBY PMP OFF", held: "1", page: 402,
    when: plane => told(plane) ? on(plane.hydStandbyOff) : plane.hydStandby === 0 },
];
