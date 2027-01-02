/** Made-up values for tests and pictures. */
import { HEALTHY, SILENT } from "../kit/hydraulics.ts";
import { SILENT_EACH, SILENT_ONE } from "../kit/air.ts";
import { LIMITING } from "../kit/limiter.ts";
import { SIGNALLED } from "../kit/trim.ts";
import { NO_REDS } from "./calls.ts";
import { NO_APU } from "./messages_apu.ts";
import { WHOLE } from "./messages_avionics.ts";
import { CONTROLLED } from "./messages_controls.ts";
import { NO_SMOKE } from "./messages_smoke.ts";
import { both, type Seen, type Side, type Whole } from "./sources.ts";

const RUNNING: Side = {
  tq: 82.3, np: 80.8, itt: 680, nh: 95.5, oilHeat: 82, oilPress: 60, flow: 727, fuel: 1873,
  feeder: 187, fuelShown: 0, fuelFail: 0, dirty: 0,
  fuelInexact: 0, fuelLow: 0, lowFail: 0, valveFail: 0, pumpFail: 0, pumpAcross: 0, jetFail: 0, jetAcross: 0,
  pumpStays: 0, jetStays: 0,
  transfer: 0, filter: 0, lpFilter: 0, tankHeat: -10, feedHeat: 30, feed: 20, blade: 35,
  sync: 1, igniting: 0, burning: 1, valve: 1, power: 78, pitot: 1, generatorFail: 0, generatorHot: 0,
  intake: 0, bleed: 1, pump: 0, condition: 76.7, alternatorFail: 0, alternatorOff: 0,
  batteryFail: 0, inverter: 1, busVolts: 28, extraVolts: 28, phaseVolts: 115, inverterVolts: 115,
  ...SILENT_EACH, packOff: 0, iceBleedOff: 0, horns: 0, propHeat: 1, ecuManual: 0, ecuFail: 0, propOilLow: 0,
};
const STOPPED: Partial<Side> = {
  tq: 0, np: 0, itt: 22, nh: 0, oilHeat: 21, oilPress: 0, flow: 0, feed: 0, jetFail: 1, tankHeat: 18,
  feedHeat: 18, blade: 77, sync: 0, burning: 0, valve: 0,
  power: 0, generatorFail: 1, alternatorFail: 1, busVolts: 24.4, extraVolts: 0, phaseVolts: 0, pitot: 0, condition: 0,
};
const CRUISE: Whole = {
  ...SILENT, brake1: 20, brake2: 20,
  ...SILENT_ONE,
  key0: 0, key1: 0, key2: 0, key3: 0, key4: 0, key5: 0, knob: 50, around: 0, acknowledged: 0,
  ground: 0, speed: 215, height: 9000, altitude: 20000, outside: -24, cabinAltitude: 2000, cabinRate: 0,
  cabinPressure: 6.6, cabinKnob: 50, ...SIGNALLED, aileronTrim: 0, rudderTrim: 8, elevatorTrim: 17, flapLeft: 0,
  flapRight: 0, flapLever: 0, gearLeft: 0, gearNose: 0, gearRight: 0, parkingBrake: 0, skidOff: 0, ice: 0, standbyPitot: 1,
  essentialVolts: 28, autofeather: 0, autofeatherButton: 1, autopilot: 1, yawDamper: 1,
  director: 1, guidanceFail: 0, tooFast: 0, powerMisfit: 0, servosOff: 0,
  dataFail: 0, headingOff: 0, lateralOff: 0, verticalOff: 0, yawOff: 0, trimFail: 0, loadHigh: 0, allGone: 0,
  invalid: 0, oneAttitude: 0, oneAirData: 0, selfTest: 0, wrongSource: 0, pitchMistrim: 0, rollMistrim: 0, ...NO_APU,
  door0: 0, door1: 0, door2: 0, beacon: 0, steeringOff: 0, ...CONTROLLED, ...LIMITING, doorSwitch: 0, crossFeed: 0,
  takeoffPhase: 0, wrongFlaps: 0, wrongTrim: 0, wrongProps: 0, wrongBrake: 0, wrongFeather: 0,
  crossFail: 0, connected: 0,
  hydMainOff: 0, hydStandby: 1, hydValve: 1, iceCycle: 1, iceSingle: 0, iceTest: 0, cabinManual: 0,
  crossBleed: 0, oxygenOff: 0, groundFail: 0, test1: 0, test2: 0, ...NO_SMOKE,
  ...NO_REDS, uninhibited: 0, maintained: 0, ...WHOLE,
};
const GROUND: Partial<Whole> = {
  ground: 1, speed: 0, height: 0, altitude: 350, outside: 18, cabinAltitude: 350, cabinPressure: 0, rudderTrim: 0,
  elevatorTrim: 25, gearLeft: 100, gearNose: 100, gearRight: 100, autopilot: 0, yawDamper: 0, director: 0,
};

export const SAMPLES: Readonly<Record<string, Seen>> = {
  /** High up and without any trouble. */
  cruise: { ...both(RUNNING, { itt: 675, nh: 95.4, fuel: 1852 }), ...CRUISE },
  /** Parked on the batteries. */
  ground: { ...both({ ...RUNNING, ...STOPPED }), ...CRUISE, ...GROUND, parkingBrake: 1, standbyPitot: 0 },
  /** Lined up for take-off, with T/O pressed on the menu. */
  takeoff: {
    ...both({ ...RUNNING, tq: 99.2, np: 99.9, itt: 742, nh: 98.6, flow: 1180, power: 95, condition: 100, sync: 0 }),
    ...CRUISE, ...GROUND, key1: 1, speed: 40, flapLeft: 12, flapRight: 12, flapLever: 1, elevatorTrim: 48,
    autofeather: 1,
  },
  /** The right engine has lost its oil and much else is wrong. */
  trouble: {
    ...both({ ...RUNNING, tq: 104.6, itt: 812, nh: 99.1, fuel: 160, feeder: 160, fuelLow: 1, propHeat: 0, sync: 0 }, {
      ...STOPPED, np: 38.5, itt: 310, nh: 24.8, oilHeat: 119, oilPress: 12, fuel: 960, feeder: 187, fuelLow: 0,
      condition: 76.7, blade: 60, valve: 1, propHeat: 0, intake: 1, pitot: 0,
    }), ...CRUISE,
    altitude: 9000, height: 7000, speed: 188, outside: -12, cabinAltitude: 5400, cabinRate: 450, ice: 4, iceCycle: 0,
    aileronTrim: -30, rudderTrim: 45, elevatorTrim: 33, flapLeft: 9, flapRight: 9, flapLever: 1, crossFeed: 1,
    hydStandby: 2, hydValve: 2, steeringOff: 1, oxygenOff: 1, sourceSg: 0, cabinManual: 1, autopilot: 0,
    rudderFree: 1, skidOff: 1,
  },
  /** The main hydraulic system has lost its oil. */
  leak: {
    ...both(RUNNING), ...CRUISE, ...HEALTHY, hydPsi: 2880, hydStandbyRuns: 3, hydMainRuns: 1, hydQtyLow: 1,
    hydRollOnly: 1, hydAccuLow: 1,
  },
  /** The avionics: the left engine's channels disagree, the right one's data are gone, and much else is broken. */
  avionics: {
    ...both(RUNNING), ...CRUISE, engineApartFail1: 1, fuelApartFail1: 1, dauAFail2: 1, dauBFail2: 1, adcFail1: 1,
    ahrsMainFed1: 0, radarFail2: 1, controlFail2: 1, reversionFail: 1,
  },
  /** Both data acquisition units give nothing. */
  blind: { ...both(RUNNING), ...CRUISE, dauAFed1: 0, dauAFed2: 0 },
  /** The symbol generator that draws this screen has failed. */
  crossed: { ...both(RUNNING), ...CRUISE, sgFail1: 1 },
};
