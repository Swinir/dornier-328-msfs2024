// The tablet's made-up flights: what the module gives after a minute with these switches, engines and failures.
// Written to tablet/test/scenes.json by scenes.test.mjs.
import { load } from "./sim.mjs";

/** The simulator's gallons in each tank: 1 to 6 are inner, outer and feeder, left before right. */
const tanks = (...gallons) => Object.fromEntries(gallons.map((one, i) => ["FUELSYSTEM TANK QUANTITY:" + (i + 1), one]));
const both = values => Object.fromEntries([1, 2].flatMap(n =>
  Object.entries(values).map(([name, value]) => [`${name}:${n}`, value])));
const FULL = tanks(180, 180, 200, 200, 28, 28);
const STANDS = { "SIM ON GROUND": 1, "AMBIENT TEMPERATURE": 15, "TOTAL AIR TEMPERATURE": 15, "AMBIENT PRESSURE": 1013,
  "FUEL WEIGHT PER GALLON": 6.7, "GEAR CENTER POSITION": 1, "GEAR LEFT POSITION": 1, "GEAR RIGHT POSITION": 1,
  "GEAR HANDLE POSITION": 1, ...FULL };
/** The knobs whose middle is not 0. */
const KNOBS = { DO328_ELEC_TRU: 1, DO328_FUEL_XFEED: 1, DO328_REFUEL_QTY: 1, DO328_HYD_STBY_PUMP: 1, DO328_HYD_VALVE: 1,
  DO328_START_SELECTOR_LH: 1, DO328_START_SELECTOR_RH: 1, DO328_ENRICH_SOLENOID: 1, DO328_PROP_OVERSPEED_TEST: 1,
  DO328_TEST_NH_OVERSPEED: 1, DO328_TEST_AUX_PUMP: 1, DO328_AIR_TEMP_CABIN: 50, DO328_AIR_TEMP_COCKPIT: 50 };
const SHUT = { DO328_ELEC_INV_1: 1, DO328_ELEC_INV_2: 1, DO328_ELEC_ALT_LH: 1, DO328_ELEC_ALT_RH: 1 };
const LEVERS = { DO328_CONDITION_L: 100, DO328_CONDITION_R: 100 };

const batteries = both({ "ELECTRICAL MASTER BATTERY": 1 });
const plugged = { "EXTERNAL POWER AVAILABLE:1": 1, "EXTERNAL POWER ON:1": 1, "EXTERNAL POWER AVAILABLE:2": 1 };
const engines = { ...batteries, ...both({ "ELECTRICAL GENERATOR SWITCH": 1, "GENERAL ENG COMBUSTION": 1,
  "BLEED AIR ENGINE": 1, "TURB ENG CONDITION LEVER POSITION": 2 }) };
const running = { ...engines, ...both({ "TURB ENG N1": 80, "PROP MAX RPM PERCENT": 83, "TURB ENG MAX TORQUE PERCENT": 12,
  "TURB ENG ITT": 560, "PROP BETA": 14, "ENG FUEL FLOW PPH": 330 }) };
const cruise = { ...engines, ...both({ "TURB ENG N1": 95, "PROP MAX RPM PERCENT": 84, "TURB ENG MAX TORQUE PERCENT": 72,
  "TURB ENG ITT": 710, "PROP BETA": 38, "ENG FUEL FLOW PPH": 800, "GENERAL ENG THROTTLE LEVER POSITION": 80 }),
  "SIM ON GROUND": 0, "AMBIENT TEMPERATURE": -35, "TOTAL AIR TEMPERATURE": -17, "AMBIENT PRESSURE": 376,
  "AIRSPEED INDICATED": 210, "GEAR HANDLE POSITION": 0, "GEAR CENTER POSITION": 0, "GEAR LEFT POSITION": 0,
  "GEAR RIGHT POSITION": 0 };
/** The auxiliary power unit gives electricity and air on the ground, a minute after START. */
const unit = { DO328_APU_MASTER: 1, DO328_APU_START_PRESSED: 1, DO328_ELEC_GEN_APU: 0, DO328_AIR_BLEED_APU: 1,
  DO328_AIR_XBLEED: 1, DO328_AIR_PACK_LH: 0, DO328_AIR_PACK_RH: 0 };
/** The left engine stands, its propeller feathered. */
const dead = { "GENERAL ENG COMBUSTION:1": 0, "TURB ENG N1:1": 3, "PROP MAX RPM PERCENT:1": 0.5, "PROP BETA:1": 79,
  "TURB ENG MAX TORQUE PERCENT:1": 0, "TURB ENG ITT:1": 120, "ENG FUEL FLOW PPH:1": 0, "BLEED AIR ENGINE:1": 0,
  "GENERAL ENG STARTER:1": 0 };
const starting = { ...plugged, ...batteries, "GENERAL ENG STARTER:1": 1, "TURB ENG IGNITION SWITCH:1": 1,
  "GENERAL ENG COMBUSTION:1": 1, "TURB ENG N1:1": 34, "PROP MAX RPM PERCENT:1": 9, "TURB ENG ITT:1": 640,
  "PROP BETA:1": 30, "ENG FUEL FLOW PPH:1": 180, "TURB ENG CONDITION LEVER POSITION:1": 2 };

const flight = (given, own = {}, seconds = 60) => {
  const one = load({ ...STANDS, ...given });
  one.init(1n, 0), Object.assign(one.own, KNOBS), one.update(1n, 0.05);
  Object.assign(one.own, KNOBS, own);    // after the first step, in which the module puts the switches for the start
  for (let i = 0; i < seconds * 20; i++) one.update(1n, 0.05);
  return one.own;
};
const failed = (...names) => Object.fromEntries(names.map(name => ["DO328_FAIL_" + name, 1]));

export const scenes = () => ({
  cold: flight({}, SHUT),
  batteries: flight(batteries, SHUT),
  ground: flight({ ...batteries, ...plugged }, SHUT),
  start: flight(starting, { ...SHUT, DO328_CONDITION_L: 76.7, DO328_START_SELECTOR_LH: 0 }),
  apu: flight(batteries, { ...SHUT, ...unit }, 120),
  generators: flight(running, LEVERS),
  cruise: flight(cruise, LEVERS),
  trouble: flight(running, { ...LEVERS, ...failed("GEN_LH", "BAT_HOT_1", "SHORT_BUS_2", "INV_2"),
    DO328_BREAKER_A05: 1, DO328_BREAKER_B01: 1, DO328_BREAKER_D02: 1 }),
  // the left tanks are nearly empty and the crossfeed feeds the left engine; one pump has failed
  fuel: flight({ ...cruise, ...tanks(0, 150, 0, 170, 9, 28) }, { ...LEVERS, ...failed("ELPMP_RH", "FUEL_FILTER_RH"),
    DO328_FUEL_XFEED: 0 }),
  hydraulics: flight({ ...running, "FLAPS HANDLE INDEX": 1 }, { ...LEVERS, ...failed("HYD_LEAK", "NWS") }, 180),
  air: flight(cruise, { ...LEVERS, ...failed("BLEED_LEAK_LH", "PACK_RH", "CPCS_AUTO") }),
  engines: flight({ ...cruise, ...dead }, { ...LEVERS, ...failed("ECU_RH", "ENG_OIL_LH"), DO328_FEATHER_LH: 1,
    DO328_CONDITION_L: 0 }),
});
