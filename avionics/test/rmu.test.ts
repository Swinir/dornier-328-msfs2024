import assert from "node:assert/strict";
import { test } from "node:test";
import { paperShelf, type Shelf } from "../src/kit/shelf.ts";
import { rmu } from "../src/small/rmu.ts";
import { enginesOf } from "../src/small/rmu_engine.ts";
import { SAMPLES } from "../src/small/rmu_sources.ts";
import { shows } from "./fake.ts";

/** A unit that is on, with hands for its keys: `press` pushes and lets go, `turn` clicks a knob. */
function start(side = 1, changed: object = {}, shelf: Shelf = paperShelf()) {
  const shown = rmu(side, shelf), memory = shown.start();
  let now: any = { ...shown.samples.flight, ...changed };
  shown.step(now, memory, 0);
  const step = (more: object = {}, seconds = 0.1): any => shown.step({ ...now, ...more }, memory, seconds);
  return {
    step, memory,
    set: (more: object) => { now = { ...now, ...more }; },
    press(key: string, more: object = {}) {
      const send = step({ ...more, [key]: 1 }).send;
      step(more);
      return send;
    },
    turn(knob: "TUNE_OUTER" | "TUNE", clicks: number) {
      now = { ...now, [knob]: (now[knob] + clicks + 100) % 100 };
      return step().send;
    },
  };
}

test("the knobs tune the preset frequency in the box, the transfer key swaps", () => {
  const unit = start();
  assert.deepEqual(unit.turn("TUNE", 1), [["K:COM_STBY_RADIO_SET_HZ", "Hz", 126375000]]);
  assert.deepEqual(unit.step().send, []);
  assert.deepEqual(unit.press("L1"), [["K:COM1_RADIO_SWAP", "number", 1]]);
  assert.deepEqual(unit.press("R2"), []);
  assert.equal(unit.step().cursor, "nav");
  assert.deepEqual(unit.turn("TUNE_OUTER", -1), [["K:NAV1_STBY_SET_HZ", "Hz", 108600000]]);
  assert.deepEqual(unit.press("R1"), [["K:NAV1_RADIO_SWAP", "number", 1]]);
});

test("unit 2 has the second radios, and the 1/2 key gives the ones of the other side", () => {
  const unit = start(2);
  assert.deepEqual(unit.turn("TUNE", 1), [["K:COM2_STBY_RADIO_SET_HZ", "Hz", 135750000]]);
  unit.press("1_2");
  assert.equal(unit.step().com.title, "COM 1");
  assert.equal(unit.step().com.cross, true);
  assert.equal(unit.step().nav.title, "NAV 2");
  assert.deepEqual(unit.turn("TUNE", 1), [["K:COM_STBY_RADIO_SET_HZ", "Hz", 126375000]]);
});

test("a radio that does not answer shows dashes and takes no orders", () => {
  const unit = start(2, { comThere2: 0 });
  assert.equal(unit.step().com.active, "---.--");
  assert.deepEqual(unit.turn("TUNE", 1), []);
  assert.deepEqual(unit.press("L1"), []);
});

test("a radio without power or with a failure shows dashes too, on every page", () => {
  for (const wrong of [{ comFail1: 1, navFail1: 1, adfFail1: 1 }, { comFed1: 0, navFed1: 0, adfFed1: 0 }]) {
    const unit = start(1, wrong), { com, nav, adf } = unit.step();
    assert.deepEqual([com.active, com.preset, nav.active, adf.active], ["---.--", "---.--", "---.--", "---.-"]);
    assert.deepEqual([unit.press("L1"), unit.press("R1"), unit.turn("TUNE", 1)], [[], [], []]);
    unit.press("PGE"), unit.press("R2");
    assert.deepEqual([unit.step().nav, unit.step().adf, unit.step().dme], ["---.--", "---.-", "---.-"]);
  }
});

test("a dead transponder shows dashes, and the 1/2 key goes to the other one", () => {
  const unit = start(1, { atcFail1: 1 });
  unit.press("L3");
  assert.deepEqual([unit.step().atc.code, unit.step().atc.mode, unit.turn("TUNE", 1)], ["----", "", []]);
  assert.deepEqual([unit.press("L4"), unit.press("L4")], [[], []]);
  unit.press("1_2");
  assert.deepEqual([unit.step().atc.code, unit.step().atc.mode], ["1200", "2 TA/RA"]);
});

test("a unit that has failed is dark, sends nothing and begins anew", () => {
  const unit = start();
  unit.press("PGE");
  assert.equal(unit.step().page, "list");
  unit.set({ broken: 1 });
  assert.equal(unit.step().light, 0);
  assert.deepEqual([unit.press("L1"), unit.turn("TUNE", 1)], [[], []]);
  unit.set({ broken: 0 });
  assert.deepEqual([unit.step().page, unit.step().light], ["radios", 1]);
  assert.deepEqual(rmu(2).sources.broken, ["L:DO328_FAIL_RMU_2", "number"]);
});

test("the clearance head in emergency locks COM 1 and NAV 1, not the ADF", () => {
  const unit = start(1, { emergency: 1 });
  assert.deepEqual(unit.turn("TUNE", 1), []);
  assert.deepEqual(unit.press("R1"), []);
  unit.press("R3");
  assert.deepEqual(unit.turn("TUNE", 1), [["K:ADF_COMPLETE_SET", "Frequency ADF BCD32", 0x02785000]]);
});

test("8.33 kHz: three decimals and its own channels", () => {
  const unit = start(1, { spacing1: 1, comNext1: 121.785 });
  assert.equal(unit.step().com.preset, "121.785");
  assert.deepEqual(unit.turn("TUNE", 1), [["K:COM_STBY_RADIO_SET_HZ", "Hz", 121790000]]);
});

test("the transponder: code, standby and back to the last mode, traffic modes", () => {
  const unit = start();
  unit.press("L3");
  assert.deepEqual(unit.turn("TUNE_OUTER", 1), [["K:XPNDR_SET", "Frequency BCD16", 0x1300]]);
  unit.press("L4");
  assert.equal(unit.step().atc.mode, "1 TA/RA");
  assert.deepEqual(unit.turn("TUNE", -1), [["TRANSPONDER STATE:1", "enum", 4], ["L:DO328_TCAS_MODE", "number", 1]]);
  assert.deepEqual(unit.turn("TUNE", 1), [["TRANSPONDER STATE:1", "enum", 4], ["L:DO328_TCAS_MODE", "number", 2]]);
  assert.deepEqual(unit.press("L4"), [["TRANSPONDER STATE:1", "enum", 1], ["L:DO328_TCAS_MODE", "number", 0]]);
  unit.set({ state: 1, tcas: 0 });
  assert.equal(unit.step().atc.mode, "STANDBY");
  assert.deepEqual(unit.turn("TUNE", 1), []);
  assert.deepEqual(unit.press("L4"), [["TRANSPONDER STATE:1", "enum", 4], ["L:DO328_TCAS_MODE", "number", 2]]);
});

test("STO keeps a preset, and the line under it brings it back", () => {
  const unit = start();
  assert.equal(unit.step().com.name, "TEMP 1");
  unit.press("STO");
  assert.equal(unit.step().com.name, "MEMORY 1");
  unit.set({ comNext1: 119.1 });
  assert.equal(unit.step().com.name, "TEMP 2");
  unit.press("L2");
  assert.equal(unit.step().cursor, "comName");
  assert.deepEqual(unit.turn("TUNE", 1), [["K:COM_STBY_RADIO_SET_HZ", "Hz", 126350000]]);
});

test("STO held keeps the code, its line key held brings it back", () => {
  const unit = start();
  unit.press("L3");
  unit.step({ STO: 1 }, 1);
  unit.step({ STO: 1 }, 1.1);
  unit.step();
  unit.set({ code: 7000 });
  unit.step({ L3: 1 }, 1);
  assert.deepEqual(unit.step({ L3: 1 }, 1.1).send, [["K:XPNDR_SET", "Frequency BCD16", 0x1200]]);
  assert.deepEqual(unit.step({ L3: 1 }, 1.1).send, []);
});

test("the memory page: insert, box, use, delete", () => {
  const unit = start();
  unit.press("PGE");
  unit.press("L2");
  unit.press("R5");
  const value = (key: string) => unit.step().items.find((one: any) => one.key === key).value;
  assert.equal(value("L2"), "126.35");
  unit.set({ comNext1: 118.5 });
  unit.press("R5");
  assert.deepEqual([value("L2"), value("L3")], ["118.50", "126.35"]);
  unit.press("L3");
  assert.deepEqual(unit.press("L1"), [["K:COM_RADIO_SET_HZ", "Hz", 126350000]]);
  unit.press("R6");
  assert.equal(value("L3"), "");
  assert.deepEqual(unit.press("R1"), [["K:COM_1_SPACING_MODE_SWITCH", "number", 1]]);
  unit.press("L6");
  assert.equal(unit.step().page, "radios");
});

test("altitudes of other aeroplanes go back to relative after 25 seconds", () => {
  const unit = start();
  unit.press("L5");
  assert.deepEqual(unit.press("L5"), [["L:DO328_TCAS_ABSOLUTE_1", "number", 1]]);
  unit.set({ absolute: 1 });
  assert.deepEqual(unit.step({}, 1).send, []);
  let sent: unknown[] = [];
  for (let i = 0; i < 25; i++) sent = [...sent, ...unit.step({}, 1).send];
  assert.deepEqual(sent, [["L:DO328_TCAS_ABSOLUTE_1", "number", 0]]);
});

test("each unit sets the traffic picture of its own side", () => {
  for (const side of [1, 2]) {
    assert.deepEqual(rmu(side).sources.view, ["L:DO328_TCAS_VIEW_" + side, "number"]);
    assert.deepEqual(rmu(side).sources.absolute, ["L:DO328_TCAS_ABSOLUTE_" + side, "number"]);
  }
  const unit = start(2);
  unit.press("L6");
  assert.deepEqual(unit.press("L6"), [["L:DO328_TCAS_VIEW_2", "number", 1]]);
});

test("the navigation page of unit 2 has the first radios too", () => {
  const unit = start(2);
  unit.press("PGE");
  unit.press("R2");
  const { nav, adf } = unit.step();
  assert.deepEqual([nav, adf], ["110.40", "278.0"]);
  assert.deepEqual(unit.turn("TUNE", 1), [["K:VOR1_SET", "number", 6]]);
  unit.press("L1");
  assert.deepEqual(unit.turn("TUNE", 1), [["K:NAV1_RADIO_SET_HZ", "Hz", 110450000]]);
  unit.press("R1");
  assert.deepEqual(unit.turn("TUNE", 1), [["K:ADF_COMPLETE_SET", "Frequency ADF BCD32", 0x02785000]]);
});

test("the navigation page: a frequency that somebody else has changed is amber", () => {
  const unit = start(), foreign = () => unit.step().foreign;
  unit.set({ nav1: 111.1 });
  unit.step({}, 5);
  unit.press("PGE");
  unit.press("R2");
  assert.deepEqual(foreign(), { nav: false, adf: false });
  unit.set({ nav1: 112.2 });
  assert.deepEqual(foreign(), { nav: true, adf: false });
  unit.press("L1");
  unit.turn("TUNE", 1);
  unit.set({ nav1: 112.25 });
  assert.deepEqual(foreign(), { nav: false, adf: false });
  unit.step({}, 5);
  unit.set({ adf1: 300 });
  assert.deepEqual(foreign(), { nav: false, adf: true });
});

test("a unit that comes on with the navigation page open has no amber frequency", () => {
  const shown = rmu(1);
  assert.deepEqual((shown.step(shown.samples.navigation, shown.start(), 0.1) as any).foreign, { nav: false, adf: false });
});

test("the navigation page without a heading: HDG FAIL, no course and no bearings", () => {
  const well = shows(rmu(1), "navigation"), lost = shows(rmu(1), "astray");
  assert.ok(well.includes("005\u00b0") && !well.includes("HDG"));
  assert.ok(lost.includes("HDG") && lost.includes("FAIL") && !lost.includes("005\u00b0"));
  assert.equal(lost.filter(one => one === "---\u00b0").length, 2);
});

test("unit 2 shows the engines by itself while their screen is dark", () => {
  const unit = start(2), page = () => unit.step().page;
  assert.equal(page(), "radios");
  unit.set({ eicasFed: 0 });
  assert.equal(page(), "engine");
  unit.press("PGE");
  assert.equal(page(), "radios");
  unit.step({}, 19);
  assert.equal(page(), "radios");
  unit.step({}, 2);
  assert.equal(page(), "engine");
  unit.set({ eicasFed: 1 });
  assert.equal(page(), "radios");
  // the captain's MFD has taken the engines over; unit 1 never does it by itself
  assert.equal(start(2, { eicasFed: 0, standIn1: 2 }).step().page, "radios");
  assert.equal(start(2, { eicasFed: 0, standIn2: 0 }).step().page, "radios");
  assert.equal(start(1, { eicasFed: 0 }).step().page, "radios");
});

test("the course of the navigation page: tens outside, and the box comes back to it", () => {
  const unit = start();
  unit.press("PGE");
  unit.press("R2");
  assert.deepEqual(unit.turn("TUNE_OUTER", -1), [["K:VOR1_SET", "number", 355]]);
  unit.press("L1");
  assert.deepEqual(unit.turn("TUNE", 1), [["K:NAV1_RADIO_SET_HZ", "Hz", 110450000]]);
  assert.equal(unit.step({}, 19).cursor, "nav");
  assert.equal(unit.step({}, 2).cursor, "course");
});

test("the second engine page goes back after 20 seconds, and the page key leaves", () => {
  const unit = start();
  unit.press("PGE");
  unit.press("R4");
  assert.equal(unit.step().sheet, 2);
  assert.equal(unit.step({}, 21).sheet, 1);
  unit.press("PGE");
  assert.equal(unit.step().page, "radios");
});

test("the test key: the box says TEST, then PASS, and all is normal when it is let go", () => {
  const unit = start();
  assert.deepEqual(unit.step({ TST: 1 }).test, { box: "com", done: false });
  assert.deepEqual(unit.step({ TST: 1 }, 2).test, { box: "com", done: true });
  assert.equal(unit.step().test, undefined);
  assert.ok(shows(rmu(1), "flight", { TST: 1 }).includes("PASS"));
});

test("DIM gives the knobs to the brightness until another key is pushed", () => {
  const unit = start();
  unit.press("DIM");
  assert.deepEqual(unit.turn("TUNE_OUTER", -4), []);
  assert.ok(Math.abs(unit.step().light - 0.83) < 1e-9);
  unit.press("L2");
  assert.equal(unit.turn("TUNE", 1).length, 0);              // the box is round the memory line, and none is stored
});

test("limits and cautions of the engine pages", () => {
  const one = shows(rmu(1), "engine", { itt1: 810, batteryFail2: 1 });
  assert.ok(one.includes("99.8") && one.includes("MSG") && one.includes("810"));
  assert.ok(shows(rmu(1), "engine2").includes("BATT 1 FAIL"));
});

test("the engine pages have the colours of the engine screen", () => {
  const unit = start(), colour = (name: string) => unit.step().rows.find((one: any) => one.name === name).leftColour;
  unit.press("PGE");
  unit.press("R3");
  for (const [name, key, limits] of [
    ["NP", "np1", [[26, "white"], [30, "amber"], [47, "white"], [102.4, "white"], [102.6, "red"]]],
    ["ITT", "itt1", [[799, "white"], [801, "amber"], [851, "red"], [700, "white"]]],
    ["NH", "nh1", [[63, "amber"], [65, "white"], [102.6, "white"], [102.8, "red"]]],
  ] as const) {
    for (const [value, wanted] of limits) {
      unit.set({ [key]: value });
      assert.equal(colour(name), wanted, `${name} ${value}`);
    }
  }
  const torque = (tq1: number, seconds = 0.1) => unit.step({ tq1 }, seconds).torqueColours[0];
  assert.deepEqual([torque(100.3, 9), torque(102, 4), torque(102, 2), torque(99), torque(103.1)],
    ["white", "white", "red", "white", "red"]);
  unit.press("L6");
  unit.set({ oilPress1: 39, oilHeat1: 126 });
  assert.deepEqual([colour("OIL PRS"), colour("OIL TEMP")], ["red", "red"]);
});

test("the cautions of the second engine page, and MSG that flashes until it is opened", () => {
  const unit = start(), page = (more: object = {}, seconds = 0.1) => unit.step(more, seconds);
  unit.press("PGE");
  unit.press("R3");
  const lit = () => new Set(Array.from({ length: 10 }, () => page().message));
  assert.deepEqual([...lit()], [false]);
  unit.set({ vaneFed1: 0, vaneFail2: 1, rudderFed: 0, ias: 150 });
  assert.deepEqual(page().cautions, ["L AOA FAIL", "R AOA FAIL", "RUDDER LIMITED"]);
  assert.equal(lit().size, 2);
  unit.press("L6");
  assert.equal(page().sheet, 2);
  unit.press("L6");
  assert.deepEqual([...lit()], [true]);
});

test("a failed fuel gauge shows on the engine page", () => {
  const fuel = (changed: object) => enginesOf({ ...SAMPLES.engine, ...changed }, 1).rows.find(one => one.name === "FQ");
  assert.deepEqual([fuel({})?.left, fuel({})?.leftColour], ["1450", "white"]);
  assert.deepEqual([fuel({ fuelShown1: 1 })?.left, fuel({ fuelShown1: 1 })?.leftColour], ["1450C", "amber"]);
  assert.equal(fuel({ fuelShown2: 2 })?.right, "----");
});

test("the stored frequencies and code are there in the next flight, and after a failure", () => {
  const shelf = paperShelf(), first = start(1, {}, shelf);
  first.press("STO");                                       // the preset COM frequency, as memory 1
  const kept = first.memory.stored.com[0];
  assert.ok(kept);
  first.press("L3");
  first.step({ STO: 1 }, 1);
  first.step({ STO: 1 }, 1.1);                              // the code
  const next = start(1, {}, shelf);
  assert.equal(next.memory.stored.com[0], kept);
  assert.equal(next.memory.code, first.memory.code);
  assert.ok(next.memory.code !== undefined);
  next.step({ broken: 1 });
  next.step();
  assert.equal(next.memory.stored.com[0], kept, "a failure does not empty them");
});

test("words on the shelf that cannot be read are an empty memory", () => {
  for (const words of ["nonsense", "null", "[1]", '{"com":["x",1e9,120.5],"nav":7}']) {
    const { memory } = start(1, {}, paperShelf(words));
    assert.deepEqual(memory.stored.com.filter(one => one !== undefined), words.includes("120.5") ? [120.5] : [], words);
    assert.deepEqual(memory.stored.nav, [], words);
    assert.equal(memory.code, undefined);
  }
});
