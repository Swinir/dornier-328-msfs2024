/** The messages of bleed air, packs, cabin, ice protection and oxygen; see cautions.ts. Our systems tell the causes
 * (kit/air.ts). While they do not run, a few are estimated from the switches and the rest stays away. */
import { cabinOf, told } from "../kit/air.ts";
import { on, type Message } from "./message.ts";
import { type Plane, RUNS } from "./plane.ts";
import type { Side } from "./sources.ts";

const running = (one: Side) => one.nh >= RUNS;
/** Bleed air for the de-icing boots, estimated: the engine gives it and neither button shuts it off. */
const iceAir = (one: Side) => running(one) && on(one.bleed) && !on(one.iceBleedOff);
const deicing = (plane: Plane) => plane.iceCycle !== 1 || on(plane.iceSingle);
/** In flight a stopped engine's valves are no news any more. */
const news = (plane: Plane, one: Side) => on(plane.ground) || running(one);
/** Air for a side's pack, estimated: its own engine's, or the other one's through the open cross-bleed valve. */
const packAir = (plane: Plane, one: Side, other: Side) => running(one) && on(one.bleed)
  || on(plane.crossBleed) && running(other) && on(other.bleed);
const packRuns = (plane: Plane, one: Side, other: Side) =>
  told(plane) ? on(one.packOpen) : !on(one.packOff) && packAir(plane, one, other);
/** A part that has failed: kit/air.ts. */
const broken = (part: number) => part > 1.5;

export const AIR_CAUTIONS: readonly Message[] = [
  // bleed air, PDF page 963
  { words: "BLEED SOV FAIL", held: "123", page: 963,
    when: (plane, one, other) => [one, other].some(it =>
      news(plane, it) && (broken(it.highValve) || broken(it.mainValve))) },
  { words: "X-BLEED FAIL", held: "23", page: 963, when: plane => broken(plane.crossValve) },
  { words: "# BLEED LEAK", each: "LR", held: "23", page: 963, when: (_plane, one) => on(one.bleedLeak) },
  // packs, fans and cabin
  { words: "# PACK FAIL", each: "LR", held: "2", page: 122,
    when: (_plane, one) => on(one.bleedHot) || on(one.bleedPressed) || on(one.packHot) },
  { words: "HX FAN FAIL", held: "23", page: 122, when: (_plane, one, other) => on(one.packFan) || on(other.packFan) },
  { words: "REC FAN FAIL", held: "123", page: 123, when: plane => on(plane.mixingFail) },
  { words: "EFIS FAN FAIL", held: "123", page: 122, when: plane => on(plane.efisFanFail) },
  { words: "AVIONIC FAN FAIL", held: "123", page: 121, when: plane => on(plane.avionicFanFail) },
  { words: "CAB DIFF PRSS", held: "23", page: 122,
    when: plane => {
      const { pressure } = cabinOf(plane);
      return on(plane.ground) ? pressure > 0.725 : pressure > 6.9 || pressure < -0.2;
    } },
  { words: "CPCS AUTO FAIL", held: "2", page: 122, when: plane => on(plane.cpcsFail) },
  { words: "CPCS MISCOMPARE", held: "123", page: 122, when: plane => on(plane.cpcsDiffers) },
  // ice protection, PDF pages 429 to 431
  { words: "AIRFOIL DEICE FAIL", held: "12", page: 429,
    when: (plane, one, other) => told(plane) ? on(plane.airfoilFail)
      : deicing(plane) && !iceAir(one) && !iceAir(other) },
  { words: "DEICE SENS FAIL", held: "23", page: 429,
    when: (_plane, one, other) => on(one.iceBlind) || on(other.iceBlind) },
  { words: "ICE DETECTOR FAIL", held: "123", page: 429, when: plane => on(plane.detectorFail) },
  { words: "# DEICE PRSS LOW", each: "LR", held: "23", page: 430,          // not with the button out at rest: estimate
    when: (plane, one) => !plane.stopped && (told(plane) ? on(one.iceLow) && (deicing(plane) || !on(one.iceBleedOff))
      : deicing(plane) && !iceAir(one)) },
  { words: "# ELEV HEAT FAIL", each: "LR", held: "12", page: 430, when: (_plane, one) => on(one.hornFail) },
  { words: "# ENG DEICE FAIL", each: "LR", held: "12", page: 430,
    when: (plane, one) => news(plane, one) && (told(plane) ? broken(one.intakeBoot) : on(one.intake) && !iceAir(one)) },
  { words: "# PROP HEAT", each: "LR", held: "123", page: 430,
    when: (plane, one) => told(plane) ? on(one.propFail)
      : one.propHeat !== 1 && one.np < 46 || one.propHeat === 0 && plane.outside > 10 },
  { words: "PITOT # HEAT FAIL", each: "12", held: "12", page: 430,
    when: (_plane, one) => !on(one.pitot) || on(one.pitotFail) },
  { words: "PITOT S HEAT FAIL", held: "12", page: 430,
    when: plane => !on(plane.standbyPitot) || on(plane.standbyPitotFail) },
  { words: "PITOT HEAT OFF", held: "1", page: 430,
    when: (plane, one, other) => !plane.stopped && [one.pitot, other.pitot, plane.standbyPitot].some(it => !on(it)) },
  { words: "TAT HEAT FAIL", held: "123", page: 430, when: plane => on(plane.thermometerFail) },
  { words: "WSHLD HEAT FAIL", held: "12", page: 431,
    when: (_plane, one, other) => on(one.screenFail) || on(other.screenFail) },
  // oxygen
  { words: "OXY QTY FAIL", held: "23", page: 933, when: plane => on(plane.oxygenBlind) },
  { words: "OXY QTY LOW", held: "23", page: 933, when: plane => on(plane.oxygenLittle) },
];

export const AIR_ADVISORIES: readonly Message[] = [
  // the message stays for five minutes after the last ice (page 446)
  { words: "ICE DETECTED", held: "12", page: 431, stay: 300,
    when: (plane, one, other) => told(plane) ? on(plane.detected)
      : on(plane.iceTest) || plane.ice > 1 && (!on(plane.ground) || one.np >= RUNS && other.np >= RUNS) },
  { words: "AIR COND ON", held: "123", page: 121,
    when: (plane, one, other) => on(plane.ground) && (told(plane) || !plane.stopped)
      && (packRuns(plane, one, other) || packRuns(plane, other, one)) },
  { words: "# PACK INOP", each: "LR", held: "123", page: 123,
    when: (plane, one, other) => !(on(plane.ground) && plane.stopped) && !packRuns(plane, one, other) },
  { words: "CPCS CTRL MODE MAN", held: "2", page: 122, when: plane => on(plane.cabinManual) },
  { words: "NO VALID LAND ELEV", held: "2", page: 123,                     // none is wanted by hand: estimate
    when: plane => !on(plane.elevationSet) && !on(plane.cabinManual) },
  { words: "OXY-PAX OFF", held: "", page: 671, when: plane => on(plane.oxygenOff) },
  { words: "OXY DROP OUT AUTO", held: "2", page: 933,                      // reminds the crew to switch it off
    when: plane => on(plane.elevationSet) && plane.elevation > 13000 && plane.altitude < 15000
      && cabinOf(plane).altitude > 9000 && !on(plane.oxygenOff) },
];
