/** The engine display and its broken sources: messages of the avionics, dashes, crosses and question marks. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { eicas } from "../src/eicas/eicas.ts";
import { compared, Marks, trimsApart } from "../src/eicas/monitor.ts";
import type { Seen } from "../src/eicas/sources.ts";
import { shows } from "./fake.ts";

const shown = eicas(1), { cruise, ground } = shown.samples;
/** The picture after some seconds, and every line that the window has shown in the last two of them. */
function after(changed: Partial<Seen>, sample = cruise, seconds = 9) {
  const memory = shown.start(), lines = new Set<string>(), sent: string[] = [];
  let picture = shown.step(sample, memory, 0.1);
  for (let gone = 0; gone < seconds; gone += 0.1) {
    picture = shown.step({ ...sample, ...changed }, memory, 0.1);
    sent.push(...picture.send.map(one => `${one[0]} ${one[2]}`));
    if (gone > seconds - 2) for (const { text } of picture.window.rows) lines.add(text);
  }
  return { picture, sent, lines: [...lines].filter(text => text && text !== "END") };
}
const lines = (changed: Partial<Seen>, sample = cruise) => after(changed, sample).lines.sort();

test("each unit that is gone has its line", () => {
  for (const [changed, ...wanted] of [
    [{ adcFail1: 1 }, "ADC 1 FAIL", "AHRS 1 BASIC"], [{ adcFed2: 0 }, "ADC 2 FAIL", "AHRS 2 BASIC"],
    [{ ahrsFail2: 1 }, "AHRS 2 FAIL"], [{ ahrsMainFed1: 0 }, "AHRS 1 ON AUX"], [{ ahrsAuxFed1: 0 }, "AHRS 1 NO AUX"],
    [{ ahrsMainFed1: 0, ahrsAuxFed1: 0 }, "AHRS 1 FAIL"],
    [{ iacFail2: 1 }, "BUS CTRL 2 FAIL", "FWC 2 FAIL", "SG 2 FAIL"], [{ sgFail2: 1 }, "SG 2 FAIL"],
    [{ fwcFail2: 1 }, "FWC 2 FAIL"], [{ dauAFail1: 1 }, "DAU 1A FAIL"], [{ dauBFed2: 0 }, "DAU 2B FAIL"],
    [{ radarFail1: 1 }, "RAD ALT 1 INOP"], [{ radarFail1: 1, radarFed2: 0 }, "CAT 2 RAD ALT", "RAD ALT 1-2 FAIL"],
    [{ controlFail2: 1 }, "DISP CTRL 2 INOP"], [{ reversionFail: 1 }, "REV CTRL FAIL"], [{ rmuFed2: 0 }, "RMU 2 FAIL"],
    [{ rmuFail1: 1 }, "RMU 1 FAIL"], [{ comFail1: 1 }, "VHF COM 1 INOP"], [{ atcFail2: 1 }, "ATC 2 INOP"],
    [{ glass4: 0 }, "CHECK DU 4"], [{ recorderFed: 0 }, "FDR FAIL"], [{ groundFail: 1 }, "GPWS FAIL"],
    [{ trafficState: 4 }, "TCAS FAIL"], [{ vaneFed1: 0, vaneFed2: 0 }, "L-R AOA FAIL"],
    [{ managerFed: 0 }, "FMS CDU INOP"],
    [{ toneFed1: 0 }, "TONE GEN 1 INOP"], [{ comFed2: 0 }, "VHF COM 2 INOP"], [{ navFed1: 0 }, "VOR/LOC 1 INOP"],
    [{ dmeFed2: 0 }, "DME 2 INOP"], [{ adfFed1: 0 }, "ADF 1 INOP"], [{ atcFed1: 0 }, "ATC 1 INOP"],
    [{ radarWrongFail1: 1, height: 2400 }, "MISCMP-RAD ALT"], [{ radarWrongFail1: 1, height: 2600 }],
  ] as const) assert.deepEqual(lines(changed), wanted, JSON.stringify(changed));
  // with the other symbol generator chosen the first computer's loss can be read
  assert.deepEqual(lines({ iacFail1: 1, sourceSg: 2 }), ["BUS CTRL 1 FAIL", "CAT 2 SG REV", "FMS INOP", "FWC 1 FAIL",
    "SG 1 FAIL"]);
});

test("two warning computers that disagree: the window has no cautions, the other display and the pilots know", () => {
  const { sent, lines: said } = after({ rmuFail1: 1, adfFed1: 0, warningsApart: 1 });
  assert.deepEqual(said, ["ADF 1 INOP"]);
  assert.ok(sent.includes("L:DO328_FWC_APART 1"));
  assert.ok(sent.some(one => one.startsWith("L:DO328_FWC2_1 ") && !one.endsWith(" 0")));
  const alike = (changed: Partial<Seen>) => !after(changed).sent.includes("L:DO328_FWC_APART 1");
  assert.ok(alike({ warningsApart: 1 }), "no caution, nothing to compare");
  assert.ok(alike({ rmuFail1: 1, warningsApart: 1, fwcFail2: 1 }), "one alone has nothing to compare");
  assert.ok(alike({ rmuFail1: 1 }));
});

test("a failure that is only planned has no line, and the static test counts on the ground", () => {
  assert.deepEqual(lines({ adcFail1: 3, sgFail1: 4, dauAFail1: 5, reversionFail: 6 }), []);
  assert.ok(lines({ staticTest1: 0 }, ground).includes("SSEC 1 DISABLED"));
  assert.deepEqual(lines({ staticTest1: 0 }), []);
});

test("a dead bus tells of itself and not of the units on it", () => {
  const two = { busVolts2: 0, adcFed2: 0, iacFed2: 0, dauBFed2: 0, ahrsMainFed2: 0, glass4: 0, glass5: 0 };
  assert.deepEqual(lines(two), ["DC BUS 2 FAIL"]);
  const extra = { extraVolts2: 0, controlFed2: 0, radarFed2: 0, navFed2: 0, dmeFed2: 0, adfFed2: 0, atcFed2: 0,
    toneFed2: 0, vaneFed2: 0 };
  assert.deepEqual(lines(extra), ["NON-ESS 2 FAIL"]);
  assert.deepEqual(lines({ extraVolts1: 0, ahrsMainFed1: 0, ahrsAuxFed2: 0 }), ["NON-ESS 1 FAIL"]);
  assert.deepEqual(lines({ busVolts1: 0, dauBFed1: 0, adfFed1: 0, comFed2: 0, managerFed: 0 }), ["DC BUS 1 FAIL"]);
  // an attitude unit without both its buses is no news either, but one that breaks beside a dead bus is
  assert.deepEqual(lines({ ...two, extraVolts1: 0, ahrsMainFed1: 0, ahrsAuxFed2: 0 }),
    ["DC BUS 2 FAIL", "NON-ESS 1 FAIL"]);
  assert.deepEqual(lines({ ...two, ahrsFail2: 1 }), ["AHRS 2 FAIL", "DC BUS 2 FAIL"]);
});

test("an engine whose data are gone has dashes and no pointers, the other one goes on", () => {
  const { engines, flight } = after({ dauAFail1: 1 }).picture, [left, right] = engines.sides;
  assert.deepEqual(left.gauges.map(one => [one.figure, one.colour, one.pointer]),
    Array.from({ length: 4 }, () => ["---", "amber", undefined]));
  assert.deepEqual([left.fuel, left.flow, left.oilHeat.at, left.oilPress.at], ["----", "---", undefined, undefined]);
  assert.ok(right.gauges.every(one => one.pointer !== undefined) && right.fuel === "840");
  assert.equal(flight.flaps.angles[0], 0);
  // the knob brings it back by the other channel
  assert.equal(after({ dauAFail1: 1, sourceDau: 0 }).picture.engines.sides[0].gauges[0].figure, "82.3");
  assert.equal(after({ dauAFail1: 1, sourceDau: 2 }).picture.engines.sides[0].gauges[0].figure, "---");
});

test("without both data units the messages, the cabin, the trims and the flaps go too", () => {
  const { window, flight } = after({ dauAFail1: 1, dauAFail2: 1 }).picture;
  assert.deepEqual([window.crossed, window.rows.length], [true, 0]);
  assert.deepEqual([flight.cabin.altitude, flight.trims.elevator, flight.flaps.angles.length], ["-----", undefined, 0]);
});

test("the warning computer of the symbol generator in use fills the window", () => {
  const crossed = (changed: Partial<Seen>) => after(changed).picture.window.crossed === true;
  assert.deepEqual([crossed({ fwcFail1: 1 }), crossed({ fwcFail2: 1 }), crossed({ fwcFail1: 1, sourceSg: 2 }),
    crossed({ fwcFail2: 1, sourceSg: 2 })], [true, false, false, true]);
  assert.deepEqual(after({ fwcFail1: 1, inverter1: 0 }).sent.filter(one => /CAUTION/.test(one)), []);
});

test("a dead symbol generator leaves a red cross and no words", () => {
  assert.deepEqual([after({ sgFail1: 1 }).picture.drawn, after({ sgFail2: 1 }).picture.drawn,
    after({ sgFail1: 1, sourceSg: 2 }).picture.drawn], [false, true, true]);
  assert.deepEqual(shows(shown, "crossed"), []);
});

test("without both display controllers the menu keeps its last choices", () => {
  const press = (changed: Partial<Seen>) => {
    const memory = shown.start(), now = { ...ground, ...changed };
    shown.step(now, memory, 0.1);
    return shown.step({ ...now, key2: 1 }, memory, 0.1).rating;
  };
  assert.deepEqual([press({ controlFail1: 1 }), press({ controlFail1: 1, controlFail2: 1 })], ["CLB", undefined]);
});

test("two channels disagree only beyond the limits", () => {
  const a = { tq: 80, np: 80, itt: 600, nh: 90, oilHeat: 80, oilPress: 55, fuel: 1000 };
  for (const [key, limit] of [["tq", 10], ["np", 6], ["itt", 50], ["nh", 6], ["oilHeat", 40], ["oilPress", 8],
    ["fuel", 100]] as const) {
    assert.deepEqual(compared(a, { ...a, [key]: a[key] + limit }), [], key);
    assert.deepEqual(compared(a, { ...a, [key]: a[key] - limit - 0.1 }), [key]);
  }
  assert.deepEqual([trimsApart(2, 2.5), trimsApart(2, 2.6)], [false, true]);
});

test("the question mark comes after a second, blinks for five and stays", () => {
  const marks = new Marks(), lit: boolean[] = [];
  for (let i = 0; i < 90; i++) lit.push(marks.lit("tq0", true, 0.1));
  assert.deepEqual(lit.slice(0, 9).includes(true), false);
  assert.ok(lit[14] && !lit[21] && lit[28], "a second lit, half a second dark");
  assert.ok(lit.slice(62).every(Boolean));
  assert.equal(marks.lit("tq0", false, 0.1), false);
});

test("a disagreement marks its values and has its line, while there are two channels", () => {
  const { picture, lines: said } = after({ engineApartFail1: 1, fuelApartFail2: 1, trimApart: 1 });
  assert.deepEqual(picture.engines.sides.map(one => one.doubts),
    [["tq", "np", "itt", "nh", "oilHeat", "oilPress"], ["fuel"]]);
  assert.deepEqual([picture.flight.trims.doubt, said.sort()], [true, ["MISCMP-ENGINE", "MISCMP-FUEL", "MISCMP-TRIM"]]);
  assert.deepEqual(lines({ engineApartFail1: 1, dauBFail1: 1 }), ["DAU 1B FAIL"]);
  // channel B is the one that is wrong
  assert.deepEqual([1, 0].map(sourceDau => after({ engineApartFail1: 1, sourceDau }).picture.engines.sides[0]
    .gauges[0].figure), ["82.3", "95.3"]);
});

test("smoke in the cabin, and its detectors, which a dead bus keeps away", () => {
  const sets = [["smokeLavatory", "SMOKE LAV"], ["smokeBaggage", "SMOKE CARGO"], ["blindLavatory", "SMOKE LAV FAIL"],
    ["blindBaggage", "SMOKE CARGO FAIL"]] as const;
  for (const [key, words] of sets) {
    assert.ok(shows(eicas(1), "cruise", { [key]: 1 }).includes(words), words);
    assert.ok(!shows(eicas(1), "cruise").includes(words), words);
  }
  assert.ok(!shows(eicas(1), "cruise", { blindLavatory: 1, busVolts2: 0 }).includes("SMOKE LAV FAIL"));
});
