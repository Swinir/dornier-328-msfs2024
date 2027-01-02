/** What the multifunction display reads. Names and units: the 2024 SDK's lists of simulation variables. The variables
 * L:DO328_... are held by the model's knobs, keys and switches, data/cockpit-controls.json: a lit button is 1 when its
 * first word is lit (OFF, MAN, ON), a selector counts its positions from 0. */
import { AIR_ONE, AIR_PAIRS } from "../kit/air.ts";
import { CALL, REDS } from "../eicas/calls.ts";
import type { Source, Values } from "../kit/display.ts";
import { CURSOR, START, TOP } from "../kit/flown.ts";
import { burn, electric, inlet, quantity, result, shutOff, tank } from "../kit/fuel.ts";
import { HYDRAULICS } from "../kit/hydraulics.ts";
import { LIMITER } from "../kit/limiter.ts";
import { guided, ours } from "../kit/supply.ts";
import { SIGNALS } from "../kit/trim.ts";
import { told } from "../kit/weather.ts";
import { UNITS } from "./sensed.ts";
import { OTHERS } from "../kit/traffic.ts";

/** One variable for each engine, side or radio: np1 and np2 for "PROP MAX RPM PERCENT". */
function both<const K extends string, const U extends string>(key: K, name: string, unit: U) {
  return { [key + 1]: [name + ":1", unit], [key + 2]: [name + ":2", unit] } as unknown as
    { readonly [P in `${K}${1 | 2}`]: readonly [string, U] };
}
/** One variable of ours for each side. */
function sides<const K extends string>(key: K, name: string, ends: readonly [string, string] = ["_LH", "_RH"]) {
  return { [key + 1]: ["L:DO328_" + name + ends[0], "number"], [key + 2]: ["L:DO328_" + name + ends[1], "number"] } as
    unknown as { readonly [P in `${K}${1 | 2}`]: readonly [string, "number"] };
}
/** What systems/sim/src/engines/results.rs works out for each engine, and the simulator's while that does not run. */
function engine<const K extends string>(key: K, name: string, otherwise: string, unit: string) {
  return { [key + 1]: ours(`ENG_${name}_LH`, otherwise + ":1", unit),
    [key + 2]: ours(`ENG_${name}_RH`, otherwise + ":2", unit) } as unknown as
    { readonly [P in `${K}${1 | 2}`]: readonly [string, "number"] };
}

/** One variable of the fuel system for each side. */
function twice<const K extends string>(key: K, make: (n: 1 | 2) => Source) {
  return { [key + 1]: make(1), [key + 2]: make(2) } as unknown as { readonly [P in `${K}${1 | 2}`]: Numbers };
}
type Numbers = readonly [string, "number", readonly Source[]];

const FLIGHT = {
  lat: ["PLANE LATITUDE", "degrees"], lon: ["PLANE LONGITUDE", "degrees"],
  heading: ["PLANE HEADING DEGREES MAGNETIC", "degrees"], trueHeading: ["PLANE HEADING DEGREES TRUE", "degrees"],
  track: ["GPS GROUND MAGNETIC TRACK", "degrees"], groundSpeed: ["GPS GROUND SPEED", "knots"],
  ias: ["AIRSPEED INDICATED", "knots"], tas: ["AIRSPEED TRUE", "knots"],
  windFrom: ["AMBIENT WIND DIRECTION", "degrees"], wind: ["AMBIENT WIND VELOCITY", "knots"],
  outside: ["AMBIENT TEMPERATURE", "celsius"], altitude: ["INDICATED ALTITUDE", "feet"],
  vertical: ["VERTICAL SPEED", "feet per minute"], ground: ["SIM ON GROUND", "bool"],
  flight: ["ATC FLIGHT NUMBER", "string"], tail: ["ATC ID", "string"],
  selAltitude: guided("ALT_SELECT", "AUTOPILOT ALTITUDE LOCK VAR", "feet"),
  ...UNITS,                                                 // with the source knobs of the pedestal
  failHeading: ["PARTIAL PANEL HEADING", "enum"], failNav: ["PARTIAL PANEL NAV", "enum"],
} as const;

const PLAN = {
  route: ["GET_FLIGHTPLAN", "route"], wpIndex: ["GPS FLIGHT PLAN WP INDEX", "number"],
  handed: [CURSOR.count, "number"], toc: [TOP, "number"], tod: [START, "number"],
  wpId: ["GPS WP NEXT ID", "string"], wpLat: ["GPS WP NEXT LAT", "degrees"], wpLon: ["GPS WP NEXT LON", "degrees"],
  wpAltitude: ["GPS WP NEXT ALT", "feet"], wpDistance: ["GPS WP DISTANCE", "nautical miles"],
  wpTime: ["GPS WP ETE", "seconds"], wpTrack: ["GPS WP DESIRED TRACK", "degrees"],
  wpBearing: ["GPS WP BEARING", "degrees"], wpCross: ["GPS WP CROSS TRK", "nautical miles"],
  gpsCdi: ["GPS CDI NEEDLE", "number"], gpsGsi: ["GPS GSI NEEDLE", "number"],
  gpsApproach: ["GPS IS APPROACH ACTIVE", "bool"], gps: ["GPS DRIVES NAV1", "bool"],
} as const;

const RADIOS = {
  ...both("has", "NAV HAS NAV", "bool"), ...both("loc", "NAV HAS LOCALIZER", "bool"),
  ...both("slope", "NAV HAS GLIDE SLOPE", "bool"), ...both("cdi", "NAV CDI", "number"),
  ...both("gsi", "NAV GSI", "number"), ...both("obs", "NAV OBS", "degrees"), ...both("to", "NAV TOFROM", "enum"),
  ...both("hasDme", "NAV HAS DME", "bool"), ...both("dme", "NAV DME", "nautical miles"),
  ...both("ident", "NAV IDENT", "string"), ...both("frequency", "NAV ACTIVE FREQUENCY", "MHz"),
  ...both("radial", "NAV RADIAL", "degrees"), ...both("adf", "ADF RADIAL MAG", "degrees"),
  ...both("adfSignal", "ADF SIGNAL", "number"),
} as const;

const ENGINES = {
  ...engine("tq", "TORQUE", "TURB ENG MAX TORQUE PERCENT", "percent"), ...both("np", "PROP MAX RPM PERCENT", "percent"),
  ...engine("itt", "ITT", "TURB ENG ITT", "celsius"), ...engine("nh", "NH", "TURB ENG N1", "percent"),
  ...engine("oilHeat", "OIL_HEAT", "GENERAL ENG OIL TEMPERATURE", "celsius"),
  ...engine("oilPress", "OIL_PRESS", "GENERAL ENG OIL PRESSURE", "psi"),
  ...engine("igniting", "IGNITING", "TURB ENG IS IGNITING", "bool"), ...both("burning", "GENERAL ENG COMBUSTION", "bool"),
  ...both("blade", "PROP BETA", "degrees"), ...twice("flow", n => burn(n, "pounds per hour")),
  ...both("used", "GENERAL ENG FUEL USED SINCE START", "kilograms"),
  // the fuel system is ours: systems/sim/src/fuel/results.rs
  ...twice("valve", shutOff), ...twice("valveFail", n => result("SOV_#_FAIL", n)), ...twice("feed", inlet),
  ...twice("fuel", n => quantity(n, "kilograms")), ...twice("fuelShown", n => result("QTY_#_SHOWN", n)),
  ...twice("inner", n => tank("inner", n, "kilograms")), ...twice("outer", n => tank("outer", n, "kilograms")),
  ...twice("feeder", n => tank("feeder", n, "kilograms")), ...twice("fuelInexact", n => result("QTY_#_ACCUR", n)),
  ...twice("fuelLow", n => result("LEVEL_LOW_#", n)), ...twice("filter", n => result("FILTER_#", n)),
  ...twice("lpFilter", n => result("LP_FILTER_#", n)),
  ...twice("pump", electric), ...twice("pumpFail", n => result("ELPMP_#_FAIL", n)),
  ...twice("pumpAcross", n => result("ELPMP_#_XFEED", n)), ...twice("jetFail", n => result("JETPMP_#_FAIL", n)),
  ...twice("jetAcross", n => result("JETPMP_#_XFEED", n)),
  ...twice("tankHeat", n => result("TANK_#_TEMP", n, ["AMBIENT TEMPERATURE", "celsius"])),
  ...twice("feedHeat", n => result("FEED_#_TEMP", n, ["AMBIENT TEMPERATURE", "celsius"])),
  crossOpen: ["L:DO328_FUEL_XFEED_FLOW_LEVEL", "number"], crossFail: ["L:DO328_FUEL_XFEED_FAIL", "number"],
  chosen: ["L:DO328_FUEL_PRESEL_KG", "number"],
  ...sides("jetOff", "FUEL_JETPMP"), crossFeed: ["L:DO328_FUEL_XFEED", "number"],        // 0 LH, 1 OFF, 2 RH
  // the auxiliary power unit: systems/sim/src/apu.rs. Its two valves: 0 shut, 1 open, 2 failed
  apu: ours("APU_FUEL_SOV", "APU SWITCH", "bool"), apuState: ["L:DO328_APU_STATE", "number"],
  apuSpeed: ours("APU_SPEED", "APU PCT RPM", "percent"), apuHeat: ["L:DO328_APU_EGT", "number"],
  apuFlow: ["L:DO328_APU_FLOW", "number"], apuFail: ["L:DO328_APU_FAIL", "number"],
  apuTrip: ["L:DO328_APU_TRIP", "number"],
  apuAmps: ["L:DO328_GEN_APU_AMPS", "number"], apuOnline: ["L:DO328_GEN_APU_ONLINE", "number"],
  apuGenFail: ["L:DO328_ELEC_GEN_APU_FAIL", "number"], apuGenHot: ["L:DO328_GEN_APU_OVHT", "number"],
  apuAir: ["L:DO328_BLEED_APU", "number"], apuAirValve: ["L:DO328_BLEED_APU_VALVE", "number"],
  apuLeak: ["L:DO328_BLEED_APU_LEAK", "number"],
  ...twice("transfer", n => result("TRANSFER_#", n)),
  // the switch TREND / EXCEED: 0 is EXCEED, 1 its rest; and the time of the recorder
  exceedSwitch: ["L:DO328_REFUEL_TREND", "number"], time: ["E:ZULU TIME", "seconds"],
  day: ["E:ZULU DAY OF MONTH", "number"], month: ["E:ZULU MONTH OF YEAR", "number"], year: ["E:ZULU YEAR", "number"],
  // what the EICAS menu has chosen: eicas/refs.ts
  rating: ["L:DO328_REF_RATING", "number"], torqueAsked: ["L:DO328_REF_TORQUE", "number"],
  // ours, sent by the FUEL SET menu and shared by both screens: see menu.ts
  ...sides("usedFrom", "FUEL_USED_FROM"), ...sides("counted", "FUEL_COUNTED"),
  calculated: ["L:DO328_FUEL_CALCULATED", "number"],
} as const;

const POWER = {
  // ours, from systems/sim/src/writes.rs: volts, amperes, and 1 for a closed relay or a part that works
  ...sides("genFail", "ELEC_GEN", ["_LH_FAIL", "_RH_FAIL"]), ...sides("genHot", "GEN", ["_LH_OVHT", "_RH_OVHT"]),
   ...sides("amps", "GEN", ["_LH_AMPS", "_RH_AMPS"]),
  ...sides("battery", "BAT", ["_1_CLOSED", "_2_CLOSED"]), ...sides("batFail", "ELEC_BAT", ["_1_FAIL", "_2_FAIL"]),
  ...sides("main", "DC_MAIN", ["_1_VOLTS", "_2_VOLTS"]), ...sides("bus", "DC_BUS", ["_1_VOLTS", "_2_VOLTS"]),
  ...sides("extra", "DC_NON_ESS", ["_1_VOLTS", "_2_VOLTS"]), essential: ["L:DO328_DC_ESS_VOLTS", "number"],
  hydraulicBus: ["L:DO328_DC_HYD_SUB_VOLTS", "number"],
  external: ["L:DO328_ELEC_EXT_DC_ON", "number"], externalAc: ["L:DO328_ELEC_EXT_AC_ON", "number"], dcTie: ["L:DO328_ELEC_DC_TIE_LEVEL", "number"],
  ...sides("alternator", "ALT", ["_LH_ONLINE", "_RH_ONLINE"]),
  ...sides("altFail", "ELEC_ALT", ["_LH_FAIL", "_RH_FAIL"]), acTie: ["L:DO328_ELEC_AC_TIE_LEVEL", "number"],
  ...sides("phase", "AC_BUS", ["_1_VOLTS", "_2_VOLTS"]), ...sides("inverter", "INV", ["_1_ONLINE", "_2_ONLINE"]),
  ...sides("high", "INV_BUS", ["_1_VOLTS", "_2_VOLTS"]), ...sides("low", "INV_BUS", ["_1_LOW_VOLTS", "_2_LOW_VOLTS"]),
  truSwitch: ["L:DO328_ELEC_TRU", "number"], tru: ["L:DO328_TRU_ONLINE", "number"],      // 0 LH, 1 NORM, 2 RH
} as const;

const SURFACES = {
  elevator: ["ELEVATOR DEFLECTION PCT", "percent"], aileron1: ["AILERON LEFT DEFLECTION PCT", "percent"],
  aileron2: ["AILERON RIGHT DEFLECTION PCT", "percent"], rudder: ["RUDDER DEFLECTION PCT", "percent"],
  aileronTrim: ["AILERON TRIM PCT", "percent"], rudderTrim: ["RUDDER TRIM PCT", "percent"],
  // with an open disconnect unit each surface has its own place: systems/sim/src/controls.rs
  aileronsParted: ["L:DO328_AIL_DISCONNECT", "number"], elevatorsParted: ["L:DO328_ELEV_DISCONNECT", "number"],
  ...sides("aileronUp", "AIL_UP"), ...sides("elevatorUp", "ELEV_UP"), ...sides("tab", "TRIM_TAB"),
  tabsApart: ["L:DO328_TRIM_ASYM", "number"], trimFast: ["L:DO328_TRIM_FAST", "number"],
  trimSlow: ["L:DO328_TRIM_SLOW", "number"],
  elevatorTrim: ["ELEVATOR TRIM PCT EX2", "percent"], flap1: ["TRAILING EDGE FLAPS LEFT ANGLE", "degrees"],
  flap2: ["TRAILING EDGE FLAPS RIGHT ANGLE", "degrees"], lever: ["FLAPS HANDLE INDEX", "number"],
  ...LIMITER, ...SIGNALS,
} as const;

const PRESSURE = {
  ...HYDRAULICS,
  brake1: ["BRAKE LEFT TEMPERATURE", "celsius"], brake2: ["BRAKE RIGHT TEMPERATURE", "celsius"],
  parking: ["BRAKE PARKING POSITION", "bool"], skidOff: ["L:DO328_ANTI_SKID", "number"],
  steeringOff: ["L:DO328_NWS", "number"], mainOff: ["L:DO328_HYD_MAIN", "number"],
  standby: ["L:DO328_HYD_STBY_PUMP", "number"],                                          // 0 OFF, 1 AUTO, 2 MAN
  priority: ["L:DO328_HYD_VALVE", "number"],                                             // 0 ALL, 1 AUTO, 2 ROLL
} as const;

const AIR = {
  ...both("bleed", "BLEED AIR ENGINE", "bool"), ...sides("packOff", "AIR_PACK"),
  crossBleed: ["L:DO328_AIR_XBLEED", "number"],              // 1 is the horizontal bar: open, PDF page 961
  cabinManual: ["L:DO328_AIR_CABIN", "number"],
  cockpitManual: ["L:DO328_AIR_COCKPIT", "number"], cabinKnob: ["L:DO328_AIR_TEMP_CABIN", "number"],
  cockpitKnob: ["L:DO328_AIR_TEMP_COCKPIT", "number"], high: ["L:DO328_AIR_FLOW_MODE", "number"],
  ...AIR_ONE, ...AIR_PAIRS, pressureManual: ["L:DO328_PRESS_AUTO_MAN", "number"],
  oxygenOff: ["L:DO328_OXY_PAX_SUPPLY", "number"], masks: ["L:DO328_OXY_DROP_OUT", "number"],
  ice: ["STRUCTURAL ICE PCT", "percent"], iceTest: ["L:DO328_ICE_DETECTOR_TEST", "number"],
  ...both("intake", "ENG ANTI ICE", "bool"), ...sides("screenOff", "ICE_WINDSHIELD"),
  ...sides("propHeat", "ICE_PROP"), ...sides("bootsOff", "ICE_BLEED"), ...sides("horns", "ICE_HORNS"),
  iceCycle: ["L:DO328_ICE_CYCLE", "number"], iceSingle: ["L:DO328_ICE_SINGLE", "number"], // 0 SLOW, 1 OFF, 2 FAST
  door0: ["INTERACTIVE POINT OPEN:0", "percent"], door1: ["INTERACTIVE POINT OPEN:1", "percent"],
  door2: ["INTERACTIVE POINT OPEN:2", "percent"],                                        // entrance, cargo, service
  doorSwitch: ["L:DO328_FAIL_DOOR_SWITCH", "number"], trimMotor: ["L:DO328_FAIL_TRIM_ELEVATOR", "number"],
  exit1: ["L:DO328_DOOR_EXIT_LEFT", "number"], exit2: ["L:DO328_DOOR_EXIT_RIGHT", "number"],
} as const;

export function sources(side: number) {
  const mfd = side === 2 ? "MFD2" : "MFD1", place = side === 2 ? "R" : "L";
  return {
    ...REDS, call: [CALL, "number"],                         // what the engine display tells: eicas/calls.ts, alerts.ts
    second1: ["L:DO328_FWC2_1", "number"], second2: ["L:DO328_FWC2_2", "number"],
    second3: ["L:DO328_FWC2_3", "number"], uninhibited: ["L:DO328_INHIBIT_CANCEL", "number"],
    ...told(side), ...FLIGHT, ...PLAN, ...RADIOS, ...ENGINES, ...POWER, ...SURFACES, ...PRESSURE, ...AIR,
    key0: [`L:DO328_${mfd}_KEY_0`, "number"], key1: [`L:DO328_${mfd}_KEY_1`, "number"],
    key2: [`L:DO328_${mfd}_KEY_2`, "number"], key3: [`L:DO328_${mfd}_KEY_3`, "number"],
    key4: [`L:DO328_${mfd}_KEY_4`, "number"], key5: [`L:DO328_${mfd}_KEY_5`, "number"],
    ...OTHERS, trafficState: ["L:DO328_TCAS_STATE", "number"], trueAltitude: ["PLANE ALTITUDE", "feet"],
    pressureAltitude: ["PRESSURE ALTITUDE", "feet"], trafficView: [`L:DO328_TCAS_VIEW_${side === 2 ? 2 : 1}`, "number"],
    trafficLevels: [`L:DO328_TCAS_ABSOLUTE_${side === 2 ? 2 : 1}`, "number"],
    knob: [`L:DO328_${mfd}_KNOB`, "number"], alert: [`L:DO328_TCAS_ALERT_${place}`, "number"],
    bearing1: [`L:DO328_BRG_1_${place}`, "number"], bearing2: [`L:DO328_BRG_2_${place}`, "number"],
    vlKey: ["L:DO328_V_L_R", "number"], fmsKey: ["L:DO328_FMS_R", "number"],
    takeover: ["L:DO328_FGC_NAV_TAKEOVER", "number"],
    selHeading: guided(`HDG_BUG_${place}`, "AUTOPILOT HEADING LOCK DIR", "degrees"),
    // ours, sent by the DISPLAY menu for the primary flight display
    cross: ["L:DO328_FD_CROSS", "number"], directorOff: ["L:DO328_FD_OFF", "number"],
  } as const;
}
export type Now = Values<ReturnType<typeof sources>>;
/** The values of a pair, left one first. */
export type Pair = {
  [K in keyof Now]: K extends `${infer P}1` ? `${P}2` extends keyof Now ? P : never : never }[keyof Now];
export const pair = (now: Now, key: Pair): readonly [number, number] =>
  [now[`${key}1` as keyof Now] as number, now[`${key}2` as keyof Now] as number];
export const on = (value: number): boolean => value > 0.5;
