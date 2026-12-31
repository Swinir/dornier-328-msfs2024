/** Pages called up by a warning, the second warning computer's list, the maintenance news and the recorder. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ADVISORIES } from "../src/eicas/advisories.ts";
import { packed, unpacked } from "../src/eicas/alerts.ts";
import { CALL, Calls, coded, NO_REDS, pageOf, read, type Reds } from "../src/eicas/calls.ts";
import { CAUTIONS } from "../src/eicas/cautions.ts";
import { eicas } from "../src/eicas/eicas.ts";
import type { Seen } from "../src/eicas/sources.ts";
import { PAGES } from "../src/kit/pages.ts";
import { MENUS, menuOf } from "../src/mfd/menu.ts";
import { screen } from "./mfd_screen.ts";

test("every page has a key, and a call survives its number", () => {
  for (const page of PAGES) {
    assert.ok(MENUS[menuOf(page)].keys.some(key => key?.page === page), page);
    for (const colour of ["cyan", "amber", "red"] as const) {
      assert.deepEqual(read(coded({ page, colour }, 1234)), { page, colour });
    }
  }
  assert.equal(read(0), undefined);
});

test("each message has the page of its system", () => {
  const on = (page?: string) => [...CAUTIONS, ...ADVISORIES].filter(one => pageOf(one.words) === page)
    .map(one => one.words);
  assert.deepEqual(on("DOORS"), ["DOOR SWITCH FAIL"]);
  assert.deepEqual(on("ENGINE"), ["# ENGINE FAIL", "# PROP LOW PITCH", "# ENG ECU FAIL", "# PROP OIL PRSS",
    "AUTOFEATHER BUTTON", "PROP SPEED", "MISCMP-ENGINE", "AUTOFEATHER ARM"]);
  assert.deepEqual(on("ELECTR"), ["# DC GEN FAIL", "# DC GEN OVHT", "# ALT FAIL", "# AC VOLT FAIL", "BATT # FAIL",
    "DC BUS # FAIL", "ESS BUS FAIL", "INV # FAIL", "INV BUS # FAIL", "NON-ESS # FAIL"]);
  assert.deepEqual(on("ECS"), ["BLEED SOV FAIL", "X-BLEED FAIL", "# BLEED LEAK", "# PACK FAIL", "HX FAN FAIL",
    "REC FAN FAIL", "AIR COND ON", "# PACK INOP"]);
  for (const [words, page] of [["RAD ALT 1 INOP", undefined], ["ADC 1 FAIL", undefined], ["L PROP HEAT", "ICE PROTECT"],
    ["FUEL APU SOV FAIL", "APU"], ["MISCMP-TRIM", "FLIGHT CONTROL"], ["P-BRK ON", "HYDR"],
    ["L FEED TANK LOW", "FUEL"], ["NO VALID LAND ELEV", "CPCS OXYGEN"]] as const) assert.equal(pageOf(words), page, words);
});

test("a red word calls its page when the master button quiets it, not when it goes by itself", () => {
  const calls = new Calls(), look = (more: Partial<Reds> & { apuMoves?: number }) =>
    read(calls.step({ ...NO_REDS, apuMoves: 0, ...more }) ?? 0);
  assert.equal(look({ redMaster: 1, redDoors: 1 }), undefined);
  assert.equal(look({ redMaster: 1, redDoors: 1, redCabin: 1 }), undefined);
  assert.deepEqual(look({ redDoors: 1, redCabin: 1 }), { page: "CPCS OXYGEN", colour: "red" });
  assert.equal(look({ redDoors: 1, redCabin: 1 }), undefined);
  look({ redMaster: 1, redFire1: 1 });
  assert.equal(look({}), undefined);
  assert.deepEqual(look({ apuMoves: 1 }), { page: "APU", colour: "cyan" });
  assert.equal(look({ apuMoves: 1 }), undefined);
});

test("the engine display calls the page of the message that is acknowledged", () => {
  const shown = eicas(1), memory = shown.start(), found: number[] = [];
  const look = (more: Partial<Seen>, times = 5) => {
    for (let i = 0; i < times; i++) {
      for (const [name, , value] of shown.step({ ...shown.samples.cruise, ...more }, memory, 0.1).send) {
        if (name === CALL) found.push(value);
      }
    }
  };
  look({});
  look({ batteryFail1: 1 });
  assert.deepEqual(found, []);
  look({ batteryFail1: 1, acknowledged: 1 });
  assert.deepEqual(found.map(read), [{ page: "ELECTR", colour: "amber" }]);
  look({ batteryFail1: 1 });
  look({ batteryFail1: 1, acknowledged: 1 });
  assert.equal(found.length, 1);                             // nothing new was there
});

test("the key SYSTEM has a frame after a call and opens the page once", () => {
  const { set, press, memory, title, step } = screen(), { chosen } = memory.controls;
  const key = () => step().menu.labels.find(one => one.words === "SYSTEM");
  set({ call: coded({ page: "ELECTR", colour: "amber" }, 1) });
  assert.deepEqual([key()?.mark, key()?.colour], ["*", "amber"]);
  press(3);
  assert.deepEqual([chosen.page, title(), chosen.armed], ["ELECTR", "SYSTEM 2/3", undefined]);
  press(0);
  assert.equal(key()?.mark, "");
  press(3);
  assert.deepEqual([chosen.page, title()], [undefined, "SYSTEM 1/3"]);
  press(0);
  set({ call: coded({ page: "ELECTR", colour: "red" }, 2) });
  press(0, 0);                                               // < takes it back
  assert.equal(key()?.mark, "");
  assert.equal(screen(1, "map", { call: 123456 }).step().menu.labels[2].mark, "");   // an old call counts for nothing
});

test("INHIBIT CANCEL brings the messages that a stopped engine keeps away", () => {
  const shown = eicas(1), lines = (uninhibited: number) => {
    const memory = shown.start(), now = { ...shown.samples.cruise, nh1: 20, generatorFail1: 1, uninhibited };
    for (let i = 0; i < 20; i++) shown.step(now, memory, 0.1);
    const seen = new Set<string>();
    for (let i = 0; i < 20; i++) for (const { text } of shown.step(now, memory, 0.1).window.rows) seen.add(text);
    return seen;
  };
  assert.deepEqual([lines(0).has("L DC GEN FAIL"), lines(1).has("L DC GEN FAIL")], [false, true]);
  const { press, step } = screen();
  press(0);
  assert.deepEqual(step({ key5: 1 }).send, [["L:DO328_INHIBIT_CANCEL", "number", 1]]);
});

test("FWC2 MSG shows the first messages on the right screen only", () => {
  const shown = eicas(1), memory = shown.start(), told: Record<string, number> = {};
  const now = { ...shown.samples.cruise, batteryFail1: 1, busVolts1: 28, alternatorFail2: 1 };
  for (let i = 0; i < 20; i++) for (const [name, , value] of shown.step(now, memory, 0.1).send) told[name] = value;
  const rows = unpacked([told["L:DO328_FWC2_1"], told["L:DO328_FWC2_2"], told["L:DO328_FWC2_3"]]);
  assert.deepEqual(rows.map(one => [one.text, one.colour]).sort(), [["BATT 1 FAIL", "amber"], ["R ALT FAIL", "amber"]]);
  assert.equal(unpacked(packed(Array.from({ length: 12 }, (_, i) => (i + 1) * 4 + 1))).length, 12);
  const words = (side: number, more = {}) => {
    const { press, step } = screen(side, "map", { second1: told["L:DO328_FWC2_1"], ...more });
    press(0, 4);
    return step().over?.map(part => part.kind === "words" ? part.words : "-");
  };
  assert.ok(words(2)?.includes("BATT 1 FAIL"));
  assert.equal(words(1), undefined);
  assert.ok(!words(2, { fwcFail2: 1 })?.includes("BATT 1 FAIL"));
});

test("a new maintenance line is told until the page is opened", () => {
  const { set, press, memory, step } = screen(), sent: number[] = [];
  const look = (more = {}) => { for (const [name, , value] of step(more).send) if (name.endsWith("MAINT")) sent.push(value); };
  look();
  look({ frontPane2: 2 });
  look({ frontPane2: 2 });
  assert.deepEqual(sent, [1]);
  set({ frontPane2: 2 });
  memory.controls.chosen.page = "SYS MAINT";
  look();
  look({ hydProxi: 1 });
  assert.deepEqual(sent, [1, 0]);
  press(0);
});

test("the recorder keeps an exceedance with its highest values and its seconds", () => {
  const { memory, step } = screen(1, "map"), { chosen } = memory.controls;
  const run = (seconds: number, more = {}) => { for (let i = 0; i < seconds * 10; i++) step(more); };
  run(5);
  assert.equal(chosen.recorder.last, undefined);
  run(4, { np1: 105.2 });
  run(30, { np1: 80 });
  const event = chosen.recorder.last!;
  assert.deepEqual([event.trigger, event.date, event.time], ["L NP", "311226", "1631"]);
  assert.equal(event.sides[0].NP.top, 105.2);
  assert.ok(Math.abs(event.sides[0].NP.long - 4) < 0.3);
  assert.equal(event.sides[1].NP.long, 0);
  run(1, { exceedSwitch: 0 });
  assert.equal(chosen.recorder.last?.trigger, "CREW");
  assert.equal(step({ ground: 1 }).over, undefined);
  const parked = screen(1, "ground");
  parked.press(0, 2);
  assert.equal(parked.step().nav?.note, "NO EXCEEDANCE\nRECORDED");
  parked.set({ exceedSwitch: 0 });
  assert.equal(parked.step().nav?.note, "");
  assert.ok(parked.step().over?.some(part => part.kind === "words" && part.words === "TRIGGERED BY: CREW"));
});
