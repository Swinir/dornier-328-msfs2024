/** The system pages: what they say for given switches and values. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { isDeepStrictEqual } from "node:util";
import type { Page } from "../src/kit/pages.ts";
import { choices } from "../src/mfd/choices.ts";
import { left, quantity, split, used } from "../src/mfd/fuel.ts";
import { mfd } from "../src/mfd/mfd.ts";
import { HEALTHY_ONE, HEALTHY_PAIRS } from "../src/kit/air.ts";
import { HEALTHY } from "../src/kit/hydraulics.ts";
import { flat, type Part, valve } from "../src/mfd/parts.ts";
import { SAMPLES } from "../src/mfd/samples.ts";
import type { Now } from "../src/mfd/sources.ts";
import { truFails } from "../src/mfd/sys_electr.ts";
import { rating } from "../src/mfd/sys_engine.ts";
import { hydraulics } from "../src/mfd/sys_hydr.ts";
import { bits } from "../src/mfd/sys_maint.ts";
import { system } from "../src/mfd/systems.ts";

const parts = (page: Page, more: Partial<Now> = {}, sample: keyof typeof SAMPLES = "map"): Part[] =>
  flat(system({ ...SAMPLES[sample], ...more }, choices(page)) ?? []);
/** The colour of some words on a page, undefined when they are not there. */
const seen = (text: string, page: Page, more: Partial<Now> = {}, sample: keyof typeof SAMPLES = "map") => {
  const found = parts(page, more, sample).find(part => part.kind === "words" && part.words === text);
  return found && (found.how.colour ?? "white");
};

test("FLIGHT CONTROL: rudder limiter and flaps", () => {
  assert.equal(seen("RUDDER LIMITED", "FLIGHT CONTROL", { ias: 170 }), "cyan");
  assert.equal(seen("RUDDER NOT LIMITED", "FLIGHT CONTROL", { ias: 150 }), "cyan");
  assert.equal(seen("RUDDER NOT LIMITED", "FLIGHT CONTROL", { ias: 170, rudderFree: 1 }), undefined);
  assert.equal(seen("RUDDER MAN UNLIMIT", "FLIGHT CONTROL", { ias: 170, rudderFree: 1 }), "cyan");
  assert.equal(seen("RUDDER LIMIT FAIL", "FLIGHT CONTROL", { rudderBroken: 1 }), "amber");
  assert.equal(seen("FLAP ASYM", "FLIGHT CONTROL", { flap1: 8, flap2: 12 }), "amber");
  assert.equal(seen("FLAP CTRL FAIL", "FLIGHT CONTROL", { flap1: 8, flap2: 12 }), "amber");
  assert.equal(seen("FLAP ASYM", "FLIGHT CONTROL", { flap1: 8.6, flap2: 12 }), undefined);
  assert.equal(seen("12", "FLIGHT CONTROL", { flap1: 12, flap2: 12, lever: 1 }), "white");
});

test("FLIGHT CONTROL: parted surfaces, the trim's speed and its two tabs", () => {
  const page = "FLIGHT CONTROL", bars = (more: Partial<Now>) =>
    parts(page, more).filter(part => part.kind === "line" && part.how.colour === "amber").length;
  assert.deepEqual([seen("AIL DISCONNECT", page), seen("AIL DISCONNECT", page, { aileronsParted: 1 })],
    [undefined, "amber"]);
  assert.deepEqual([seen("ELEV DISCONNECT", page, { elevatorsParted: 1 }), seen("PITCH TRIM ASYM", page, { tabsApart: 1 })],
    ["amber", "amber"]);
  assert.ok(bars({ aileronsParted: 1 }) > bars({}), "the bar between them turns amber");
  // PDF page 330: blue when it is the right one for the speed
  assert.deepEqual([seen("TRIM SPEED FAST", page, { ias: 180 }), seen("TRIM SPEED SLOW", page, { ias: 220 }),
    seen("TRIM SPEED FAST", page, { ias: 220, trimFast: 1 }), seen("TRIM SPEED SLOW", page, { ias: 180, trimSlow: 1 })],
    ["cyan", "cyan", "amber", "amber"]);
});

test("FLIGHT CONTROL: the limiter remembers while another page is open", () => {
  const chosen = choices("FUEL");
  const look = (more: Partial<Now>) => flat(system({ ...SAMPLES.map, ...more }, chosen) ?? []);
  look({ ias: 170 });
  look({ ias: 170, rudderFed: 0 });
  look({ ias: 140, rudderFed: 0 });
  chosen.page = "FLIGHT CONTROL";
  const found = look({ ias: 140, rudderFed: 0 }).find(part => part.kind === "words" && part.words === "RUDDER LIMITED");
  assert.equal(found?.how.colour, "amber");
});

test("ENGINE: the mode and the torque are those chosen on the menu of the EICAS", () => {
  assert.equal(seen("CLB", "ENGINE", { rating: 2, torqueAsked: 85 }), "cyan");
  assert.equal(seen("85.0", "ENGINE", { rating: 2, torqueAsked: 85 }), "white");
  assert.equal(seen("104.5", "ENGINE", { nh1: 102.1 }), "red");
  assert.equal(seen("104.3", "ENGINE", { nh1: 101.9 }), "white");
});

test("ENGINE: limits colour the figures", () => {
  assert.equal(seen("812", "ENGINE", { itt1: 812 }), "amber");
  assert.equal(seen("812", "ENGINE", { itt1: 812, nh1: 40 }), "amber");
  assert.equal(seen("870", "ENGINE", { itt1: 870 }), "red");
  assert.equal(seen("870", "ENGINE", { itt1: 870, nh1: 40 }), "amber");
  assert.equal(seen("PRSS LOW", "ENGINE", { feed1: 0 }), "amber");
  assert.equal(seen("PRSS LOW", "ENGINE", {}, "ground"), undefined);
  assert.equal(seen("CRZ", "ENGINE"), "cyan");
});

test("the allowed torque meets the manual's example and never passes 100", () => {
  assert.ok(Math.abs(rating({ ...SAMPLES.map, altitude: 13990, outside: -12 }).torque - 97) < 1);
  assert.equal(rating({ ...SAMPLES.map, altitude: 0, outside: 15 }).torque, 100);
});

test("fuel fills the feeder first and the inner tank last", () => {
  assert.deepEqual(split(60), { feeder: 60, outer: 0, inner: 0 });
  assert.deepEqual(split(718), { feeder: 85, outer: 633, inner: 0 });
  assert.deepEqual(split(1708), { feeder: 85, outer: 633, inner: 990 });
});

test("fuel used can be reset, and counts from zero again after a new start", () => {
  assert.equal(used({ ...SAMPLES.map, used1: 279, usedFrom1: 200 }, 1), 79);
  assert.equal(used({ ...SAMPLES.map, used1: 5, usedFrom1: 200 }, 1), 5);
});

test("FUEL SET: a second push on FUEL, LMAN sets the count and CALC shows it", () => {
  const shown = mfd(1), memory = shown.start(), at = (more: Partial<Now> = {}) =>
    shown.step({ ...SAMPLES.map, ...more }, memory, 0.1);
  for (const key of ["key3", "key4", "key4", "key1"]) { at(); at({ [key]: 1 }); }
  at();
  const { send, menu } = at({ knob: 2 });
  assert.equal(menu.title, "FUEL SET");
  assert.deepEqual([menu.labels[0].mark, menu.labels[0].full], ["*", true]);
  assert.deepEqual(send, [["L:DO328_FUEL_COUNTED_LH", "number", 880 + 20 + 279]]);
  const now = { ...SAMPLES.map, counted1: 1179, used1: 300 };
  assert.equal(left(now, 1), 879);
  assert.equal(quantity(now, 1), 880);
  assert.equal(quantity({ ...now, calculated: 1 }, 1), 879);
  assert.equal(quantity({ ...now, calculated: 1 }, 2), undefined);
  at({ knob: 2 });
  assert.equal(at({ knob: 2, key2: 1 }).send.length, 2);    // RESET USED for both sides
});

test("FUEL: pumps, valves and the low feeder", () => {
  assert.equal(seen("ELPMP ON", "FUEL", { pump1: 1 }), "cyan");
  // PDF page 378: switched off is blue, failed and still pushing across are amber
  assert.equal(seen("JETPMP OFF", "FUEL", { jetOff2: 1 }), "cyan");
  assert.equal(seen("JETPMP FAIL", "FUEL", { jetFail2: 1 }), "amber");
  assert.equal(seen("ELPMP ON", "FUEL", { pump1: 1, pumpAcross1: 1 }), "amber");
  assert.equal(seen("FAIL", "FUEL"), undefined);
  assert.equal(seen("FAIL", "FUEL", { crossFail: 1 }), "amber");
  assert.equal(seen("FAIL", "ENGINE", { valveFail1: 1 }), "amber");
  assert.equal(seen("4000", "FUEL", { chosen: 4000 }), "white");
  // in the feeder amber, in the sum below it white
  assert.ok(parts("FUEL", { feeder1: 60 }).some(part => part.kind === "words" && part.words === "60"
    && part.how.colour === "amber"));
});

test("FUEL: a failed gauge takes the drawing of the tanks away", () => {
  assert.equal(seen("633", "FUEL", { fuelShown1: 1, fuelShown2: 1 }), undefined);
  assert.deepEqual([seen("KG C", "FUEL", { fuelShown1: 1 }), seen("880", "FUEL", { fuelShown1: 1 })],
    ["white", "amber"]);
  assert.equal(quantity({ ...SAMPLES.map, fuelShown1: 2 }, 1), undefined);
  assert.equal(seen("----", "FUEL", { fuelShown1: 2 }), "amber");
});

test("ELECTR: each bus has its own colour, and the transformer rectifier fails only when asked for", () => {
  assert.equal(seen("0.0", "ELECTR", { main2: 0 }), "amber");
  assert.equal(seen("0.0", "ELECTR"), undefined);
  assert.deepEqual([truFails(SAMPLES.map), truFails({ ...SAMPLES.map, truSwitch: 0 }),
    truFails({ ...SAMPLES.map, truSwitch: 0, tru: 1 })], [false, true, false]);
});

test("ELECTR: a generator fails only when it should run", () => {
  const fails = (more: Partial<Now>, sample: "map" | "ground" = "map") => parts("ELECTR", more, sample)
    .filter(part => part.kind === "words" && part.words === "FAIL" && part.y < 300).length;
  assert.deepEqual([fails({}), fails({ genFail1: 1 }), fails({}, "ground")], [0, 1, 0]);
  assert.equal(seen("420", "ELECTR", { amps1: 420 }), "amber");
  assert.equal(seen("EXT", "ELECTR"), undefined);
  assert.equal(seen("EXT", "ELECTR", {}, "ground"), "white");
});

test("HYDR: the standby pump takes over, and the priority valve keeps the spoilers", () => {
  assert.equal(hydraulics(SAMPLES.map).standby, false);
  assert.equal(hydraulics({ ...SAMPLES.map, mainOff: 1 }).standby, true);
  assert.equal(hydraulics({ ...SAMPLES.map, mainOff: 1, standby: 0 }).spoilersOnly, true);
  assert.equal(seen("PMP INOP", "HYDR", { mainOff: 1 }), "cyan");
  assert.equal(seen("PMP CONT", "HYDR", { mainOff: 1 }), "cyan");
  assert.equal(seen("BRK TEMP HIGH", "HYDR", { brake2: 500 }), "amber");
});

test("HYDR: what our systems tell goes before the estimate", () => {
  const { main, standby, press, spoilersOnly } = hydraulics(SAMPLES.leak);
  assert.deepEqual([main, standby, press, spoilersOnly], [true, true, 2880, true]);
  const told = (text: string) => seen(text, "HYDR", {}, "leak");
  assert.deepEqual(["PMP CONT", "QTY LOW", "ACCU PRSS LOW", "HANDPMP COVER OPEN", "NWS FAIL", "1790", "2880"].map(told),
    ["cyan", "amber", "amber", "amber", "amber", "amber", "white"]);
  // without power the pump is off however its selector stands
  assert.equal(seen("PMP OFF", "HYDR", { hydStandbyOff: 1, hydStandbyRuns: 0, standby: 1 }, "leak"), "cyan");
  assert.equal(seen("FLAP CTRL FAIL", "FLIGHT CONTROL", {}, "leak"), "amber");
});

test("HYDR: a brake is hot from 135 degrees", () => {
  assert.equal(seen("BRK TEMP HIGH", "HYDR", { brake1: 120, brake2: 120 }), undefined);
  assert.equal(seen("BRK TEMP HIGH", "HYDR", { brake1: 130 }), "amber");       // the inner ones are warmer
});

test("HYDR: the magenta line warns before a brake is hot, and a dead probe shows nothing", () => {
  const brake = (more: Partial<Now>) => {
    const all = parts("HYDR", { brakeTrend1: 0, brakeHeat2: 20, brakeTrend2: 0, brakeDead3: 0, ...more }, "leak");
    return { hot: all.some(part => part.kind === "words" && part.words === "BRK TEMP HIGH"),
      lines: all.filter(part => part.kind === "line" && part.how.colour === "magenta").length,
      dashes: all.filter(part => part.kind === "words" && part.words === "---").length };
  };
  assert.deepEqual(brake({ brakeHeat1: 115 }), { hot: false, lines: 0, dashes: 0 });
  assert.deepEqual(brake({ brakeHeat1: 115, brakeTrend1: 10 }), { hot: false, lines: 1, dashes: 0 });
  assert.deepEqual(brake({ brakeHeat1: 115, brakeTrend1: 60 }), { hot: true, lines: 1, dashes: 0 });
  assert.deepEqual(brake({ brakeHeat1: 160, brakeTrend1: -60 }), { hot: true, lines: 1, dashes: 0 });
  assert.deepEqual(brake({ brakeHeat1: 300, brakeDead1: 1 }), { hot: false, lines: 0, dashes: 1 });
});

test("HYDR: the switches of the gear have a line each", () => {
  const note = (more: Partial<Now>) => ["LEV", "LOCK", "WOW", "BYPASS"]
    .filter(word => seen(`PROXI ${word} FAIL`, "HYDR", { levelSwitch: 0, ...more }, "leak") === "amber");
  assert.deepEqual([note({ lockSwitch: 1 }), note({ weightSwitch: 1 }), note({ bypassSwitch: 1, levelSwitch: 1 })],
    [["LOCK"], ["WOW"], ["LEV", "BYPASS"]]);
  assert.equal(seen("PROXI SYS FAIL", "HYDR", { switchUnit: 1 }, "leak"), "amber");
  assert.equal(seen("NWS BYPASS FAIL", "HYDR", { bypassFail: 1 }, "leak"), "amber");
});

test("ECS: no figures in manual, and air from the other side", () => {
  assert.ok(seen("---", "ECS", { cabinManual: 1 }));
  assert.equal(seen("---", "ECS"), undefined);
  assert.equal(seen("HIGH", "ECS", { high: 1 }), "cyan");
});

test("ICE PROTECT: the words of the selectors", () => {
  assert.ok(seen("OFF", "ICE PROTECT"));
  assert.ok(seen("SLOW", "ICE PROTECT", { iceCycle: 0 }));
  assert.ok(seen("FAST", "ICE PROTECT", { iceCycle: 2 }));
  assert.ok(seen("SINGLE", "ICE PROTECT", { iceSingle: 1 }));
  assert.equal(seen("ICE DETECTED", "ICE PROTECT", { ice: 3 }), "cyan");
});

test("CPCS: cabin limits", () => {
  assert.equal(seen("9500", "CPCS OXYGEN", { cabinAltitude: 9510 }), "red");
  assert.equal(seen("MAX CABIN ALT", "CPCS OXYGEN", { cabinAltitude: 9510 }), "red");
  assert.equal(seen("MAX CABIN ALT", "CPCS OXYGEN", { cabinAltitude: 9490 }), undefined);
  assert.equal(seen("7.10", "CPCS OXYGEN", { cabinPressure: 7.1 }), "amber");
  assert.equal(seen("7.60", "CPCS OXYGEN", { cabinPressure: 7.6 }), "red");
  assert.equal(seen("1500", "CPCS OXYGEN", { cabinRate: 1500 }), "amber");
  assert.equal(seen("PAX OFF", "CPCS OXYGEN", { oxygenOff: 1 }), "cyan");
});

test("ECS, ICE PROTECT and CPCS: what our systems tell goes before the estimates", () => {
  const well = { ...HEALTHY_PAIRS, ...HEALTHY_ONE };
  const amber = (page: Page, more: Partial<Now>) => parts(page, { ...well, ...more })
    .flatMap(part => part.kind === "words" && part.how.colour === "amber" ? [part.words] : []);
  for (const page of ["ECS", "ICE PROTECT", "CPCS OXYGEN"] as const) assert.deepEqual(amber(page, {}), []);
  assert.ok(seen("22", "ECS", well) && seen("21", "ECS", well));
  assert.deepEqual(amber("ECS", { mainValve1: 2, highValve2: 2, crossValve: 2 }), ["FAIL", "FAIL", "FAIL"]);
  assert.deepEqual(amber("ECS", { bleedLeak1: 1, bleedHot2: 1, packHot1: 1, packFan2: 1, bleedPressed1: 1 }).sort(),
    ["HX FAN FAIL", "LEAK", "OVHT", "OVPRSS", "PACK OVHT"]);
  assert.deepEqual(amber("ICE PROTECT", { iceSingle: 1, airfoilFail: 1 }), ["SINGLE FAIL"]);
  const icy = { propFail1: 1, frontPane2: 2, iceLow1: 1, iceBlind2: 1, detectorFail: 1 };
  assert.deepEqual(amber("ICE PROTECT", icy).sort(), ["FAIL", "FAIL", "ICE DETECTOR FAIL", "PRSS LOW", "SENS FAIL"]);
  // section 2 fills the left outer and the right inner tail and the upper fin
  const full = parts("ICE PROTECT", { ...well, boot2: 1 }).flatMap(part =>
    part.kind === "shape" && part.how.fill === "green" && part.places[0][1] > 600 ? [part.places] : []);
  assert.deepEqual(full.map(([[left], [right]]) => (left + right) / 2), [231, 413, 355]);
  assert.deepEqual(amber("CPCS OXYGEN", { cpcsFail: 1, cpcsDiffers: 1, oxygenLittle: 1 }),
    ["AUTO CTRL FAIL", "MISCOMPARE", "OXY QTY LOW"]);
  assert.equal(seen("PAX PRSS LOW", "CPCS OXYGEN", { ...well, paxLow: 1 }), "red");
  assert.equal(seen("5300", "CPCS OXYGEN", well), "white");
  assert.equal(seen("1500", "CPCS OXYGEN", well), "green");
  assert.equal(seen("-----", "CPCS OXYGEN", { ...well, elevationSet: 0 }), "white");
});

test("DOORS: red and named when open", () => {
  assert.equal(seen("OPEN", "DOORS"), undefined);
  assert.equal(seen("OPEN", "DOORS", { door2: 40 }), "red");
  assert.equal(parts("DOORS", {}, "ground").filter(part => part.kind === "words" && part.words === "OPEN").length, 3);
});

test("SYS MAINT keeps the hottest brakes until they are reset by a long push", () => {
  const shown = mfd(1, "SYS MAINT"), memory = shown.start(), { chosen } = memory.controls;
  shown.step({ ...SAMPLES.map, brake1: 400 }, memory, 0.1);
  shown.step(SAMPLES.map, memory, 0.1);
  assert.equal(chosen.hottest[0], 400);
  for (let i = 0; i < 35; i++) shown.step({ ...SAMPLES.map, key3: 1 }, memory, 0.1);
  assert.equal(chosen.menu, "MAX BRAKE TEMP RESET");
  shown.step(SAMPLES.map, memory, 0.1);
  shown.step({ ...SAMPLES.map, key1: 1 }, memory, 0.1);
  assert.deepEqual([chosen.hottest[0], Math.round(chosen.hottest[1])], [40, 424]);
});

test("SYS MAINT: the elevator's trim motor and the proximity switch unit", () => {
  const motor = (value: number) => seen("ELEV TRIM MOTOR FAIL", "SYS MAINT", { trimMotor: value });
  assert.deepEqual([motor(0), motor(1), motor(2), motor(3)], [undefined, "amber", "amber", undefined], "3 is a plan");
  assert.equal(seen("PROXI MAINT", "SYS MAINT", { switchUnit: 1 }), "green");
});

test("SYS MAINT: the pressure controller's fault in blue, its silent data bus in amber", () => {
  assert.equal(seen("AUTO CTRL MAINT", "SYS MAINT", { cpcsDiffers: 1 }), "cyan");
  assert.equal(seen("BACKUP INSTRUMENTS", "SYS MAINT", { cpcsDiffers: 1 }), undefined);
  assert.equal(seen("BACKUP INSTRUMENTS", "SYS MAINT", { cpcsFail: 1 }), "amber");
  assert.equal(seen("AUTO CTRL MAINT", "SYS MAINT", { cpcsFail: 1 }), "cyan");
});

test("SYS MAINT names the low pressure fuel filter that is blocked; the FUEL page has the other one alone", () => {
  assert.equal(seen("L LP FILTER", "SYS MAINT", { lpFilter1: 1 }), "amber");
  assert.equal(seen("R LP FILTER", "SYS MAINT", { lpFilter1: 1 }), undefined);
  assert.equal(seen("HP FILTER", "FUEL", { lpFilter1: 1 }), undefined);
});

test("SENSOR DATA is for the ground, and its words have sixteen bits", () => {
  assert.equal(system(SAMPLES.map, choices("SENSOR DATA")), undefined);
  assert.ok(system(SAMPLES.ground, choices("SENSOR DATA")));
  assert.equal(system({ ...SAMPLES.ground, ...HEALTHY, weightWrong: 1 }, choices("SENSOR DATA")), undefined);
  assert.deepEqual([bits(5), bits(1e9), bits(-3)],
    ["0000 0000 0000 0101", "1111 1111 1111 1111", "0000 0000 0000 0000"]);
});

test("ELECTR: an alternator fails as its button says, and alternating ground power shows on the ground", () => {
  // off for want of alternators that turn is no failure: on ground power, or switched off
  assert.equal(seen("FAIL", "ELECTR", { alternator1: 0 }), undefined);
  assert.equal(seen("FAIL", "ELECTR", { alternator1: 0, altFail1: 1 }), "amber");
  const told = (more: Partial<Now>) => parts("ELECTR", more)
    .filter(part => part.kind === "words" && part.y > 400 && (part.words === "ON" || part.words === "OFF"))
    .map(part => part.kind === "words" && part.words);
  assert.deepEqual([told({ ground: 1, externalAc: 1 }), told({ ground: 1 }), told({ ground: 0 })],
    [["ON"], ["OFF"], []]);
});

test("APU: why its control shut it down", () => {
  for (const [apuTrip, words] of [[1, "OVERSPEED"], [2, "OVERSPEED EGT"], [3, "OIL PRESS LOW"]] as const) {
    assert.equal(seen(words, "APU", { apuTrip }), "amber");
    assert.equal(seen(words, "APU"), undefined);
  }
});

test("ECS: the left pack is on high with the right bleed off, and a valve shows what is asked of it", () => {
  // quick reference handbook, PDF page 227
  assert.equal(seen("HIGH", "ECS", { systems: 100, bleed2: 0 }), "cyan");
  const shows = (more: Partial<Now>) => {
    const all = parts("ECS", more);
    return valve(102, 422, true, "up", "green", 24).every(wanted => all.some(it => isDeepStrictEqual(it, wanted)));
  };
  // AOM volume 2, PDF page 134: the selected position, not what the valve does
  assert.equal(shows({ systems: 100, packOpen1: 0 }), true);
  assert.equal(shows({ systems: 100, packOpen1: 0, packOff1: 1 }), false);
});

test("SYS MAINT: a brake from 400 degrees is amber; CPCS: pressure from outside down to -0.5 psi too", () => {
  const brake = (degrees: number) => {
    const chosen = { ...choices("SYS MAINT"), hottest: [degrees, 100, 100, 100] as never };
    const found = flat(system(SAMPLES.map, chosen) ?? [])
      .find(part => part.kind === "words" && part.words === `${degrees} \u00b0C`);
    return found && found.kind === "words" && (found.how.colour ?? "white");
  };
  assert.deepEqual([brake(390), brake(450)], ["white", "amber"]);
  assert.equal(seen("-0.30", "CPCS OXYGEN", { cabinPressure: -0.3 }), "amber");
  assert.equal(seen("-0.60", "CPCS OXYGEN", { cabinPressure: -0.6 }), "red");
});

test("APU: the cause stands under the other messages, clear of the drawing and the menu", () => {
  const all = parts("APU", { apuTrip: 3, apuFail: 1, redApu: 1 });
  const [cause] = all.flatMap(part => part.kind === "words" && part.words === "OIL PRESS LOW" ? [part.y] : []);
  const [middle] = all.flatMap(part => part.kind === "line" && part.places.every(([x]) => x === 365)
    ? [Math.min(...part.places.map(([, y]) => y))] : []);
  assert.ok(cause !== undefined && middle !== undefined && cause + 12 < middle, `cause ${cause}, line from ${middle}`);
});

test("ECS: a high pressure valve is white when open, green when shut, and amber when it does not shut", () => {
  const shows = (state: number, open: boolean, colour: "white" | "green" | "amber") => {
    const all = parts("ECS", { systems: 100, highValve1: state });
    return valve(152, 666, open, "level", colour, 20).every(wanted => all.some(it => isDeepStrictEqual(it, wanted)));
  };
  assert.ok(shows(0, false, "green"));
  assert.ok(shows(1, true, "white"));
  assert.ok(shows(2, true, "amber"));
});
