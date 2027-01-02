/** Made-up values for tests and pictures: a cruise with a flight plan, a localizer approach, the ramp, and faults. The
 * waypoints and the flight are invented. */
import { HEALTHY, SILENT } from "../kit/hydraulics.ts";
import { HEALTHY_ONE, HEALTHY_PAIRS, SILENT_ONE, SILENT_PAIRS } from "../kit/air.ts";
import { LIMITING } from "../kit/limiter.ts";
import { SIGNALLED } from "../kit/trim.ts";
import { ALONE } from "../kit/traffic.ts";
import { NO_REDS } from "../eicas/calls.ts";
import { WHOLE } from "./sensed.ts";
import type { Now } from "./sources.ts";

/** Both of a pair, for the values that are alike. */
const twice = <K extends string>(key: K, left: number, right = left) =>
  ({ [key + 1]: left, [key + 2]: right }) as { [P in `${K}${1 | 2}`]: number };

const FLOWN = {
  lat: 47.9, lon: 9.4, heading: 312, trueHeading: 315, track: 318, groundSpeed: 286, ias: 205, tas: 298, windFrom: 235,
  wind: 34, outside: -21, altitude: 21000, vertical: 0, ground: 0, flight: "DO328", tail: "DO328", selHeading: 335,
  selAltitude: 25000, ...WHOLE, failHeading: 0, failNav: 0,
  wxrState: 3, wxrMode: 0, wxrRange: 50, wxrTilt: 0, wxrGain: -1, wxrSector: 0, wxrTarget: 0, wxrReact: 1,
};
const LEGS = {
  route: [
    { ident: "KELMO", lat: 47.7, lon: 9.72 }, { ident: "ALBEN", lat: 48.12, lon: 9.02, feet: 21000, limit: "at" as const },
    { ident: "RIVOX", lat: 48.36, lon: 8.96, feet: 24000, limit: "above" as const }, { ident: "TANUS", lat: 48.52, lon: 8.3, feet: 12000, limit: "below" as const },
    { ident: "OSTIR", lat: 48.95, lon: 8.12 }, { ident: "BEVAN", lat: 49.32, lon: 7.4 },
  ],
  handed: 0, toc: 0, tod: 0, wpIndex: 1, wpId: "ALBEN", wpLat: 48.12, wpLon: 9.02, wpAltitude: 21000, wpDistance: 20.2, wpTime: 254, wpTrack: 309,
  wpBearing: 308, wpCross: 0.3, gpsCdi: -12, gpsGsi: 0, gpsApproach: 0, gps: 1,
};
const TUNED = {
  ...twice("has", 1), ...twice("loc", 0), ...twice("slope", 0), ...twice("cdi", 20, -35), ...twice("gsi", 0),
  ...twice("obs", 290, 25), ...twice("to", 1), ...twice("hasDme", 1), ...twice("dme", 31.4, 18.2),
  ident1: "XAM", ident2: "ZUL", ...twice("frequency", 113.4, 116.05), ...twice("radial", 104, 236),
  ...twice("adf", 20), ...twice("adfSignal", 0.6, 0),
};
const ENGINES = {
  ...twice("tq", 82.2, 82.5), ...twice("np", 80.7), ...twice("itt", 641, 640), ...twice("nh", 95.1, 95.4),
  ...twice("oilHeat", 80), ...twice("oilPress", 60, 61), ...twice("igniting", 0), ...twice("burning", 1),
  ...twice("blade", 38), ...twice("flow", 770, 775), ...twice("used", 279, 280), ...twice("valve", 1),
  ...twice("feed", 20), ...twice("fuel", 880, 905), ...twice("fuelShown", 0), ...twice("inner", 162, 187),
  ...twice("outer", 633), ...twice("feeder", 85), ...twice("fuelInexact", 0), ...twice("fuelLow", 0),
  ...twice("filter", 0), ...twice("lpFilter", 0), ...twice("valveFail", 0), ...twice("pump", 0), ...twice("pumpFail", 0),
  ...twice("pumpAcross", 0), ...twice("jetFail", 0), ...twice("jetAcross", 0), ...twice("tankHeat", -10),
  ...twice("feedHeat", 30), crossOpen: 0, crossFail: 0, chosen: 0, ...twice("jetOff", 0), crossFeed: 1, apu: 0, apuState: 0,
  apuSpeed: 0, apuHeat: 0, apuFlow: 0, apuFail: 0, apuTrip: 0, apuAmps: 0, apuOnline: 0, apuGenFail: 0, apuGenHot: 0, apuAir: 0,
  apuAirValve: 0, apuLeak: 0, ...twice("transfer", 0), exceedSwitch: 1, time: 59460, day: 31, month: 12, year: 2026,
  rating: 0, torqueAsked: 0,
  ...twice("usedFrom", 0), ...twice("counted", 0), calculated: 0,
};
const POWER = {
  ...twice("genFail", 0), ...twice("genHot", 0), ...twice("amps", 200, 190), ...twice("battery", 1), ...twice("batFail", 0),
  ...twice("main", 28.3), ...twice("bus", 28.2), ...twice("extra", 28.2), essential: 28.2, hydraulicBus: 28.1, external: 0, externalAc: 0, dcTie: 0,
  ...twice("alternator", 1), ...twice("altFail", 0), acTie: 0, ...twice("phase", 115), ...twice("inverter", 1), ...twice("high", 115),
  ...twice("low", 26), truSwitch: 1, tru: 0,
};
const SYSTEMS = {
  ...SILENT, ...SILENT_ONE, ...SILENT_PAIRS,
  elevator: 8, ...twice("aileron", 12, 12), rudder: -4, aileronTrim: 5, rudderTrim: -10, elevatorTrim: 15, ...SIGNALLED,
  aileronsParted: 0, elevatorsParted: 0, ...twice("aileronUp", 0), ...twice("elevatorUp", 0), ...twice("tab", 0),
  tabsApart: 0, trimFast: 0, trimSlow: 0,
  ...twice("flap", 0), lever: 0, ...LIMITING,
  ...twice("brake", 40, 42), parking: 0, skidOff: 0, steeringOff: 0, mainOff: 0, standby: 1, priority: 1,
  ...twice("bleed", 1), ...twice("packOff", 0), crossBleed: 0, cabinManual: 0, cockpitManual: 0, cabinKnob: 50,
  cockpitKnob: 45, high: 0, cabinAltitude: 5200, cabinRate: 0, cabinPressure: 6.2, pressureManual: 0, oxygenOff: 0,
  masks: 0, ice: 0, iceTest: 0, ...twice("intake", 0), ...twice("screenOff", 0), ...twice("propHeat", 1),
  ...twice("bootsOff", 0), ...twice("horns", 0), iceCycle: 1, iceSingle: 0, door0: 0, door1: 0, door2: 0,
  ...twice("exit", 0), doorSwitch: 0, trimMotor: 0,
};
const PRESSED = {
  key0: 0, key1: 0, key2: 0, key3: 0, key4: 0, key5: 0, knob: 0, alert: 0, bearing1: 0, bearing2: 0, takeover: 0, vlKey: 0,
  fmsKey: 0, cross: 0, directorOff: 0, ...NO_REDS, call: 0, second1: 0, second2: 0, second3: 0, uninhibited: 0,
  ...ALONE, trafficState: 2, trueAltitude: 21300, pressureAltitude: 21000, trafficView: 0, trafficLevels: 0,
};

const cruise: Now = { ...FLOWN, ...LEGS, ...TUNED, ...ENGINES, ...POWER, ...SYSTEMS, ...PRESSED };
export const SAMPLES = {
  map: cruise,
  /** Air data and attitude 1 have failed, one symbol generator draws both sides, and no systems' data arrive. */
  units: { ...cruise, adcFail1: 1, adcFail2: 1, ahrsFail1: 1, ahrsFail2: 1, dauAFail1: 1, dauAFail2: 1, sourceSg: 2 },
  /** The symbol generators of both sides are gone. */
  crossed: { ...cruise, sgFail1: 1, iacFed2: 0 },
  approach: {
    ...cruise, heading: 58, trueHeading: 61, track: 61, groundSpeed: 128, ias: 125, tas: 131, wind: 14, windFrom: 110,
    outside: 9, altitude: 3400, vertical: -650, selHeading: 60, selAltitude: 5000, gps: 0, ...twice("loc", 1),
    ...twice("slope", 1), ...twice("obs", 61), ident1: "IXA", ident2: "IXA", ...twice("dme", 6.8),
    ...twice("frequency", 110.3), ...twice("gsi", -20), ...twice("flap", 20), lever: 2, ...twice("tq", 34, 35),
    ...twice("np", 100), elevator: 35, ...twice("aileron", -55), rudder: -30, cabinAltitude: 1700, cabinRate: -300,
    cabinPressure: 1.1, ice: 4, ...twice("intake", 1),
    ...twice("propHeat", 2), iceCycle: 2, ...twice("horns", 1), ...twice("pump", 1),
  },
  ground: {
    ...cruise, route: [], wpId: "", wpDistance: 0, wpTime: 0, wpAltitude: 0, groundSpeed: 0, ias: 0, tas: 0, wind: 4,
    outside: 18, altitude: 1370, selAltitude: 5000, selHeading: 312, vertical: 0, ground: 1, parking: 1,
    ...twice("has", 0), ...twice("hasDme", 0), ...twice("adfSignal", 0), ...twice("tq", 0), ...twice("np", 0),
    ...twice("nh", 0), ...twice("itt", 18), ...twice("oilHeat", 18), ...twice("oilPress", 0), ...twice("burning", 0),
    ...twice("blade", 80), ...twice("flow", 0), ...twice("used", 0), ...twice("valve", 0), ...twice("feed", 0),
    ...twice("pump", 1), ...twice("jetFail", 1), ...twice("tankHeat", 18), ...twice("feedHeat", 18), chosen: 1800,
    ...twice("amps", 0), ...twice("main", 24.4), ...twice("bus", 24.3), ...twice("extra", 0), essential: 24.3, hydraulicBus: 24.2,
    dcTie: 1,
    ...twice("alternator", 0), ...twice("phase", 0), ...twice("inverter", 1, 0), ...twice("bleed", 0),
    ...twice("packOff", 1), cabinAltitude: 1370, cabinPressure: 0, elevator: 0, ...twice("aileron", 0), rudder: 0,
    ...twice("brake", 180, 260), standby: 0, door0: 100, door1: 100, exit2: 1,
  },
  /** A threat ahead, one to look out for beyond the edge, and two that only fly there. TCAS ALERT is pressed. */
  traffic: {
    ...cruise, alert: 1, otherLat1: 47.945, otherLon1: 9.33, otherAlt1: 21900, otherSeen1: 4, otherLat2: 48.03, otherLon2: 9.62,
    otherAlt2: 20900, otherSeen2: 23, otherLat3: 47.93, otherLon3: 9.42, otherAlt3: 20500, otherSeen3: 12,
    otherLat4: 47.915, otherLon4: 9.31, otherAlt4: 23000, otherSeen4: 1,
  },
  /** The auxiliary power unit gives power and air. */
  apu: { ...cruise, apu: 1, apuState: 2, apuSpeed: 100, apuHeat: 560, apuFlow: 118, apuAmps: 210, apuOnline: 1, apuAir: 1,
    apuAirValve: 1 },
  /** The main hydraulic system has lost its oil, and the hand pump's cover is open. */
  leak: {
    ...cruise, ...HEALTHY, hydPsi: 2880, hydBrakePsi: 1790, hydStandbyRuns: 3, hydRollOnly: 1, hydQtyLow: 1,
    hydAccuLow: 1, hydCover: 1, hydProxi: 1, levelSwitch: 1, spoiler1: 60, steeringFail: 1, flapFail: 1,
    // the magenta line up, a hot one that cools, a dead probe and a cold one
    brakeHeat1: 95, brakeTrend1: 60, brakeHeat2: 160, brakeTrend2: -40, brakeDead3: 1,
  },
  faults: {
    ...cruise, failHeading: 1, wpId: "", route: [], ...twice("genFail", 0, 1), ...twice("amps", 420, 0),
    ...twice("burning", 1, 0), ...twice("nh", 95, 8), ...twice("oilPress", 58, 6), ...twice("tq", 104, 0),
    ...twice("np", 100, 4), ...twice("itt", 812, 120), ...twice("feed", 28, 0), ...twice("valve", 1, 0),
    ...twice("flow", 890, 0), ...twice("fuel", 60, 640),
    ...twice("feeder", 60, 85), ...twice("outer", 0, 555), ...twice("inner", 0), ...twice("fuelLow", 1, 0),
    ...twice("pump", 0, 1), ...twice("jetFail", 0, 1), crossOpen: 1, dcTie: 1, acTie: 1, ...twice("alternator", 1, 0),
    crossFeed: 0, ...twice("flap", 9, 14),
    lever: 1, mainOff: 1, skidOff: 1, steeringOff: 1, ...twice("brake", 310, 520), cabinManual: 1, crossBleed: 1,
    ...twice("bleed", 1, 0), cabinAltitude: 11200, cabinRate: 1400, cabinPressure: 3.1, pressureManual: 1, ice: 6,
    ...twice("screenOff", 0, 1), iceCycle: 0, rudderFree: 1, high: 1, aileronsParted: 1, elevatorsParted: 1, ...twice("aileronUp", 60, -15),
    ...twice("elevatorUp", -40, 5), tabsApart: 1, ...twice("tab", 9, 3), trimFast: 1,
  },
  /** Our systems run, and much is wrong with the air. */
  air: {
    ...cruise, ...HEALTHY_PAIRS, ...HEALTHY_ONE, ...twice("mainValve", 2, 1), highValve2: 2, crossValve: 2, bleedLeak1: 1,
    bleedHot1: 1, packHot1: 1, packFan2: 1, mixingFail: 1, cpcsFail: 1, cpcsDiffers: 1, oxygen: 62, oxygenLittle: 1,
    oxygenFlows: 1, crewLow: 1, iceSingle: 1, airfoilFail: 1, boot2: 1, boot4: 2, intakeBoot1: 1, intakeBoot2: 2,
    ...twice("intake", 1), propFail2: 1, frontPane1: 2, sidePane2: 2, iceLow1: 1, iceBlind2: 1, detected: 1,
    detectorFail: 1,
  },
} satisfies Record<string, Now>;
