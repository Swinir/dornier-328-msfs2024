/** The amber messages whose condition the simulator can tell. `held` and `page` are from the message tables of AOM
 * volume 2; what a stopped engine or a dead bus keeps away stands in holds.ts. Where the page gives no value or our
 * model has no such part, "estimate" says so. */
import { TANK_HEAT } from "../kit/fuel.ts";
import { BOLT, failed } from "../kit/limiter.ts";
import { LOW_FEED } from "./engine.ts";
import { ALTERNATING, DIRECT } from "./holds.ts";
import { HYDRAULIC_CAUTIONS } from "./hydraulics.ts";
import { on, type Message } from "./message.ts";
import { AIR_CAUTIONS } from "./messages_air.ts";
import { APU_CAUTIONS } from "./messages_apu.ts";
import { AVIONICS_CAUTIONS } from "./messages_avionics.ts";
import { CONTROLS_CAUTIONS } from "./messages_controls.ts";
import { SMOKE_CAUTIONS } from "./messages_smoke.ts";
import { type Plane, RUNS } from "./plane.ts";
import type { Side } from "./sources.ts";

const running = (one: Side) => one.nh >= RUNS;
const flap = (plane: Plane) => Math.max(plane.flapLeft, plane.flapRight);
/** Degrees Celsius that the fuel may have behind the heaters (page 373). */
const FEED_HEAT = { low: 3, high: 58 } as const;
type Ends = { readonly low: number; readonly high: number };
const beyond = (value: number, { low, high }: Ends) => value < low || value > high;
const limiter = ({ limiter: { text, colour } }: Plane, words: string) => colour === "amber" && text === words;
/** One message for both sides. */
const either = (test: (one: Side) => boolean) =>
  (_plane: Plane, one: Side, other: Side) => test(one) || test(other);

export const CAUTIONS: readonly Message[] = [
  // engines and propellers
  { words: "# ENGINE FAIL", each: "LR", held: "", page: 657, when: (plane, _one, _other, i) => plane.failed[i] },
  { words: "# PROP LOW PITCH", each: "LR", held: "", page: 980,            // flight idle is 15.5 degrees; estimate
    when: (plane, one) => !on(plane.ground) && one.np > 20 && one.blade < 14 },
  { words: "# ENG ECU FAIL", each: "LR", held: "1", page: 657,             // the button on MAN too: estimate
    when: (_plane, one) => on(one.ecuManual) || on(one.ecuFail) },
  { words: "# PROP OIL PRSS", each: "LR", held: "2", page: 980,
    when: (_plane, one) => on(one.propOilLow) },
  { words: "AUTOFEATHER BUTTON", held: "1", page: 980,
    when: plane => on(plane.wrongFeather) || plane.height < 1000 && !on(plane.autofeatherButton) },
  // our flight guidance, PDF pages 153 and 648
  { words: "FGC FAIL", held: "123", page: 153, when: plane => on(plane.guidanceFail) },
  { words: "FGC DATA FAIL", held: "23", page: 153, when: plane => on(plane.dataFail) },
  { words: "FGC HDG HLD OFF", held: "2", page: 153, when: plane => on(plane.headingOff) },
  { words: "FGC LAT MODE OFF", held: "2", page: 153, when: plane => on(plane.lateralOff) },
  { words: "FGC VERT MODE OFF", held: "2", page: 153, when: plane => on(plane.verticalOff) },
  { words: "YD OFF", held: "2", page: 153, when: plane => on(plane.yawOff) },
  { words: "EL TRIM FAIL", held: "2", page: 153, when: plane => on(plane.trimFail) },
  { words: "EL MISTRIM NOSE UP", held: "2", page: 153, when: plane => plane.pitchMistrim > 0.5 },
  { words: "EL MISTRIM NOSE DN", held: "2", page: 153, when: plane => plane.pitchMistrim < -0.5 },
  { words: "AIL MISTRIM", held: "", page: 648, when: plane => Math.abs(plane.rollMistrim) > 0.5 },
  { words: "ELEV DISC LOAD HI", held: "23", page: 153, when: plane => on(plane.loadHigh) },
  { words: "AP/YD OFF-FD FAIL", held: "", page: 155, when: plane => on(plane.allGone) },
  // take-off configuration, PDF page 682: judged by the systems (systems/core/src/warnings/configuration.rs)
  { words: "FLAPS", held: "23", page: 328, when: plane => on(plane.wrongFlaps) },
  { words: "ELEV TRIM", held: "23", page: 652, when: plane => on(plane.wrongTrim) },
  { words: "PROP SPEED", held: "23", page: 657, when: plane => on(plane.wrongProps) },
  { words: "P-BRK ON", held: "23", page: 708, when: plane => on(plane.wrongBrake) },
  // flight controls
  { words: "FLAP OVERSPEED", held: "", page: 328,
    when: plane => plane.speed > (flap(plane) > 21 ? 160 : flap(plane) > 13 ? 180 : flap(plane) > 1 ? 200 : 999) },
  { words: "RUDDER LIMITED", held: "", page: 329, when: plane => limiter(plane, "RUDDER LIMITED") },
  // with the button pressed out too
  { words: "RUDDER NOT LIMITED", held: "23", page: 330,
    when: plane => limiter(plane, "RUDDER NOT LIMITED") || on(plane.rudderFree) && plane.speed > BOLT.in },
  { words: "RUDDER LIMIT FAIL", held: "", page: 652, when: plane => limiter(plane, "RUDDER LIMIT FAIL") },
  // fuel: most of it is judged by our fuel system, its waiting times too (systems/core/src/fuel/signals.rs)
  { words: "# FUEL LEVEL LOW", each: "LR", held: "123", page: 375, when: (_plane, one) => on(one.fuelLow) },
  { words: "# FUEL LOW FAIL", each: "LR", held: "123", page: 375, when: (_plane, one) => on(one.lowFail) },
  { words: "# FEED TANK LOW", each: "LR", held: "23", page: 374, when: (_plane, one) => one.feeder < LOW_FEED },
  { words: "# FUEL QTY FAIL", each: "LR", held: "123", page: 375, when: (_plane, one) => on(one.fuelFail) },
  { words: "# FUEL CONTAMIN", each: "LR", held: "123", page: 374, when: (_plane, one) => on(one.dirty) },
  { words: "# FUEL PRSS LOW", each: "LR", held: "1", page: 375,            // not with the lever on FUEL OFF: estimate
    when: (_plane, one) => one.feed < 5 && one.condition >= 10 },
  { words: "# FUEL SOV CLSD", each: "LR", held: "12", page: 376, wait: 5,
    when: (_plane, one) => !on(one.valve) },
  { words: "# FUEL SOV FAIL", each: "LR", held: "12", page: 376, when: (_plane, one) => on(one.valveFail) },
  { words: "# FUEL TRANSFER", each: "LR", held: "2", page: 376, when: (_plane, one) => on(one.transfer) },
  { words: "FUEL ASYM", held: "23", page: 373, when: (_plane, one, other) => Math.abs(one.fuel - other.fuel) > 210 },
  { words: "FUEL JETPMP FAIL", held: "123", page: 373, when: either(one => on(one.jetFail)) },
  { words: "FUEL JETPMP ON", held: "23", page: 373, 
    when: either(one => on(one.jetAcross) || on(one.jetStays)) },
  { words: "FUEL ELPMP FAIL", held: "23", page: 373, when: either(one => on(one.pumpFail)) },
  { words: "FUEL ELPMP ON", held: "23", page: 373, 
    when: either(one => on(one.pumpAcross) || on(one.pumpStays)) },
  { words: "FUEL XFEED PMP", held: "23", page: 374, when: either(one => on(one.jetAcross) || on(one.pumpAcross)) },
  { words: "FUEL XFEED FAIL", held: "2", page: 374, when: plane => on(plane.crossFail) },
  { words: "FUEL TANK TEMP", held: "23", page: 374, when: either(one => beyond(one.tankHeat, TANK_HEAT)) },
  { words: "FUEL FEED TEMP", held: "23", page: 373,                        // behind a cold heater no news: estimate
    when: either(one => running(one) && beyond(one.feedHeat, FEED_HEAT)) },
  { words: "FUEL FILT BYPASS", held: "23", page: 373, when: either(one => on(one.filter) || on(one.lpFilter)) },
  { words: "FUEL CONN VLV OPEN", held: "23", page: 373, when: plane => on(plane.connected) },
  // electrics
  { words: "# DC GEN FAIL", each: "LR", held: "123", page: 240,
    when: (_plane, one) => on(one.generatorFail) },
  { words: "# DC GEN OVHT", each: "LR", held: "23", page: 241, when: (_plane, one) => on(one.generatorHot) },
  { words: "# ALT FAIL", each: "LR", held: "123", page: 240, when: (_plane, one) => on(one.alternatorFail) },
  { words: "# AC VOLT FAIL", each: "LR", held: "23", page: 240, when: (_plane, one) => one.phaseVolts < ALTERNATING },
  { words: "BATT # FAIL", each: "12", held: "23", page: 239, when: (_plane, one) => on(one.batteryFail) },
  { words: "DC BUS # FAIL", each: "12", held: "12", page: 239, when: (_plane, one) => one.busVolts < DIRECT },
  { words: "ESS BUS FAIL", held: "12", page: 239, when: plane => plane.essentialVolts < DIRECT },
  { words: "INV # FAIL", each: "12", held: "12", page: 239, when: (_plane, one) => !on(one.inverter) },
  { words: "INV BUS # FAIL", each: "12", held: "12", page: 240,
    when: (_plane, one) => one.inverterVolts < ALTERNATING },
  { words: "NON-ESS # FAIL", each: "12", held: "12", page: 241, when: (_plane, one) => one.extraVolts < DIRECT },
  // its self test shows it too, page 897; when it is held back is an estimate
  { words: "GPWS FAIL", held: "23", page: 656, when: plane => on(plane.groundFail) },
  ...APU_CAUTIONS,
  ...HYDRAULIC_CAUTIONS,
  ...AIR_CAUTIONS,
  ...AVIONICS_CAUTIONS,
  ...SMOKE_CAUTIONS,
  ...CONTROLS_CAUTIONS,
  // a broken switch; an open door lights DOORS on the red panel, in flight too
  { words: "DOOR SWITCH FAIL", held: "123", page: 77, when: plane => failed(plane.doorSwitch) },
];
