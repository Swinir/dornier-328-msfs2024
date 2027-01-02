/** What the engine display reads. Names are in the 2024 SDK, "Simulation Variables"; the variables of ours are the
 * controls of data/cockpit-controls.json (a lit button is 1 when its first word is lit: OFF, MAN or ON). */
import { AIR_EACH, AIR_ONE } from "../kit/air.ts";
import type { Source, Values } from "../kit/display.ts";
import { HYDRAULICS } from "../kit/hydraulics.ts";
import { LIMITER } from "../kit/limiter.ts";
import { guided, ours } from "../kit/supply.ts";
import { SIGNALS } from "../kit/trim.ts";
import { burn, electric, inlet, quantity, result, shutOff, tank } from "../kit/fuel.ts";
import { REDS } from "./calls.ts";
import { APU } from "./messages_apu.ts";
import { AVIONICS } from "./messages_avionics.ts";
import { CONTROLS } from "./messages_controls.ts";
import { SMOKE } from "./messages_smoke.ts";

type Two = 1 | 2;
/** Left engine or side, then right. */
const HAND = ["LH", "RH"], LETTER = ["L", "R"];
const lit = (name: string) => (n: Two): Source => [`L:DO328_${name}_${HAND[n - 1]}`, "number"];
/** What systems/sim/src/engines/results.rs works out. */
const engine = (name: string, otherwise: string, unit: string) => (n: Two): Source =>
  ours(`ENG_${name}_${HAND[n - 1]}`, `${otherwise}:${n}`, unit);
const numbered = (name: string, unit: string) => (n: Two): Source => [`${name}:${n}`, unit];

/** What there is once for each side; the key gets a 1 for the left one and a 2 for the right one. */
export const EACH = {
  tq: engine("TORQUE", "TURB ENG MAX TORQUE PERCENT", "percent"),
  np: numbered("PROP MAX RPM PERCENT", "percent"),
  itt: engine("ITT", "TURB ENG ITT", "celsius"),
  nh: engine("NH", "TURB ENG N1", "percent"),                    // the model's gas generator is this engine's NH
  oilHeat: engine("OIL_HEAT", "GENERAL ENG OIL TEMPERATURE", "celsius"),
  oilPress: engine("OIL_PRESS", "GENERAL ENG OIL PRESSURE", "psi"),
  flow: (n: Two) => burn(n, "pounds per hour"),
  // the fuel system is ours: systems/sim/src/fuel/results.rs
  fuel: (n: Two) => quantity(n, "pounds"),
  feeder: (n: Two) => tank("feeder", n, "pounds"),
  fuelShown: (n: Two) => result("QTY_#_SHOWN", n),               // 0 gauged, 1 calculated, 2 nothing
  fuelFail: (n: Two) => result("QTY_#_FAIL", n), fuelInexact: (n: Two) => result("QTY_#_ACCUR", n),
  fuelLow: (n: Two) => result("LEVEL_LOW_#", n), lowFail: (n: Two) => result("LOW_#_FAIL", n),
  feed: inlet, valve: shutOff, valveFail: (n: Two) => result("SOV_#_FAIL", n),
  pump: electric, pumpFail: (n: Two) => result("ELPMP_#_FAIL", n), pumpAcross: (n: Two) => result("ELPMP_#_XFEED", n),
  jetFail: (n: Two) => result("JETPMP_#_FAIL", n), jetAcross: (n: Two) => result("JETPMP_#_XFEED", n),
  pumpStays: (n: Two) => result("ELPMP_#_STAYS", n), jetStays: (n: Two) => result("JETPMP_#_STAYS", n),
  transfer: (n: Two) => result("TRANSFER_#", n), filter: (n: Two) => result("FILTER_#", n),
  lpFilter: (n: Two) => result("LP_FILTER_#", n),
  dirty: (n: Two) => result("CONTAMIN_#", n),
  tankHeat: (n: Two) => result("TANK_#_TEMP", n, ["AMBIENT TEMPERATURE", "celsius"]),
  feedHeat: (n: Two) => result("FEED_#_TEMP", n, ["AMBIENT TEMPERATURE", "celsius"]),
  blade: numbered("PROP BETA", "degrees"),
  sync: (n: Two): Source => ours("ENG_SYNC", `PROP SYNC ACTIVE:${n}`, "bool"),
  igniting: engine("IGNITING", "TURB ENG IS IGNITING", "bool"),
  burning: numbered("GENERAL ENG COMBUSTION", "bool"),
  power: numbered("GENERAL ENG THROTTLE LEVER POSITION", "percent"),
  // the electrics are ours: systems/sim/src/writes.rs
  generatorFail: (n: Two): Source => [`L:DO328_ELEC_GEN_${HAND[n - 1]}_FAIL`, "number"],
  generatorHot: (n: Two): Source => [`L:DO328_GEN_${HAND[n - 1]}_OVHT`, "number"],
  alternatorFail: (n: Two): Source => [`L:DO328_ELEC_ALT_${HAND[n - 1]}_FAIL`, "number"],
  batteryFail: (n: Two): Source => [`L:DO328_ELEC_BAT_${n}_FAIL`, "number"],
  inverter: (n: Two): Source => [`L:DO328_INV_${n}_ONLINE`, "number"],
  busVolts: (n: Two): Source => [`L:DO328_DC_BUS_${n}_VOLTS`, "number"],
  extraVolts: (n: Two): Source => [`L:DO328_DC_NON_ESS_${n}_VOLTS`, "number"],
  phaseVolts: (n: Two): Source => [`L:DO328_AC_BUS_${n}_VOLTS`, "number"],
  inverterVolts: (n: Two): Source => [`L:DO328_INV_BUS_${n}_VOLTS`, "number"],
  pitot: numbered("PITOT HEAT SWITCH", "enum"),
  intake: numbered("ENG ANTI ICE", "bool"),
  bleed: numbered("BLEED AIR ENGINE", "bool"),
  condition: (n: Two): Source => [`L:DO328_CONDITION_${LETTER[n - 1]}`, "number"],
  alternatorOff: lit("ELEC_ALT"),
  packOff: lit("AIR_PACK"),
  iceBleedOff: lit("ICE_BLEED"),
  horns: lit("ICE_HORNS"),
  propHeat: lit("ICE_PROP"),                                     // 0 BELOW -10, 1 OFF, 2 ABOVE -10
  ecuManual: lit("ECU"),
  ecuFail: (n: Two): Source => [`L:DO328_ECU_${HAND[n - 1]}_FAIL`, "number"],
  propOilLow: lit("ENG_PROP_LOW"),
  ...AIR_EACH,
} as const;

const own = (name: string): Source => [`L:DO328_${name}`, "number"];
/** What there is once. */
export const ONE = {
  key0: own("EICAS_KEY_0"), key1: own("EICAS_KEY_1"), key2: own("EICAS_KEY_2"), key3: own("EICAS_KEY_3"),
  key4: own("EICAS_KEY_4"), key5: own("EICAS_KEY_5"), knob: own("EICAS_KNOB"), around: own("GA_PRESSED"),
  essentialVolts: own("DC_ESS_VOLTS"),
  acknowledged: ["MASTER CAUTION ACKNOWLEDGED", "bool"],
  ground: ["SIM ON GROUND", "bool"],
  speed: ["AIRSPEED INDICATED", "knots"],
  height: ["RADIO HEIGHT", "feet"],
  altitude: ["PRESSURE ALTITUDE", "feet"],
  outside: ["AMBIENT TEMPERATURE", "celsius"],
  ...AIR_ONE,
  cabinKnob: own("AIR_TEMP_CABIN"),
  aileronTrim: ["AILERON TRIM PCT", "percent"],
  rudderTrim: ["RUDDER TRIM PCT", "percent"],
  elevatorTrim: ["ELEVATOR TRIM PCT EX2", "percent"],            // of each way: kit/trim.ts
  ...SIGNALS,
  flapLeft: ["TRAILING EDGE FLAPS LEFT ANGLE", "degrees"],
  flapRight: ["TRAILING EDGE FLAPS RIGHT ANGLE", "degrees"],
  flapLever: ["FLAPS HANDLE INDEX", "number"],
  gearLeft: ["GEAR LEFT POSITION", "percent"],
  gearNose: ["GEAR CENTER POSITION", "percent"],
  gearRight: ["GEAR RIGHT POSITION", "percent"],
  parkingBrake: ["BRAKE PARKING POSITION", "bool"],
  skidOff: own("ANTI_SKID"),
  brake1: ["BRAKE LEFT TEMPERATURE", "celsius"],
  brake2: ["BRAKE RIGHT TEMPERATURE", "celsius"],
  ice: ["STRUCTURAL ICE PCT", "percent"],
  standbyPitot: ["PITOT HEAT SWITCH:3", "enum"],
  autofeather: ours("FEATHER_AUTO_ARM", "PROP AUTO FEATHER ARMED:1", "bool"),
  autofeatherButton: own("FEATHER_AUTO"),                        // 1 is pressed in
  autopilot: guided("FGC_AP", "AUTOPILOT MASTER", "bool"),
  yawDamper: guided("FGC_YD", "AUTOPILOT YAW DAMPER", "bool"),
  director: guided("FGC_FD", "AUTOPILOT FLIGHT DIRECTOR ACTIVE", "bool"),
  // our flight guidance, 0 while the simulator's autopilot flies
  guidanceFail: own("FGC_FAIL"), tooFast: own("FGC_NOTE_OVSP_PROTECT"), powerMisfit: own("FGC_NOTE_FLCH_MISMANAGE"),
  servosOff: own("FGC_NOTE_SERVO_PWR_OFF"),
  dataFail: own("FGC_DATA_FAIL"), headingOff: own("FGC_NOTE_HDG_HLD_OFF"), lateralOff: own("FGC_NOTE_LAT_MODE_OFF"),
  verticalOff: own("FGC_NOTE_VERT_MODE_OFF"), yawOff: own("FGC_NOTE_YD_OFF"), trimFail: own("FGC_NOTE_EL_TRIM_FAIL"),
  loadHigh: own("FGC_NOTE_ELEV_LOAD"), allGone: own("FGC_NOTE_FD_GONE"), invalid: own("FGC_NOTE_CPL_INVALID"),
  oneAttitude: own("FGC_NOTE_ATT_DATA"), oneAirData: own("FGC_NOTE_ADC_DATA"), selfTest: own("FGC_NOTE_TEST"),
  wrongSource: own("FGC_NOTE_NAV_SOURCE"),
  // 1 is nose up or right, -1 the other way
  pitchMistrim: own("FGC_NOTE_EL_MISTRIM"), rollMistrim: own("FGC_NOTE_AIL_MISTRIM"),
  ...APU,
  door0: ["INTERACTIVE POINT OPEN:0", "percent"],                // entrance, cargo, service
  door1: ["INTERACTIVE POINT OPEN:1", "percent"],
  door2: ["INTERACTIVE POINT OPEN:2", "percent"],
  beacon: ["ELT ACTIVATED", "bool"],
  steeringOff: own("NWS"), ...LIMITER, ...CONTROLS,
  doorSwitch: own("FAIL_DOOR_SWITCH"),                           // a failure to set: a switch of a door is broken
  // the take-off configuration and phase: systems/sim/src/warnings/results.rs
  takeoffPhase: own("PHASE_TAKEOFF"), wrongFlaps: own("TO_CONF_FLAPS"), wrongTrim: own("TO_CONF_TRIM"),
  wrongProps: own("TO_CONF_PROPS"), wrongBrake: own("TO_CONF_BRAKE"), wrongFeather: own("TO_CONF_FEATHER"),
  crossFeed: own("FUEL_XFEED_FLOW_LEVEL"), crossFail: own("FUEL_XFEED_FAIL"), connected: own("FUEL_CONN_VLV"),
  hydMainOff: own("HYD_MAIN"), hydStandby: own("HYD_STBY_PUMP"), // 0 OFF, 1 AUTO, 2 MAN
  hydValve: own("HYD_VALVE"),                                    // 0 ALL, 1 AUTO, 2 ROLL
  ...HYDRAULICS,
  iceCycle: own("ICE_CYCLE"),                                    // 0 S, 1 OFF, 2 F
  iceSingle: own("ICE_SINGLE"), iceTest: own("ICE_DETECTOR_TEST"),
  cabinManual: own("PRESS_AUTO_MAN"), crossBleed: own("AIR_XBLEED"), // 1 LEVEL is open, PDF page 961
  oxygenOff: own("OXY_PAX_SUPPLY"),
  test1: own("TEST_MFD1"), test2: own("TEST_MFD2"),               // see self_test.ts
  groundFail: own("GPWS_FAIL"),
  ...SMOKE,
  ...REDS,
  uninhibited: own("INHIBIT_CANCEL"), maintained: own("SYSTEM_MAINT"), // from the other screens: mfd/menu.ts
  ...AVIONICS,                                                   // the reversion knobs too
} as const satisfies Readonly<Record<string, Source>>;

export type EachKey = keyof typeof EACH;
export type Side = Readonly<Record<EachKey, number>>;
export type Whole = Readonly<Record<keyof typeof ONE, number>>;
type Sided = { readonly [K in `${EachKey}${Two}`]: readonly [string, string] };

const KEYS = Object.keys(EACH) as EachKey[];
const sided: Record<string, Source> = {};
for (const key of KEYS) for (const n of [1, 2] as const) sided[key + n] = EACH[key](n);

export const SOURCES = { ...sided as Sided, ...ONE };
export type Seen = Values<typeof SOURCES>;

/** The values of one side, their keys without the figure. */
export function side(seen: Seen, n: Two): Side {
  const found: Partial<Record<EachKey, number>> = {};
  for (const key of KEYS) found[key] = seen[`${key}${n}`] as number;
  return found as Side;
}
/** The other way round, for samples: the same values for both sides, then what differs on the right. */
export function both(left: Side, right: Partial<Side> = {}): Record<keyof Sided, number> {
  const found: Record<string, number> = {};
  for (const key of KEYS) {
    found[key + 1] = left[key];
    found[key + 2] = right[key] ?? left[key];
  }
  return found as Record<keyof Sided, number>;
}
