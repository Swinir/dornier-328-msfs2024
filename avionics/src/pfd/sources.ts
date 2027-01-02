/** What the primary flight display reads. Names and units: the 2024 SDK's lists of simulation variables. The variables
 * L:DO328_... are held by the model's knobs and keys, data/cockpit-controls.json. */
import type { Values } from "../kit/display.ts";
import { UNITS } from "./sensed.ts";
import { VNAV } from "../kit/flown.ts";
import { result, tank } from "../kit/fuel.ts";
import { GUIDES, guided } from "../kit/supply.ts";
import { told } from "../kit/weather.ts";

/** One variable for each of the two radios, sides or altimeters: cdi1 and cdi2 for "NAV CDI". */
function both<const K extends string, const U extends string>(key: K, name: string, unit: U) {
  return { [key + 1]: [name + ":1", unit], [key + 2]: [name + ":2", unit] } as unknown as
    { readonly [P in `${K}${1 | 2}`]: readonly [string, U] };
}

/** The speeds that the crew sets on the engine screen's REF DATA pages, 0 when not set. Our own names. */
const SPEEDS = {
  v1: ["L:DO328_V1", "number"], vr: ["L:DO328_VR", "number"], v2: ["L:DO328_V2", "number"],
  vfsc: ["L:DO328_VFSC", "number"], vsec: ["L:DO328_VSEC", "number"], vcl: ["L:DO328_VCL", "number"],
  vc: ["L:DO328_VC", "number"], vlr: ["L:DO328_VLRNG", "number"], ve: ["L:DO328_VSTD", "number"],
  vref: ["L:DO328_VREF", "number"], vflo: ["L:DO328_VFLO", "number"],
  // the part of the flight that is chosen there, and the flaps that belong to it: eicas/refs.ts
  rating: ["L:DO328_REF_RATING", "number"], flapsWanted: ["L:DO328_REF_FLAPS", "number"],
} as const;

const GUIDANCE = {
  ap: ["AUTOPILOT MASTER", "bool"], fd: ["AUTOPILOT FLIGHT DIRECTOR ACTIVE", "bool"],
  fdPitch: ["AUTOPILOT FLIGHT DIRECTOR PITCH", "degrees"], fdBank: ["AUTOPILOT FLIGHT DIRECTOR BANK", "degrees"],
  hdgMode: ["AUTOPILOT HEADING LOCK", "bool"], navMode: ["AUTOPILOT NAV1 LOCK", "bool"],
  appMode: ["AUTOPILOT APPROACH HOLD", "bool"], bcMode: ["AUTOPILOT BACKCOURSE HOLD", "bool"],
  takeoff: ["AUTOPILOT TAKEOFF POWER ACTIVE", "bool"], flchMode: ["AUTOPILOT FLIGHT LEVEL CHANGE", "bool"],
  vsMode: ["AUTOPILOT VERTICAL HOLD", "bool"], altMode: ["AUTOPILOT ALTITUDE LOCK", "bool"],
  altArm: ["AUTOPILOT ALTITUDE ARM", "bool"], gsArm: ["AUTOPILOT GLIDESLOPE ARM", "bool"],
  gsActive: ["AUTOPILOT GLIDESLOPE ACTIVE", "bool"], maxBank: ["AUTOPILOT MAX BANK", "degrees"],
  selSpeed: guided("FGC_IAS", "AUTOPILOT AIRSPEED HOLD VAR", "knots"),
  selAltitude: guided("ALT_SELECT", "AUTOPILOT ALTITUDE LOCK VAR", "feet"),
  selVertical: guided("FGC_VS", "AUTOPILOT VERTICAL HOLD VAR", "feet per minute"),
  couple: guided("FGC_COUPLED", "L:DO328_CPL", "number"), cross: ["L:DO328_FD_CROSS", "number"],
  directorOff: ["L:DO328_FD_OFF", "number"],                // both are set in the menu of the other screen
} as const;

/** Our own guidance, issue 16: 0 as long as it does not run. The simulator's autopilot above is read until then. */
const OURS = {
  guided: [GUIDES, "number"],
  autopilot: ["L:DO328_FGC_AP", "number"], warning: ["L:DO328_FGC_AP_WARNING", "number"],
  flownLateral: ["L:DO328_FGC_LATERAL", "number"], lateralArmed: ["L:DO328_FGC_LATERAL_ARMED", "number"],
  flownVertical: ["L:DO328_FGC_VERTICAL", "number"], verticalArmed: ["L:DO328_FGC_VERTICAL_ARMED", "number"],
  lateralAge: ["L:DO328_FGC_LATERAL_AGE", "number"], verticalAge: ["L:DO328_FGC_VERTICAL_AGE", "number"],
  bars: ["L:DO328_FGC_BARS", "number"], wantedPitch: ["L:DO328_FGC_PITCH", "number"],
  wantedBank: ["L:DO328_FGC_BANK", "number"], lowBank: ["L:DO328_FGC_LOW_BANK", "number"],
  limiting: ["L:DO328_FGC_LIMITING", "number"], categoryTwo: ["L:DO328_FGC_CAT2", "number"],
  directorFail: ["L:DO328_FGC_FD_FAIL", "number"],
} as const;

/** The profile that our flight management unit tells for VNAV: kit/flown.ts. */
const PROFILE = {
  vnavOn: [VNAV.on, "number"], vnavClimb: [VNAV.climb, "number"], vnavFall: [VNAV.fall, "number"],
  vnavPath: [VNAV.path, "number"], vnavSink: [VNAV.sink, "number"], vnavSpeed: [VNAV.speed, "number"],
} as const;

const FLIGHT = {
  pitch: ["PLANE PITCH DEGREES", "degrees"], bank: ["PLANE BANK DEGREES", "degrees"],
  slip: ["TURN COORDINATOR BALL", "position 128"], heading: ["PLANE HEADING DEGREES MAGNETIC", "degrees"],
  track: ["GPS GROUND MAGNETIC TRACK", "degrees"], groundSpeed: ["GPS GROUND SPEED", "knots"],
  ias: ["AIRSPEED INDICATED", "knots"], mach: ["AIRSPEED MACH", "mach"],
  vertical: ["VERTICAL SPEED", "feet per minute"], radio: ["RADIO HEIGHT", "feet"],
  ground: ["SIM ON GROUND", "bool"], gear: ["GEAR HANDLE POSITION", "percent over 100"],
  alpha: ["INCIDENCE ALPHA", "degrees"], stall: ["STALL ALPHA", "degrees"],
  flaps: ["TRAILING EDGE FLAPS LEFT ANGLE", "degrees"],
  marker: ["MARKER BEACON STATE", "enum"],
  feeder1: tank("feeder", 1, "pounds"), feeder2: tank("feeder", 2, "pounds"),
  hornLeft: ["L:DO328_ICE_HORNS_LH", "number"], hornRight: ["L:DO328_ICE_HORNS_RH", "number"],
  lowFail1: result("LOW_#_FAIL", 1), lowFail2: result("LOW_#_FAIL", 2),
  failSpeed: ["PARTIAL PANEL AIRSPEED", "enum"], failPitot: ["PARTIAL PANEL PITOT", "enum"],
  failAltitude: ["PARTIAL PANEL ALTIMETER", "enum"], failVertical: ["PARTIAL PANEL VERTICAL VELOCITY", "enum"],
  failAttitude: ["PARTIAL PANEL ATTITUDE", "enum"], failHeading: ["PARTIAL PANEL HEADING", "enum"],
  failNav: ["PARTIAL PANEL NAV", "enum"], failAdf: ["PARTIAL PANEL ADF", "enum"],
} as const;

const GPS = {
  gps: ["GPS DRIVES NAV1", "bool"], wpId: ["GPS WP NEXT ID", "string"],
  wpDistance: ["GPS WP DISTANCE", "nautical miles"], wpBearing: ["GPS WP BEARING", "degrees"],
  wpTrack: ["GPS WP DESIRED TRACK", "degrees"], wpTime: ["GPS WP ETE", "seconds"],
  gpsCdi: ["GPS CDI NEEDLE", "number"], gpsGsi: ["GPS GSI NEEDLE", "number"],
  gpsApproach: ["GPS IS APPROACH ACTIVE", "bool"], adfTwo: ["ADF AVAILABLE:2", "bool"],
} as const;

export function sources(side: number) {
  const place = side === 2 ? "R" : "L";
  return {
    ...FLIGHT, ...GUIDANCE, ...OURS, ...PROFILE, ...SPEEDS, ...GPS,
    ...both("altitude", "INDICATED ALTITUDE", "feet"), ...both("baro", "KOHLSMAN SETTING MB", "millibars"),
    ...both("has", "NAV HAS NAV", "bool"), ...both("loc", "NAV HAS LOCALIZER", "bool"),
    ...both("slope", "NAV HAS GLIDE SLOPE", "bool"), ...both("flag", "NAV GS FLAG", "bool"),
    ...both("cdi", "NAV CDI", "number"), ...both("gsi", "NAV GSI", "number"), ...both("obs", "NAV OBS", "degrees"),
    ...both("radial", "NAV RADIAL", "degrees"), ...both("to", "NAV TOFROM", "enum"),
    ...both("hasDme", "NAV HAS DME", "bool"), ...both("dme", "NAV DME", "nautical miles"),
    ...both("ident", "NAV IDENT", "string"), ...both("frequency", "NAV ACTIVE FREQUENCY", "MHz"),
    ...both("adf", "ADF RADIAL MAG", "degrees"), ...both("adfSignal", "ADF SIGNAL", "number"),
    ...told(side), lat: ["PLANE LATITUDE", "degrees"], lon: ["PLANE LONGITUDE", "degrees"],
    trueHeading: ["PLANE HEADING DEGREES TRUE", "degrees"],
    trueAltitude: ["PLANE ALTITUDE", "feet"],
    ...UNITS,                                               // with the source knobs of the pedestal
    selHeading: guided(`HDG_BUG_${place}`, "AUTOPILOT HEADING LOCK DIR", "degrees"),
    // the other pilot's, for when the own display controller has failed
    crossHeading: guided(`HDG_BUG_${side === 2 ? "L" : "R"}`, "AUTOPILOT HEADING LOCK DIR", "degrees"),
    // this pilot's half of the guidance panel, and the first officer's keys for both screens: see panel.ts
    minimumRing: [`L:DO328_DH_MDA_${place}_OUTER`, "number"], minimumKnob: [`L:DO328_DH_MDA_${place}`, "number"],
    minimumPush: [`L:DO328_DH_MDA_${place}_PUSH`, "number"], baroRing: [`L:DO328_BARO_${place}_OUTER`, "number"],
    format: [`L:DO328_FMT_${place}`, "number"], bearing1: [`L:DO328_BRG_1_${place}`, "number"],
    bearing2: [`L:DO328_BRG_2_${place}`, "number"],
    test1: ["L:DO328_TEST_MFD1", "number"], test2: ["L:DO328_TEST_MFD2", "number"],        // see self_test.ts
    vlKey: ["L:DO328_V_L_R", "number"], fmsKey: ["L:DO328_FMS_R", "number"],
    takeover: ["L:DO328_FGC_NAV_TAKEOVER", "number"],
    pushes: ["L:DO328_PUSHER", "number"], warningsApart: ["L:DO328_FWC_APART", "number"],     // from the EICAS screen
    groundWarning: ["L:DO328_GPWS_WARNING", "number"], belowGlide: ["L:DO328_GPWS_BELOW_GLIDE", "number"],
    trafficState: ["L:DO328_TCAS_STATE", "number"], redLow: ["L:DO328_TCAS_RED_LOW", "number"],
    redHigh: ["L:DO328_TCAS_RED_HIGH", "number"], greenLow: ["L:DO328_TCAS_GREEN_LOW", "number"],
    greenHigh: ["L:DO328_TCAS_GREEN_HIGH", "number"],
  } as const;
}
export type Now = Values<ReturnType<typeof sources>>;
