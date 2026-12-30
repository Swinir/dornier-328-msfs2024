/** The amber messages whose condition the simulator can tell. `held` and `page` are from the message tables of AOM
 * volume 2; the engine-off rules of pages 86 to 88 are part of the conditions. Where the page gives no value or our
 * model has no such part, "estimate" says so. */
import { LOW_FEED, LOW_FUEL } from "./engine.ts";
import { on, type Message } from "./message.ts";
import { type Plane, RUNS } from "./plane.ts";
import type { Side } from "./sources.ts";

const running = (one: Side) => one.nh >= RUNS;
/** The alternators and the hydraulic pump hang on the propeller's gearbox. */
const turning = (one: Side) => one.np >= RUNS;
/** Bleed air for the de-icing boots: the engine gives it and neither button shuts it off. */
const iceAir = (one: Side) => running(one) && on(one.bleed) && !on(one.iceBleedOff);
const deicing = (plane: Plane) => plane.iceCycle !== 1 || on(plane.iceSingle);
/** In flight a stopped engine's generator, valves and pumps are no news any more. */
const news = (plane: Plane, one: Side) => on(plane.ground) || running(one);
/** Volts under which a bus of direct or of alternating current has failed, PDF pages 239 to 241. */
const DIRECT = 18, ALTERNATING = 98;
const flap = (plane: Plane) => Math.max(plane.flapLeft, plane.flapRight);
/** The side that the fuel goes to while the cross-feed is open: 0 LH feeds the right engine (page 374). */
const fedAcross = (plane: Plane, index: number) => plane.crossFeed === (index ? 0 : 2);

export const CAUTIONS: readonly Message[] = [
  // engines and propellers
  { words: "# ENGINE FAIL", each: "LR", held: "", page: 657, when: (plane, _one, _other, i) => plane.failed[i] },
  { words: "# PROP LOW PITCH", each: "LR", held: "", page: 980,            // flight idle is 15.5 degrees; estimate
    when: (plane, one) => !on(plane.ground) && one.np > 20 && one.blade < 14 },
  { words: "# ENG ECU FAIL", each: "LR", held: "1", page: 657,             // the button on MAN too: estimate
    when: (plane, one) => (on(one.ecuManual) || on(one.ecuFail)) && news(plane, one) },
  { words: "# PROP OIL PRSS", each: "LR", held: "2", page: 980,
    when: (plane, one) => on(one.propOilLow) && news(plane, one) },
  { words: "AUTOFEATHER BUTTON", held: "1", page: 980,
    when: (plane, one, other) => plane.height < 1000 && !on(plane.autofeatherButton) && turning(one) && turning(other) },
  // take-off configuration, PDF page 682
  { words: "FLAPS", held: "23", page: 328,                                 // 12 or 20 degrees are for take-off
    when: plane => plane.leaving && (flap(plane) < 11 || flap(plane) > 21) },
  { words: "ELEV TRIM", held: "23", page: 652,                             // the green band of page 644
    when: plane => plane.leaving && (plane.elevatorTrim < 4.5 || plane.elevatorTrim > 10.5) },
  { words: "PROP SPEED", held: "23", page: 657,                            // condition levers not at MAX: estimate
    when: (plane, one, other) => plane.leaving && Math.min(one.condition, other.condition) < 95 },
  { words: "P-BRK ON", held: "23", page: 708, when: plane => plane.leaving && on(plane.parkingBrake) },
  // flight controls
  { words: "FLAP ASYM", held: "12", page: 327, when: plane => Math.abs(plane.flapLeft - plane.flapRight) > 3 },
  { words: "FLAP OVERSPEED", held: "", page: 328,
    when: plane => plane.speed > (flap(plane) > 21 ? 160 : flap(plane) > 13 ? 180 : flap(plane) > 1 ? 200 : 999) },
  { words: "RUDDER NOT LIMITED", held: "23", page: 330, when: plane => plane.speed > 160 && on(plane.rudderFree) },
  // fuel
  { words: "# FUEL LEVEL LOW", each: "LR", held: "123", page: 375, wait: 10,
    when: (_plane, one) => one.fuel < LOW_FUEL },
  { words: "# FEED TANK LOW", each: "LR", held: "23", page: 374,           // no feeder tank of its own: estimate
    when: (_plane, one) => one.fuel < LOW_FEED },
  { words: "# FUEL PRSS LOW", each: "LR", held: "1", page: 375,            // nothing burns: guards a missing value
    when: (plane, one) => one.feed < 5 && !on(one.burning) && one.condition >= 10 && news(plane, one) },
  { words: "# FUEL SOV CLSD", each: "LR", held: "12", page: 376, wait: 5,
    when: (plane, one) => !on(one.valve) && news(plane, one) },
  { words: "FUEL ASYM", held: "23", page: 373, when: (_plane, one, other) => Math.abs(one.fuel - other.fuel) > 210 },
  { words: "FUEL JETPMP FAIL", held: "123", page: 373,                     // its fuel comes from the engine: estimate
    when: (plane, one, other) => !plane.stopped && [one, other].some(it => !running(it) && !on(it.jetPumpOff)) },
  { words: "FUEL JETPMP ON", held: "23", page: 373,
    when: (plane, one, other) => [one, other].some((it, i) =>
      fedAcross(plane, i) && running(it) && !on(it.jetPumpOff)) },
  { words: "FUEL ELPMP ON", held: "23", page: 373,
    when: (plane, one, other) => [one, other].some((it, i) => fedAcross(plane, i) && on(it.pump)) },
  // electrics
  { words: "# DC GEN FAIL", each: "LR", held: "123", page: 240,
    when: (plane, one) => on(one.generatorFail) && news(plane, one) },
  { words: "# ALT FAIL", each: "LR", held: "123", page: 240,
    when: (plane, one) => on(one.alternatorFail) && (on(plane.ground) || turning(one)) },
  { words: "# AC VOLT FAIL", each: "LR", held: "23", page: 240, when: (_plane, one) => one.phaseVolts < ALTERNATING },
  { words: "BATT # FAIL", each: "12", held: "23", page: 239, when: (_plane, one) => on(one.batteryFail) },
  { words: "DC BUS # FAIL", each: "12", held: "12", page: 239, when: (_plane, one) => one.busVolts < DIRECT },
  { words: "ESS BUS FAIL", held: "12", page: 239, when: plane => plane.essentialVolts < DIRECT },
  { words: "INV # FAIL", each: "12", held: "12", page: 239, when: (_plane, one) => !on(one.inverter) },
  { words: "INV BUS # FAIL", each: "12", held: "12", page: 240,
    when: (_plane, one) => one.inverterVolts < ALTERNATING },
  { words: "NON-ESS # FAIL", each: "12", held: "12", page: 241,
    when: (plane, one) => one.extraVolts < DIRECT && (running(one) || !on(plane.ground)) },
  { words: "APU GEN FAIL", held: "123", page: 657,                         // phases: as the other generators
    when: plane => on(plane.apuGenerator) && !on(plane.apuGenerating) && plane.apuSpeed > 95 },
  // hydraulics: no such system in the model, so its pumps are told from their power and switches (estimate)
  { words: "HYD MAIN PRSS LOW", held: "12", page: 400, wait: 5,
    when: (plane, one, other) => plane.hydStandby === 0
      && (on(plane.hydMainOff) || Math.max(one.phaseVolts, other.phaseVolts) < ALTERNATING) },
  { words: "HYD PRIO VLV CLSD", held: "2", page: 401, when: plane => plane.hydValve === 2 },
  // ice protection
  { words: "AIRFOIL DEICE FAIL", held: "12", page: 429,
    when: (plane, one, other) => deicing(plane) && !iceAir(one) && !iceAir(other) },
  { words: "# DEICE PRSS LOW", each: "LR", held: "23", page: 430,
    when: (plane, one) => deicing(plane) && !iceAir(one) && !plane.stopped },
  { words: "# ENG DEICE FAIL", each: "LR", held: "12", page: 430,
    when: (plane, one) => on(one.intake) && !iceAir(one) && news(plane, one) },
  { words: "# PROP HEAT", each: "LR", held: "123", page: 430,
    when: (plane, one) => one.propHeat !== 1 && one.np < 46 || one.propHeat === 0 && plane.outside > 10 },
  { words: "PITOT # HEAT FAIL", each: "12", held: "12", page: 430, when: (_plane, one) => !on(one.pitot) },
  { words: "PITOT S HEAT FAIL", held: "12", page: 430, when: plane => !on(plane.standbyPitot) },
  { words: "PITOT HEAT OFF", held: "1", page: 430,
    when: (plane, one, other) => !plane.stopped && [one.pitot, other.pitot, plane.standbyPitot].some(it => !on(it)) },
  // cabin and doors
  { words: "CAB DIFF PRSS", held: "23", page: 122,
    when: plane => on(plane.ground) ? plane.cabinPressure > 0.725
      : plane.cabinPressure > 6.9 || plane.cabinPressure < -0.2 },
  { words: "DOOR SWITCH FAIL", held: "", page: 77,                         // open doors light the red panel instead
    when: plane => !on(plane.ground) && Math.max(plane.door0, plane.door1, plane.door2) > 1 },
];
