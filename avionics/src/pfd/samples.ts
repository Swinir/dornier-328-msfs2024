/** Made-up flights for tests and pictures. Places and stations are invented. A key or a push that is held down from
 * the start counts as one press. */
import { WHOLE } from "./sensed.ts";
import type { Now } from "./sources.ts";
import { LATERAL, VERTICAL } from "./words.ts";

const number = <T extends string>(words: readonly T[], word: T): number => words.indexOf(word);

/** Everything at rest: no signal, nothing set, no failure. */
const IDLE: Now = {
  pitch: 0, bank: 0, slip: 0, heading: 0, track: 0, groundSpeed: 0, ias: 0, mach: 0, vertical: 0, radio: 0, ground: 1,
  gear: 1, alpha: 0, stall: 16, flaps: 0, marker: 0, feeder1: 187, feeder2: 187, hornLeft: 0, hornRight: 0, lowFail1: 0, lowFail2: 0,
  failSpeed: 0, failPitot: 0, failAltitude: 0, failVertical: 0,
  failAttitude: 0, failHeading: 0, failNav: 0, failAdf: 0,
  ap: 0, fd: 0, fdPitch: 0, fdBank: 0, hdgMode: 0, navMode: 0, appMode: 0, bcMode: 0, takeoff: 0, flchMode: 0,
  vsMode: 0, altMode: 0, altArm: 0, gsArm: 0, gsActive: 0, maxBank: 27, selSpeed: 0, selHeading: 0, selAltitude: 0,
  selVertical: 0, couple: 0, cross: 1, directorOff: 0,
  guided: 0, autopilot: 0, warning: 0, flownLateral: 0, lateralArmed: 0, flownVertical: 0, verticalArmed: 0,
  lateralAge: 99, verticalAge: 99, bars: 0, wantedPitch: 0, wantedBank: 0, lowBank: 0, limiting: 0, categoryTwo: 0,
  directorFail: 0, vnavOn: 0, vnavClimb: 0, vnavFall: 0, vnavPath: 0, vnavSink: 0, vnavSpeed: 0,
  v1: 0, vr: 0, v2: 0, vfsc: 0, vsec: 0, vcl: 0, vc: 0, vlr: 0, ve: 0, vref: 0, vflo: 0, rating: 0, flapsWanted: 0,
  gps: 0, wpId: "", wpDistance: 0, wpBearing: 0, wpTrack: 0, wpTime: 0, gpsCdi: 0, gpsGsi: 0, gpsApproach: 0, adfTwo: 0,
  altitude1: 0, altitude2: 0, baro1: 1013.25, baro2: 1013.25, has1: 0, has2: 0, loc1: 0, loc2: 0, slope1: 0, slope2: 0,
  flag1: 0, flag2: 0, cdi1: 0, cdi2: 0, gsi1: 0, gsi2: 0, obs1: 0, obs2: 0, radial1: 0, radial2: 0, to1: 0, to2: 0,
  hasDme1: 0, hasDme2: 0, dme1: 0, dme2: 0, ident1: "", ident2: "", frequency1: 113.2, frequency2: 114.7,
  adf1: 0, adf2: 0, adfSignal1: 0, adfSignal2: 0,
  ...WHOLE, crossHeading: 0, minimumRing: 0, minimumKnob: 0, minimumPush: 0, baroRing: 0, format: 0,
  bearing1: 0, bearing2: 0, vlKey: 0, fmsKey: 0, takeover: 0, test1: 0, test2: 0, groundWarning: 0, pushes: 0, belowGlide: 0,
  warningsApart: 0,
  trafficState: 2, redLow: 0, redHigh: 0, greenLow: 0, greenHigh: 0, lat: 48, lon: 11, trueHeading: 0, trueAltitude: 21000,
  wxrState: 3, wxrMode: 0, wxrRange: 50, wxrTilt: 0, wxrGain: -1, wxrSector: 0, wxrTarget: 0, wxrReact: 1,
};

const cruise: Now = {
  ...IDLE, ground: 0, gear: 0, radio: 17400, ap: 1, fd: 1, pitch: -1.5, fdPitch: -1.6, alpha: 1.2, heading: 262,
  track: 257, groundSpeed: 268, ias: 210, mach: 0.45, vertical: 20, altitude1: 19020, altitude2: 19020,
  selAltitude: 19000, selSpeed: 210, selHeading: 265, hdgMode: 1, navMode: 1, altMode: 1, vc: 220,
  has1: 1, obs1: 250, radial1: 77, to1: 1, cdi1: 80, hasDme1: 1, dme1: 53.8, ident1: "ALP",
  has2: 1, obs2: 250, radial2: 141, to2: 2, cdi2: -30, hasDme2: 1, dme2: 31.2, ident2: "BRN",
};

const approach: Now = {
  ...IDLE, ground: 0, radio: 640, ap: 1, fd: 1, pitch: 0.6, bank: -2, fdPitch: 1, fdBank: -1, alpha: 5, flaps: 20,
  heading: 191, track: 194, groundSpeed: 121, ias: 124, mach: 0.19, vertical: -650, altitude1: 1984, altitude2: 1984,
  baro1: 1006, baro2: 1006, selAltitude: 4000, selSpeed: 120, selHeading: 185, navMode: 1, appMode: 1, gsActive: 1,
  vref: 115, vflo: 140, rating: 4, flapsWanted: 20, minimumPush: 1, marker: 1,
  has1: 1, loc1: 1, slope1: 1, flag1: 1, frequency1: 109.5, obs1: 194, cdi1: 14, gsi1: -20, hasDme1: 1, dme1: 1.9,
  ident1: "IAL", has2: 1, obs2: 210, radial2: 338, to2: 1, hasDme2: 1, dme2: 14.4, ident2: "BRN", frequency2: 114.7,
  adfSignal1: 1, adf1: 201,
};

/** Our own guidance, issue 16. A steep descent that the speed protection holds back, while a pilot steers with TCS. */
const limited: Now = {
  ...cruise, guided: 1, autopilot: 2, flownLateral: number(LATERAL, "HDG"), lateralArmed: number(LATERAL, "VOR"),
  flownVertical: number(VERTICAL, "VS"), verticalArmed: number(VERTICAL, "ASEL"), bars: 2, wantedPitch: -2.5,
  wantedBank: -17, bank: 12, lowBank: 1, limiting: 1, selAltitude: 8000, selVertical: -3000, vertical: -2300, ias: 262,
  selSpeed: 262, mach: 0.49, pitch: 2, couple: 1, altitude1: 15480, altitude2: 15480,
};
/** The same: both pilots' receivers on one instrument landing system. */
const dual: Now = {
  ...approach, guided: 1, autopilot: 1, flownLateral: number(LATERAL, "LOC"), flownVertical: number(VERTICAL, "GS"),
  bars: 2, wantedPitch: -0.4, wantedBank: 0.5, categoryTwo: 1, couple: 2, has2: 1, loc2: 1, slope2: 1, flag2: 1,
  ident2: "IAL", frequency2: 109.5,
};

const ground: Now = {
  ...IDLE, radio: 2, altitude1: 1486, altitude2: 1486, heading: 75, baro1: 1019, baro2: 1019,
};

const takeoff: Now = {
  ...IDLE, ias: 87, radio: 2, altitude1: 1120, altitude2: 1120, heading: 8, track: 8, groundSpeed: 88, fd: 1,
  takeoff: 1, hdgMode: 1, fdPitch: -8, slip: 15, v1: 111, vr: 113, v2: 118, vfsc: 132, has1: 1, obs1: 120, radial1: 271,
  to1: 1, cdi1: 90, hasDme1: 1, dme1: 1.9, ident1: "ALP", flaps: 12, cross: 0, rating: 1,
  flapsWanted: 12,
};
/** The same with the flaps left up. */
const flapless: Now = { ...takeoff, flaps: 0 };

/** The flight management leads, a localizer is previewed, on the short arc. */
const arc: Now = {
  ...IDLE, ground: 0, gear: 0, radio: 5200, ap: 1, fd: 1, pitch: -5, bank: 14, fdPitch: -6.5, fdBank: 20, alpha: 3,
  heading: 60, track: 64, groundSpeed: 190, ias: 180, mach: 0.31, vertical: 1500, altitude1: 6320, altitude2: 6320,
  selAltitude: 7000, selSpeed: 200, selHeading: 160, navMode: 1, flchMode: 1, altArm: 1, vcl: 180, vsec: 172, gps: 1,
  wpId: "KORAX", wpDistance: 6.1, wpBearing: 71, wpTrack: 73, wpTime: 200, gpsCdi: 25, format: 1,
  has1: 1, loc1: 1, frequency1: 110.3, obs1: 107, cdi1: -90, slope1: 1, flag1: 1, gsi1: 100, ident1: "IAL",
  maxBank: 17, cross: 0, wxrMode: 1, wxrTarget: 1,
};

/** Down to an armed level and slope with the vertical speed mode, the other pilot's altimeter set wrongly. */
const descent: Now = {
  ...IDLE, ground: 0, gear: 0, radio: 2140, ap: 1, fd: 1, pitch: 2, fdPitch: 2.5, alpha: 3, heading: 154, track: 157,
  groundSpeed: 160, ias: 150, mach: 0.24, vertical: -900, altitude1: 2680, altitude2: 2950, baro2: 1023.5,
  selAltitude: 2000, selSpeed: 132, selHeading: 154, hdgMode: 1, appMode: 1, vsMode: 1, selVertical: -1000, altArm: 1,
  gsArm: 1, vref: 115, vflo: 140, vsec: 132, has1: 1, loc1: 1, slope1: 1, flag1: 1, frequency1: 109.5, obs1: 194,
  cdi1: 127, gsi1: -119, hasDme1: 1, dme1: 13.4, ident1: "IAL", fmsKey: 1, wpId: "KORAX",
  wpDistance: 8.2, wpBearing: 171, wpTrack: 170, wpTime: 220, gpsApproach: 1, gpsGsi: -40, bearing1: 1, adfSignal1: 1,
  adf1: 205, bearing2: 1,
};

const failed: Now = {
  ...IDLE, ground: 0, radio: 1430, ias: 160, altitude1: 5000, altitude2: 5000, fd: 1, hdgMode: 1, failSpeed: 1,
  failAltitude: 1, failVertical: 1, failAttitude: 1, failHeading: 1, radarFed1: 0, radarFed2: 0,
  frequency1: 109.5, sourceSg: 2, sourceAtt: 2,
};
/** Units that have failed, on an approach: air data and attitude 1, the captain's display controller. */
const units: Now = { ...approach, adcFail1: 1, ahrsFail1: 1, controlFail1: 1, radarFail1: 1, radarFail2: 1 };
/** Units of the first officer that are wrong: each value differs from the captain's. */
const wrong: Now = { ...approach, adcWrongFail2: 1, ahrsWrongFail2: 1, radarWrongFail2: 1, navWrongFail2: 1,
  engineApartFail1: 1, warningsApart: 1, has2: 1, loc2: 1, slope2: 1, flag2: 1, frequency2: 109.5, obs2: 194,
  cdi2: 14, gsi2: -20, ident2: "IAL" };
/** The symbol generators of both sides are gone. */
const crossed: Now = { ...approach, sgFail1: 1, iacFed2: 0 };

/** Nose high and steeply banked: the small print goes. Also the wrong side of three limits. */
const upset: Now = {
  ...IDLE, ground: 0, gear: 0, radio: 1900, pitch: -33, bank: 48, slip: -70, heading: 300, track: 290, groundSpeed: 90,
  ias: 98, mach: 0.15, vertical: 4200, altitude1: 9930, altitude2: 9600, alpha: 14, selAltitude: 9000, vsMode: 1, ap: 1,
};

/** The traffic warning wants a climb. */
const avoiding: Now = { ...cruise, redLow: -9900, redHigh: 1500, greenLow: 1500, greenHigh: 2000 };
export const SAMPLES = { cruise, approach, ground, takeoff, flapless, arc, descent, failed, upset, limited, dual,
  units, wrong, crossed, avoiding };
