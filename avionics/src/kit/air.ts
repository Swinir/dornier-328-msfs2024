/** What bleed air, packs, cabin, ice protection and oxygen tell: systems/sim/src/air/results.rs. While that module does
 * not run, `systems` is 0 and the screens estimate from the switches and the simulator's own cabin. */
import type { Colour } from "./colours.ts";
import type { Source } from "./display.ts";

type Two = 1 | 2;
const own = (name: string): Source => [`L:DO328_${name}`, "number"];

/** What there is once for each side: # is LH or RH. A part is 0 at rest, 1 at work and 2 when it has failed. */
const PAIRS = {
  bleedLeak: "BLEED_#_LEAK", bleedHot: "BLEED_#_OVHT", bleedPressed: "BLEED_#_OVPRSS",
  highValve: "BLEED_#_HP", mainValve: "BLEED_#_MAIN",
  packOpen: "PACK_#_OPEN", packHot: "PACK_#_OVHT", packFan: "PACK_#_FAN_FAIL",
  packStarved: "PACK_#_NO_APU",
  intakeBoot: "ICE_BOOT_INTAKE_#", iceLow: "ICE_AIR_#_LOW", iceBlind: "ICE_AIR_#_SENS_FAIL",
  propFail: "ICE_PROP_#_FAIL", hornFail: "ICE_HORNS_#_FAIL", pitotFail: "ICE_PITOT_#_FAIL",
  screenFail: "ICE_WINDSHIELD_#_FAIL", frontPane: "ICE_PANE_FRONT_#", sidePane: "ICE_PANE_SIDE_#",
} as const;
type Pair = keyof typeof PAIRS;
const PAIR_KEYS = Object.keys(PAIRS) as Pair[];
const of = (key: Pair) => (n: Two): Source => own(PAIRS[key].replace("#", n === 1 ? "LH" : "RH"));

/** An object of keys and what belongs to each. The screens' browser is too old for Object.fromEntries. */
function filled<K extends string, V>(keys: readonly K[], make: (key: K) => V): Record<K, V> {
  const found = {} as Record<K, V>;
  for (const key of keys) found[key] = make(key);
  return found;
}
/** For a table that adds the figure itself. */
export const AIR_EACH: Readonly<Record<Pair, (n: Two) => Source>> = filled(PAIR_KEYS, of);
type Sided<V> = { readonly [K in `${Pair}${Two}`]: V };
/** Both sides with the figure behind the key: bleedLeak1. */
function twice<V>(make: (key: Pair, n: Two) => V): Sided<V> {
  const found: Record<string, V> = {};
  for (const key of PAIR_KEYS) for (const n of [1, 2] as const) found[key + n] = make(key, n);
  return found as Sided<V>;
}
export const AIR_PAIRS = twice((key, n) => of(key)(n)) as Sided<readonly [string, "number"]>;

/** The pressure in the cabin, for all who show it: the simulator's own, and ours. */
export const CABIN = {
  systems: own("SYSTEMS_STEPS"),
  cabinAltitude: ["PRESSURIZATION CABIN ALTITUDE", "feet"], ownAltitude: own("CABIN_ALT"),
  cabinRate: ["PRESSURIZATION CABIN ALTITUDE RATE", "feet per minute"], ownRate: own("CABIN_RATE"),
  cabinPressure: ["PRESSURIZATION PRESSURE DIFFERENTIAL", "psi"], ownPressure: own("CABIN_PSI"),
} as const satisfies Readonly<Record<string, Source>>;

/** What there is once. */
export const AIR_ONE = {
  ...CABIN,
  crossValve: own("BLEED_CROSS"), mixingFail: own("REC_FAN_FAIL"), efisFanFail: own("AIR_EFIS_FAN_FAIL"),
  avionicFanFail: own("AIR_AVIONIC_FAN_FAIL"), cabinHeat: own("CABIN_TEMP"), cockpitHeat: own("COCKPIT_TEMP"),
  cpcsFail: own("CPCS_AUTO_FAIL"), cpcsDiffers: own("CPCS_MISCOMPARE"),
  // the window of the pressure panel sends both: small/landing.ts
  elevation: own("LAND_ELEV"), elevationSet: own("LAND_ELEV_SET"),
  // outer wing; left outer and right inner tail with the upper fin; the other halves with the lower fin; middle; inner
  boot1: own("ICE_BOOT_1"), boot2: own("ICE_BOOT_2"), boot3: own("ICE_BOOT_3"), boot4: own("ICE_BOOT_4"),
  boot5: own("ICE_BOOT_5"), airfoilFail: own("ICE_AIRFOIL_FAIL"), standbyPitotFail: own("ICE_PITOT_STBY_FAIL"),
  thermometerFail: own("ICE_TAT_FAIL"), detected: own("ICE_DETECTOR_TEST_ICE"),
  detectorFail: own("ICE_DETECTOR_TEST_FAIL"),
  oxygen: own("OXY_PERCENT"), oxygenFlows: own("OXY_PAX_FLOW"), oxygenLittle: own("OXY_QTY_LOW"),
  oxygenBlind: own("OXY_QTY_FAIL"), crewLow: own("OXY_CREW_LOW"), paxLow: own("OXY_PAX_LOW"),
} as const satisfies Readonly<Record<string, Source>>;

type Once = Readonly<Record<keyof typeof AIR_ONE, number>>;
type Cabin = Readonly<Record<keyof typeof CABIN, number>>;

/** Whether the module runs. */
export const told = (now: Pick<Once, "systems">): boolean => now.systems > 0;

/** Feet, feet a minute and psi. */
export const cabinOf = (now: Cabin): { readonly altitude: number; readonly rate: number; readonly pressure: number } =>
  told(now) ? { altitude: now.ownAltitude, rate: now.ownRate, pressure: now.ownPressure }
    : { altitude: now.cabinAltitude, rate: now.cabinRate, pressure: now.cabinPressure };

/** Made-up values: the module does not run. A landing elevation is set. */
export const SILENT_EACH = filled(PAIR_KEYS, () => 0);
export const SILENT_ONE: Omit<Once, "cabinAltitude" | "cabinRate" | "cabinPressure"> =
  { ...filled(Object.keys(AIR_ONE) as (keyof Once)[], () => 0), elevation: 1500, elevationSet: 1 };
/** Made-up values: it runs, high up with the engines at work, and all is well. */
export const HEALTHY_EACH = { ...SILENT_EACH, mainValve: 1, packOpen: 1, frontPane: 1, sidePane: 1 };
/** The same for a table with both sides. */
export const SILENT_PAIRS = twice(() => 0), HEALTHY_PAIRS = twice(key => HEALTHY_EACH[key]);
export const HEALTHY_ONE: typeof SILENT_ONE = { ...SILENT_ONE, systems: 100, ownAltitude: 5300, ownPressure: 6.6,
  cabinHeat: 22, cockpitHeat: 21, oxygen: 100 };

/** The colours of the cabin's altitude and of its rate, on the engine display as on the system page: AOM volume 2,
 * PDF pages 125 and 641. */
export const cabinColours = (altitude: number, rate: number): { readonly heights: Colour; readonly rates: Colour } => ({
  heights: altitude < -1500 || altitude >= 9500 ? "red" : "white",
  rates: Math.abs(rate) < 1000 ? "white" : Math.abs(rate) < 2500 ? "amber" : "red",
});
