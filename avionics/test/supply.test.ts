/** Which bus and which breaker feeds which screen, and that both darken it. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { DISPLAYS } from "../src/displays.ts";
import { fed, guided, ours, running } from "../src/kit/supply.ts";
import { AVIONICS } from "../src/eicas/messages_avionics.ts";
import { CONTROLS } from "../src/eicas/messages_controls.ts";
import { SIGNALS } from "../src/kit/trim.ts";

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const RUNS = { "L:DO328_SYSTEMS_STEPS": 100 };
const in_ = (world: Record<string, number>) => (name: string) => world[name] ?? 0;
const fedBy = (supply: string, volts: Record<string, number>, pulled: string[] = []) => fed(supply, in_({ ...RUNS,
  ...Object.fromEntries(Object.entries(volts).map(([bus, value]) =>
    [`L:DO328_${bus.startsWith("INV_") ? bus : "DC_" + bus}_VOLTS`, value])),
  ...Object.fromEntries(pulled.map(one => [`L:DO328_BREAKER_${one}`, 1])) }));

test("a screen lives on its bus and its breaker", () => {
  assert.equal(fedBy("ESS:A11", { ESS: 28 }), 1);
  assert.equal(fedBy("ESS:A11", { ESS: 28 }, ["A11"]), 0);
  assert.equal(fedBy("ESS:A11", { ESS: 0, BUS_1: 28 }), 0);
  assert.equal(fedBy("ESS:A11", { ESS: 14.1 }), 1);                                     // while an engine starts
});

test("one with two feeds lives on either", () => {
  const radio = "BUS_1:A07 ESS:A23";
  assert.deepEqual([fedBy(radio, { ESS: 24 }), fedBy(radio, { BUS_1: 24 }), fedBy(radio, { ESS: 24 }, ["A23"]),
    fedBy(radio, { ESS: 24, BUS_1: 24 }, ["A23"])], [1, 1, 0, 1]);
});

test("the button COM 1 HOT keeps the clearance head alive on battery 2", () => {
  const head = DISPLAYS.clearance(1).power![0];
  assert.deepEqual([fedBy(head, { HOT_2: 24 }), fedBy(head, { HOT_2: 24, COM1_HOT: 24 })], [0, 1]);
});

test("what hangs behind an inverter lives on its 26 volts", () => {
  const trim = "INV_BUS_1_LOW:REAR_S1";
  assert.deepEqual([fedBy(trim, { INV_BUS_1_LOW: 26 }), fedBy(trim, { INV_BUS_1_LOW: 0, BUS_1: 28 }),
    fedBy(trim, { INV_BUS_1_LOW: 26 }, ["REAR_S1"])], [1, 0, 0]);
});

test("without our systems the simulator's circuit decides", () => {
  assert.equal(fed("ESS:A11", in_({ "CIRCUIT GENERAL PANEL ON": 1 })), 1);
  assert.equal(fed("ESS:A11", in_({})), 0);
  assert.deepEqual([running(in_(RUNS)), running(in_({}))], [true, false]);
});

test("a lost bus 2 takes the first officer's screens, a lost essential bus the captain's", () => {
  const dark = (lost: string) => read("../screens.json").screens.filter(({ display, side }: any) => {
    const { power } = DISPLAYS[display](side), all = ["ESS", "EMERG", "BUS_1", "BUS_2", "NON_ESS_1", "NON_ESS_2",
      "MAIN_1", "MAIN_2"].filter(bus => bus !== lost);
    return power && !fedBy(power[0], Object.fromEntries(all.map(bus => [bus, 28])));
  }).map((one: any) => one.material);
  assert.deepEqual(dark("BUS_2"), ["SCREEN_MFD2", "SCREEN_PFD2"]);
  assert.deepEqual(dark("ESS"), ["SCREEN_PFD1", "SCREEN_MFD1", "SCREEN_EICAS", "SCREEN_CLEARANCE"]);
  assert.deepEqual(dark("BUS_1"), ["SCREEN_FMS1"]);
});

const READ = { ...AVIONICS, ...CONTROLS };
test("each breaker and bus is there, and the breaker carries the screen's name", () => {
  const labels = Object.fromEntries(read("../../data/cockpit-controls.json").controls
    .filter((one: any) => one.clip?.startsWith("CTL_BREAKER_")).map((one: any) => [one.clip.slice(12), one.label]));
  const words: Record<string, string> = { pfd: "PFD", mfd: "MFD", eicas: "EICAS", rmu: "RMU", fms: "FMS", clock: "CLOCK",
    clearance: "CLR DLY", landing: "PRSS", standby: "STBY ATT" };
  const written = ["writes", "supplies"].map(file =>
    readFileSync(new URL(`../../systems/sim/src/${file}.rs`, import.meta.url), "utf8")).join();
  const signals: string[] = Object.values(SIGNALS).map(([feed]) => feed);
  const trims = signals.map(feed => labels[feed.split(":")[1]]);
  assert.deepEqual(trims, ["S2 AIL TRIM IND", "T2 RUDDER TRIM IND", "S1 ELV TRIM IND LH", "T1 ELV TRIM IND RH"]);
  const rudderFed: string = DISPLAYS.eicas(1).sources.rudderFed[0];
  assert.deepEqual(rudderFed.split(" ").map(feed => labels[feed.split(":")[1]]),
    ["B12 RUDDER LIMIT(B5)", "B5 STBY RUD LIMIT(B12)"]);
  // what else a screen asks of the supplies, beside its own
  const { eicasFed, vaneFed1, vaneFed2 } = DISPLAYS.rmu(2).sources;
  assert.deepEqual([eicasFed[0], DISPLAYS.eicas(1).power![0]], ["ESS:A13 DISPLAY:A13", "ESS:A13 DISPLAY:A13"]);
  assert.deepEqual([vaneFed1, vaneFed2].map(one => labels[one[0].split(":")[1]]),
    ["A19 AOA/STALL WARN LH", "N5 AOA/STALL WARN RH"]);
  // the units of the avionics: kit/health.ts, all of which the engine screen reads
  const units: Record<string, RegExp> = { adc: /ADC (\d)/, ahrsMain: /AHRS ?(\d) PRI/, ahrsAux: /AHRS ?(\d) AUX/,
    iac: /IAC (\d)/, dauA: /DAU CH (\d)A/, dauB: /DAU CH (\d)B/, control: /DISP CTL(\d)/, radar: /RAD ALT ?(\d)/,
    nav: /NAV ?(\d)/, dme: /DME ?(\d)/, adf: /ADF ?(\d)/, atc: /ATC ?(\d)/, com: /COM (\d)/, tone: /TONE? GEN(\d)/,
    rmu: /RMU(\d)/, vane: /AOA\/STALL WARN ([LR])H/ };
  const things: Record<string, RegExp> = { glass1: /PFD 1/, glass2: /MFD 1/, glass3: /EICAS/, glass4: /MFD 2/,
    glass5: /PFD 2/, managerFed: /FMS CDU/, recorderFed: /FDR/ };
  const health = Object.entries(READ).filter(one => (one[1] as any)[1] === "supply");
  assert.equal(health.length, Object.keys(units).length * 2 + Object.keys(things).length);
  for (const [key, [feeds]] of health as [string, readonly [string]][]) {
    const [, unit, n] = /^(\w+)Fed(\d)$/.exec(key) ?? [], form = things[key] ?? units[unit];
    for (const feed of feeds.split(" ")) {
      if (feed === "COM1_HOT" && key === "comFed1") continue;                         // the button COM 1 HOT
      const found = form.exec(labels[feed.split(":")[1]]);
      assert.ok(found && (!n || found[1] === n || found[1] === " LR"[Number(n)]), `${key} ${feed}`);
      const [bus] = feed.split(":");
      assert.ok(bus.startsWith("INV_BUS_") || written.includes(`"${bus}"`) || written.includes(`DC_${bus}_VOLTS"`),
        feed);
    }
  }
  const others = [rudderFed, eicasFed[0], vaneFed1[0], vaneFed2[0]];
  for (const { display, side } of read("../screens.json").screens) {
    const shown = DISPLAYS[display](side), asked: any[] = Object.entries(shown.sources)
      .filter(([key]) => !(key in READ)).map(one => one[1]);
    const supplies = [shown.power as any, ...asked.filter(one => !signals.includes(one[0]) && !others.includes(one[0]))]
      .filter(one => one?.[1] === "supply").map(one => one[0]);
    assert.equal(supplies.length, display === "altimeter" ? 0 : 1, display);           // that one works with air alone
    if (!supplies.length) continue;
    for (const feed of supplies[0].split(" ")) {
      const [bus, breaker] = feed.split(":");
      assert.ok(written.includes(`"${bus}"`) || written.includes(`DC_${bus}_VOLTS"`), bus);
      if (breaker) assert.ok(labels[breaker]?.includes(words[display]), `${display}: ${breaker} ${labels[breaker]}`);
    }
  }
});

test("a value of ours names what is read of the simulator while our systems do not run", () => {
  const heat = ours("ENG_ITT_LH", "TURB ENG ITT:1", "celsius");
  assert.deepEqual(heat, ["L:DO328_ENG_ITT_LH", "number", [["TURB ENG ITT:1", "celsius"]]]);
  assert.deepEqual(guided("FGC_VS", "AUTOPILOT VERTICAL HOLD VAR", "feet per minute"),
    ["L:DO328_FGC_VS", "guidance", [["AUTOPILOT VERTICAL HOLD VAR", "feet per minute"]]]);
});

test("every screen reads torque, NH, ITT, oil and fuel flow as our engines show them", () => {
  const straight = /^(TURB ENG (MAX TORQUE|N1|ITT)|GENERAL ENG OIL|ENG FUEL FLOW)/;
  for (const { display, side } of read("../screens.json").screens) {
    const names = Object.values(DISPLAYS[display](side).sources).map(one => String((one as any)?.[0]));
    assert.deepEqual(names.filter(name => straight.test(name)), [], display);
  }
});
