/** The engine display: gauges, limits, message rules, menus. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ADVISORIES } from "../src/eicas/advisories.ts";
import { CAUTIONS } from "../src/eicas/cautions.ts";
import { eicas } from "../src/eicas/eicas.ts";
import { angle, GENERATOR, HEAT, PROPELLER, TORQUE } from "../src/eicas/scales.ts";
import { HEALTHY_ONE, HEALTHY_PAIRS } from "../src/kit/air.ts";
import { fake, shows } from "./fake.ts";

const shown = eicas(1), { samples } = shown;
type Seen = typeof samples[string];

/** A display that goes on: `run` steps it for some seconds and gives the last picture. */
function start(sample: string, changed: Partial<Seen> = {}) {
  let values = { ...samples[sample], ...changed } as Seen;
  const memory = shown.start(), sent: string[] = [];
  const run = (seconds: number, more: Partial<Seen> = {}) => {
    values = { ...values, ...more };
    let picture = shown.step(values, memory, 0.1);
    for (let gone = 0.1; gone < seconds - 0.01; gone += 0.1) {
      sent.push(...picture.send.map(one => `${one[0]} ${one[2]}`));
      picture = shown.step(values, memory, 0.1);
    }
    sent.push(...picture.send.map(one => `${one[0]} ${one[2]}`));
    return picture;
  };
  const press = (key: number) => {
    run(0.1, { [`key${key}`]: 1 });
    return run(0.1, { [`key${key}`]: 0 });
  };
  /** Answers the caution and waits for a moment at which flashing words are lit. */
  const answer = () => {
    run(0.1, { acknowledged: 1 });
    return run(0.1, { acknowledged: 0 });
  };
  const lines = (seconds = 0.1) => run(seconds).window.rows.map(row => row.text);
  return { run, press, answer, lines, sent };
}
const near = (seen: number, wanted: number) => assert.ok(Math.abs(seen - wanted) < 0.5, `${seen}, not ${wanted}`);
const gauge = (sample: string, changed: Partial<Seen>, which: number, seconds = 0.1) =>
  start(sample, changed).run(seconds).engines.sides[0].gauges[which];

test("the limit of each round gauge is at nine o'clock", () => {
  for (const [scale, limit] of [[TORQUE, 100], [PROPELLER, 102.5], [HEAT, 800], [GENERATOR, 102.7]] as const) {
    near(angle(scale, limit), 270);
    near(angle(scale, -5), 0);
    near(angle(scale, 5000), scale[scale.length - 1][1]);
  }
  near(angle(TORQUE, 50), 135);
});

test("torque turns red after five seconds over 100.4 % and at once over 103 %", () => {
  assert.equal(gauge("cruise", { tq1: 100.4 }, 0, 9).colour, "white");
  assert.equal(gauge("cruise", { tq1: 102 }, 0, 4).colour, "white");
  assert.equal(gauge("cruise", { tq1: 102 }, 0, 6).colour, "red");
  assert.equal(gauge("cruise", { tq1: 103.5 }, 0).colour, "red");
  assert.equal(gauge("cruise", { tq1: 250 }, 0).figure, "161.0");
});

test("the torque bug flashes when the torque is 3 % above it", () => {
  const { run } = start("cruise", { tq1: 90 }), seen = new Set<boolean>();
  for (let i = 0; i < 12; i++) seen.add(run(0.1).engines.sides[0].gauges[0].bug === undefined);
  assert.equal(seen.size, 2);
  near(gauge("cruise", {}, 0).bug!, 85.5 * 2.7);
});

test("propeller speed: amber between 26.9 and 46.2 %, red over 102.5 %, and the synchroniser", () => {
  assert.equal(gauge("cruise", { np1: 20 }, 1).colour, "white");
  assert.equal(gauge("cruise", { np1: 40 }, 1).colour, "amber");
  assert.equal(gauge("cruise", { np1: 103 }, 1).colour, "red");
  assert.equal(start("cruise").run(0.1).engines.sync, true);
  assert.equal(start("cruise", { np2: 90 }).run(0.1).engines.sync, false);
  assert.deepEqual(gauge("cruise", { np2: 90 }, 1).syncs!.map(one => one.colour), ["cyan", "white"]);
  assert.deepEqual(gauge("cruise", { sync1: 0 }, 1).syncs!.map(one => one.filled), [false, false]);
});

test("ITT: 20 seconds between 800 and 850 degrees, more is red, a start may be hotter for 5 seconds", () => {
  assert.equal(gauge("cruise", { itt1: 799 }, 2).colour, "white");
  assert.equal(gauge("cruise", { itt1: 820 }, 2, 19).colour, "amber");
  assert.equal(gauge("cruise", { itt1: 820 }, 2, 21).colour, "red");
  assert.equal(gauge("cruise", { itt1: 860 }, 2).colour, "red");
  assert.equal(gauge("ground", { itt1: 900, nh1: 40 }, 2, 4).colour, "amber");
  assert.equal(gauge("ground", { itt1: 900, nh1: 40 }, 2, 6).colour, "red");
  assert.equal(gauge("ground", { itt1: 960, nh1: 40 }, 2).colour, "red");
});

test("NH is amber below 64 % and red over 102.7 %, and NL with it", () => {
  const { run } = start("cruise");
  assert.equal(run(0.1, { nh1: 63 }).engines.sides[0].low, "amber");
  assert.equal(run(0.1, { nh1: 80 }).engines.sides[0].low, undefined);
  assert.equal(run(0.1, { nh1: 103 }).engines.sides[0].gauges[3].colour, "red");
  // NL may have 104.4 %, and up to 105.9 % for 20 seconds: here 103.7, 105.05 and 106.4 %
  const lamp = (nh1: number, seconds: number) => start("cruise", { nh1 }).run(seconds).engines.sides[0].low;
  assert.deepEqual([lamp(101.5, 30), lamp(102.5, 19), lamp(102.5, 21), lamp(103.5, 0.1)],
    [undefined, undefined, "red", "red"]);
});

test("oil: temperature and pressure change colour at their limits", () => {
  const oil = (changed: Partial<Seen>, seconds = 0.1) => {
    const { oilHeat, oilPress } = start("cruise", changed).run(seconds).engines.sides[0];
    return [oilHeat.colour, oilPress.colour];
  };
  assert.deepEqual(oil({}), ["white", "white"]);
  assert.deepEqual(oil({ oilHeat1: 40, oilPress1: 39 }), ["amber", "red"]);
  assert.deepEqual(oil({ oilHeat1: 126, oilPress1: 50 }), ["red", "white"]);
  assert.deepEqual(oil({ oilPress1: 50 }, 21), ["white", "amber"]);
  assert.deepEqual(oil({ oilPress1: 50, nh1: 70 }, 21), ["white", "white"]);

  const bands = (changed: Partial<Seen>, seconds = 0.1) => {
    const { oilHeat, oilPress } = start("cruise", changed).run(seconds).engines.sides[0];
    return [oilHeat.band, oilPress.band].map(one => one && `${one.from} ${one.to} ${one.colour}`);
  };
  assert.deepEqual(bands({}, 21), [undefined, undefined]);
  assert.deepEqual([44, 116, 126].map(oilHeat1 => bands({ oilHeat1 })[0]),
    ["-54 45 amber", "115 125 amber", "125 150 red"]);
  assert.equal(bands({ oilHeat1: 116 }, 20 * 60 + 1)[0], "115 125 red");
  // the pressure's range is empty for 20 seconds, but red at once while the engine turns slowly
  assert.deepEqual([bands({ oilPress1: 39 }, 19)[1], bands({ oilPress1: 39, nh1: 74 })[1]], [undefined, "0 40 red"]);
  assert.deepEqual([39, 50, 66].map(oilPress1 => bands({ oilPress1 }, 21)[1]),
    ["0 40 amber", "40 55 amber", "65 70 amber"]);
  assert.deepEqual([50, 66].map(oilPress1 => bands({ oilPress1, nh1: 74 }, 21)[1]), [undefined, "65 70 amber"]);
});

test("fuel in kilograms, amber when a wing runs low", () => {
  const { run } = start("cruise", { fuel1: 2204.6, flow1: 220.46 });
  const { fuel, flow, fuelColour } = run(0.1).engines.sides[0];
  assert.deepEqual([fuel, flow, fuelColour], ["1000", "100", "white"]);
  assert.equal(run(1, { fuelLow1: 1 }).engines.sides[0].fuelColour, "amber");
  assert.equal(run(1, { fuelLow1: 0, feeder1: 165 }).engines.sides[0].fuelColour, "amber");
});

test("a failed fuel gauge leaves the calculated figure or dashes", () => {
  const { run, lines } = start("cruise", { fuel1: 2204.6, fuelShown1: 1, fuelFail1: 1 });
  const { fuel, fuelColour } = run(0.1).engines.sides[0];
  assert.deepEqual([fuel, fuelColour], ["1000C", "amber"]);
  assert.equal(run(1, { fuelShown1: 2 }).engines.sides[0].fuel, "----");
  assert.ok(lines().includes("L FUEL QTY FAIL"));
  assert.ok(!lines().includes("L FUEL CONTAMIN"));
  assert.ok(start("cruise", { dirty2: 1 }).lines(1).includes("R FUEL CONTAMIN"));
});

test("the fuel system's own conditions become messages", () => {
  const told = (changed: Partial<Seen>, sample = "cruise") => start(sample, changed).lines(6);
  assert.deepEqual(told({ pumpFail2: 1, jetFail1: 1 }), ["FUEL JETPMP FAIL", "FUEL ELPMP FAIL", "END"]);
  assert.deepEqual(told({ crossFeed: 1, crossFail: 1 }), ["FUEL XFEED FAIL", "FUEL XFEED ACTIVE", "END"]);
  assert.deepEqual(told({ feedHeat1: 2, tankHeat2: -41 }), ["FUEL TANK TEMP", "FUEL FEED TEMP", "END"]);
  assert.deepEqual([-39, 54, 56].map(tankHeat1 => told({ tankHeat1 }).length), [1, 1, 2]);
  assert.deepEqual(told({ feed1: 3, valveFail2: 1 }), ["L FUEL PRSS LOW", "R FUEL SOV FAIL", "END"]);
  // page 87: in flight a stopped engine's fuel pressure is no news, its jet pump only once both stand
  const jet = told({ nh1: 5, jetFail1: 1, feed1: 0 });
  assert.deepEqual(jet.filter(text => /JETPMP|PRSS/.test(text)), ["FUEL JETPMP FAIL"]);
  assert.ok(!told({ nh1: 5, nh2: 5, jetFail1: 1, feed1: 0 }).some(text => /JETPMP|PRSS/.test(text)));
});

test("the auxiliary power unit tells its start, its stop and its troubles", () => {
  const told = (changed: Partial<Seen>) => start("cruise", changed).lines(6);
  assert.deepEqual(told({ apuMoves: 1, apuValve: 1 }), ["APU START/STOP", "END"]);
  assert.deepEqual(told({ apuFail: 1, apuValve: 2 }), ["APU FAIL", "FUEL APU SOV FAIL", "END"]);
  assert.deepEqual(told({ apuGenFail: 1, apuGenHot: 1 }), ["APU GEN FAIL", "APU GEN OVHT", "END"]);
  assert.deepEqual(told({ apuLeak: 1, apuOpen: 1 }), ["APU BLEED LEAK", "APU BLEED SOV OPEN", "END"]);
});

test("the message tables: 40 and more, short enough, each once, with a page", () => {
  const all = [...CAUTIONS, ...ADVISORIES];
  assert.ok(all.length >= 40, String(all.length));
  for (const { words, each, held, page } of all) {
    assert.ok(words.replace("#", each === "LR" ? "L-R" : "1").length <= 18, words);
    assert.equal(words.includes("#"), each !== undefined, words);
    assert.match(held, /^1?2?3?$/);
    assert.ok(page > 70 && page < 1010, words);
  }
  for (const table of [CAUTIONS, ADVISORIES]) assert.equal(new Set(table.map(one => one.words)).size, table.length);
});

/** Our systems run and all is well: kit/air.ts. */
const WELL = { ...HEALTHY_PAIRS, ...HEALTHY_ONE };
test("air, ice and oxygen: our systems tell the causes, and their silence is no failure", () => {
  assert.deepEqual(start("cruise", WELL).lines(15), ["END"]);
  const told = (changed: Partial<Seen>) => start("cruise", { ...WELL, ...changed }).lines(15);
  for (const [changed, words] of [
    [{ mainValve2: 2 }, "BLEED SOV FAIL"], [{ crossValve: 2 }, "X-BLEED FAIL"], [{ bleedLeak1: 1 }, "L BLEED LEAK"],
    [{ bleedHot1: 1, packHot2: 1 }, "L-R PACK FAIL"], [{ packFan1: 1 }, "HX FAN FAIL"],
    [{ packOpen1: 0 }, "L PACK INOP"],
    [{ mixingFail: 1 }, "REC FAN FAIL"], [{ ownPressure: 7 }, "CAB DIFF PRSS"], [{ cpcsFail: 1 }, "CPCS AUTO FAIL"],
    [{ cpcsDiffers: 1 }, "CPCS MISCOMPARE"], [{ airfoilFail: 1 }, "AIRFOIL DEICE FAIL"],
    [{ iceBlind2: 1 }, "DEICE SENS FAIL"], [{ iceLow2: 1 }, "R DEICE PRSS LOW"], [{ hornFail1: 1 }, "L ELEV HEAT FAIL"],
    [{ intakeBoot2: 2 }, "R ENG DEICE FAIL"], [{ propFail1: 1 }, "L PROP HEAT"],
    [{ pitotFail2: 1 }, "PITOT 2 HEAT FAIL"],
    [{ standbyPitotFail: 1 }, "PITOT S HEAT FAIL"], [{ thermometerFail: 1 }, "TAT HEAT FAIL"],
    [{ screenFail1: 1 }, "WSHLD HEAT FAIL"], [{ detectorFail: 1 }, "ICE DETECTOR FAIL"],
    [{ detected: 1 }, "ICE DETECTED"],
    [{ oxygenBlind: 1 }, "OXY QTY FAIL"], [{ oxygenLittle: 1 }, "OXY QTY LOW"],
    [{ elevationSet: 0 }, "NO VALID LAND ELEV"], [{ efisFanFail: 1 }, "EFIS FAN FAIL"],
    [{ avionicFanFail: 1 }, "AVIONIC FAN FAIL"],
    [{ elevation: 13300, altitude: 14600, ownAltitude: 9400 }, "OXY DROP OUT AUTO"],
  ] as const) assert.deepEqual(told(changed), [words, "END"]);
  // both buttons out at rest are a choice, not a failure
  assert.deepEqual(told({ iceLow1: 1, iceBleedOff1: 1 }), ["END"]);
});

test("flight controls: flaps apart, the rudder limiter, the door switches", () => {
  const { run, lines } = start("cruise", { speed: 190 });
  /** All that shows in two seconds: a new amber message flashes. */
  const all = () => [...new Set(Array.from({ length: 20 }, () => lines(0.1)).flat())].filter(Boolean);
  run(1, { flapLeft: 3.4 });
  assert.deepEqual(all(), ["END"]);
  run(1, { flapLeft: 3.6 });
  assert.deepEqual(all(), ["FLAP ASYM", "FLAP CTRL FAIL", "END"]);
  run(1, { flapLeft: 0, flapFail: 1 });
  assert.deepEqual(all(), ["FLAP CTRL FAIL", "END"]);
  // the limiter loses its power at speed: the message comes below 155 knots
  run(1, { flapFail: 0, rudderFed: 0, speed: 156 });
  assert.deepEqual(all(), ["END"]);
  run(1, { speed: 154 });
  assert.deepEqual(all(), ["RUDDER LIMITED", "END"]);
  run(1, { rudderFree: 1 });
  assert.deepEqual(all(), ["RUDDER MAN UNLIMIT", "END"]);
  run(1, { speed: 161 });
  assert.deepEqual(all(), ["RUDDER NOT LIMITED", "RUDDER MAN UNLIMIT", "END"]);
  run(1, { rudderFree: 0, rudderFed: 1, rudderBroken: 1 });
  assert.deepEqual(all(), ["RUDDER LIMIT FAIL", "END"]);

  assert.deepEqual(start("cruise", { door1: 100 }).lines(6), ["END"], "an open door is on the red panel");
  assert.deepEqual(start("cruise", { doorSwitch: 1 }).lines(6), ["DOOR SWITCH FAIL", "END"]);
  assert.ok(!start("takeoff", { doorSwitch: 1, takeoffPhase: 1 }).lines(6).includes("DOOR SWITCH FAIL"));
});

test("a quiet cruise shows END alone; the parked aircraft its parking brake", () => {
  assert.deepEqual(start("cruise").lines(15), ["END"]);
  assert.deepEqual(start("ground").lines(15), ["L-R AC VOLT FAIL", "P-BRK ON", "END"]);
  assert.deepEqual(start("takeoff").lines(15), ["AUTOFEATHER ARM", "AIR COND ON", "END"]);
});

test("amber stands over cyan, the newest of each on top, END last", () => {
  const { run, lines } = start("cruise");
  run(1, { oxygenOff: 1 });
  run(1, { hydValve: 2, hydStandby: 1 });
  run(1, { inverter1: 0 });
  run(1, { steeringOff: 1 });
  const seen = lines(4.5);
  assert.deepEqual(seen, ["INV 1 FAIL", "HYD PRIO VLV CLSD", "NWS INOP", "HYD STBY PMP MAN", "OXY-PAX OFF", "END"]);
  run(0.1, { inverter1: 1, oxygenOff: 0 });
  assert.equal(lines().includes("INV 1 FAIL"), false);
});

test("our hydraulics tell their messages, and the switches only where they do not run", () => {
  const seen = start("leak").lines(15);
  for (const words of ["HYD MAIN QTY LOW", "HYD PRIO VLV CLSD", "E/P-BRK ACCU PRSS", "HYD STBY PMP CONT"]) {
    assert.ok(seen.includes(words), `${words} in ${seen}`);
  }
  const { run, lines } = start("leak");
  run(1, { hydRollOnly: 0, hydValve: 2, hydMainOff: 1, hydStandbyRuns: 3, hydStandbyFail: 1, skidInop: 1, gearLeft: 100 });
  const now = lines(15);
  assert.ok(now.includes("HYD STBY SYS FAIL") && now.includes("ANTI SKID INOP"), now.join());
  assert.equal(["HYD PRIO VLV CLSD", "HYD STBY PMP CONT", "HYD MAIN PMP INOP"].some(words => now.includes(words)), false);
});

test("the engines' own faults: a failed control, a propeller without oil, an autofeather that is off", () => {
  const { run, lines } = start("cruise", { ecuFail1: 1 });
  run(1);
  run(1, { propOilLow2: 1 });
  run(1, { height: 900, autofeatherButton: 0 });
  assert.deepEqual(lines(1).filter(text => /ECU|PROP|FEATHER/.test(text)).sort(),
    ["AUTOFEATHER BUTTON", "L ENG ECU FAIL", "R PROP OIL PRSS"]);
});

test("both sides share a line, and a second side makes it new", () => {
  const { run, answer } = start("cruise", { ecuManual1: 1 });
  run(1);
  assert.equal(answer().window.rows[0].text, "L ENG ECU FAIL");
  run(0.4, { ecuManual2: 1 });
  const seen = new Set<string>();
  for (let i = 0; i < 15; i++) seen.add(run(0.1).window.rows[0].text);
  assert.deepEqual([...seen].sort(), ["", "L-R ENG ECU FAIL"]);
});

test("amber flashes until the master caution is answered, cyan for five seconds", () => {
  const dark = (it: ReturnType<typeof start>) => {
    let blank = 0;
    for (let i = 0; i < 15; i++) blank += it.run(0.1).window.rows[0].text ? 0 : 1;
    return blank;
  };
  const amber = start("cruise", { inverter1: 0 }), cyan = start("cruise", { oxygenOff: 1 });
  amber.run(30);
  assert.equal(dark(amber), 5);
  amber.answer();
  assert.equal(dark(amber), 0);
  assert.equal(dark(cyan), 5);
  cyan.run(5);
  assert.equal(dark(cyan), 0);
});

test("the master caution light: on with a new amber message, off without any", () => {
  const { run, sent } = start("cruise");
  run(1, { oxygenOff: 1 });
  assert.deepEqual(sent.splice(0).filter(one => /MASTER|CAUTION/.test(one)), []);
  run(1, { inverter1: 0 });
  assert.deepEqual(sent.splice(0).filter(one => !one.includes("FWC2")), ["MASTER CAUTION ACKNOWLEDGED 0", "L:DO328_NEW_CAUTION 1",
    "MASTER CAUTION ACTIVE 1"]);
  run(1, { inverter1: 1 });
  assert.deepEqual(sent.filter(one => !one.includes("FWC2")), ["MASTER CAUTION ACTIVE 0"]);
});

test("a long list scrolls with the knob, but only when every amber message is answered", () => {
  const it = start("trouble");
  const first = it.run(15);
  assert.equal(first.window.rows.length, 14);
  assert.ok(first.window.below > 3);
  assert.equal(it.run(0.1, { knob: 56 }).window.above, 0);
  it.answer();
  const scrolled = it.run(0.1, { knob: 59 }).window;
  assert.equal(scrolled.above, 3);
  assert.equal(scrolled.above + scrolled.rows.length + scrolled.below, 14 + first.window.below);
  assert.equal(it.run(0.1, { knob: 99 }).window.rows[13].text, "END");
  assert.equal(it.run(0.1, { beacon: 1 }).window.above, 0);
});

test("phases hold back new messages and leave the old ones", () => {
  const { run, answer } = start("takeoff", { key1: 0 });
  const amber = () => answer().window.rows.filter(row => row.colour === "amber").map(row => row.text);
  run(2, { inverter1: 0 });
  run(1, { speed: 90, takeoffPhase: 1 });
  run(1, { inverter2: 0 });
  assert.deepEqual(amber(), ["INV 1 FAIL"]);
  run(1, { ground: 0, height: 60, altitude: 410 });
  assert.deepEqual(amber(), ["INV 1 FAIL"]);
  run(1, { altitude: 800, height: 450, takeoffPhase: 0 });
  assert.deepEqual(amber(), ["INV 2 FAIL", "INV 1 FAIL"]);
});

test("the landing phase holds back until the aircraft has slowed down", () => {
  const { run, lines } = start("cruise", { tq1: 20, tq2: 20, height: 200, speed: 110, gearLeft: 100, gearNose: 100,
    gearRight: 100, autofeather: 1 });
  run(1);
  run(1, { fuel1: 1300, crossFeed: 1 });
  assert.deepEqual(lines(5).filter(text => text.startsWith("FUEL")), []);
  run(1, { ground: 1, speed: 60, height: 0 });
  assert.ok(lines(0.5).length > 4);
});

test("a message can wait and can stay", () => {
  const { run, lines } = start("cruise", { valve1: 0, valve2: 0 });
  run(4);
  assert.equal(lines()[0], "END");
  run(2);
  assert.equal(lines(1).length, 2);
  const ice = start("cruise", { ice: 5 });
  ice.run(1);
  assert.deepEqual(ice.lines(6), ["ICE DETECTED", "END"]);
  ice.run(200, { ice: 0 });
  assert.equal(ice.lines()[0], "ICE DETECTED");
  ice.run(120);
  assert.equal(ice.lines()[0], "END");
});

test("a stopped engine is a failure only when its lever still asks for power", () => {
  const stopped = { nh1: 5, burning1: 0, generatorFail1: 1, valve1: 0, np1: 3 };
  const failed = start("cruise"), feathered = start("cruise");
  failed.run(1);
  failed.run(1, stopped);
  assert.ok(failed.answer().window.rows.some(row => row.text === "L ENGINE FAIL"));
  feathered.run(1);
  feathered.run(1, { ...stopped, condition1: 0 });
  assert.ok(!feathered.answer().window.rows.some(row => row.text === "L ENGINE FAIL"));
});

test("electrics: a dead bus is told, and a standing engine's parts only where the manual has them", () => {
  const { run, lines } = start("cruise");
  run(1, { busVolts1: 0, essentialVolts: 12, inverterVolts1: 0, inverterVolts2: 0, generatorFail2: 1 });
  const seen = lines(4.5);
  for (const words of ["DC BUS 1 FAIL", "ESS BUS FAIL", "INV BUS 1 FAIL", "R DC GEN FAIL"]) {
    assert.ok(seen.includes(words), `${words} is not among ${seen}`);
  }
  const hot = start("cruise");
  hot.run(1, { generatorHot1: 1 });
  assert.ok(hot.lines(4.5).includes("L DC GEN OVHT"));
  // on the ground with only the right engine running, and idle, so that no take-off phase holds anything back
  const taxi = start("cruise", { ground: 1, nh1: 20, np1: 0, power1: 0, power2: 0, speed: 5, height: 0,
    extraVolts1: 0, extraVolts2: 0 });
  taxi.run(1);
  const told = taxi.lines(4.5);
  assert.ok(told.includes("NON-ESS 2 FAIL") && !told.includes("NON-ESS 1 FAIL"), String(told));
});

test("the take-off configuration: each item that the systems find wrong has its message", () => {
  const texts = (sample: string, changes: Parameters<typeof start>[1]) => {
    const one = start(sample, changes);
    one.run(1);
    return one.answer().window.rows.map(row => `${row.text} ${row.colour}`).filter(it =>
      /^(FLAPS|ELEV TRIM|PROP SPEED|P-BRK ON|AUTOFEATHER BUTTON) /.test(it));
  };
  const all = { wrongFlaps: 1, wrongTrim: 1, wrongProps: 1, wrongBrake: 1, parkingBrake: 1, wrongFeather: 1 };
  assert.deepEqual(texts("takeoff", all),
    ["AUTOFEATHER BUTTON amber", "FLAPS amber", "ELEV TRIM amber", "PROP SPEED amber", "P-BRK ON amber"]);
  assert.deepEqual(texts("takeoff", {}), []);
  assert.deepEqual(texts("takeoff", { flapLeft: 0, flapRight: 0, elevatorTrim: 13 }), [], "the screen does not judge");
  assert.deepEqual(texts("ground", {}), ["P-BRK ON cyan"]);
});

test("REF DATA: a key chooses the rating and opens its page, < goes back", () => {
  const { run, press } = start("ground");
  assert.equal(run(0.1).menu.title, "REF DATA");
  assert.equal(run(0.1).rating, undefined);
  const climb = press(2);
  assert.deepEqual([climb.menu.title, climb.rating], ["CLIMB", "CLB"]);
  near(climb.engines.sides[0].gauges[0].bug!, 85 * 2.7);
  assert.equal(press(0).menu.words.find(one => one.mark === "full")!.words, "CLIMB");
  assert.equal(press(0).menu.title, "MAIN");
  assert.equal(press(3).menu.title, "COPY");
  press(0);
  assert.equal(press(4).menu.title.slice(0, 5), "AHRS1");
  press(0);
  assert.equal(press(2).menu.title, "REF DATA");
});

test("go-around: the chosen data go, VREF stays with the flaps as they are, and the torque bug moves", () => {
  const { run, press, sent } = start("cruise", { flapLeft: 20, flapRight: 20 });
  press(3);
  sent.length = 0;
  const missed = run(0.2, { around: 1 });
  assert.equal(missed.menu.title, "REF DATA");
  assert.ok(missed.menu.words.every(one => !one.mark));
  for (const one of ["L:DO328_VREF 115", "L:DO328_VC 0", "L:DO328_REF_FLAPS 20", "L:DO328_REF_RATING 4"]) {
    assert.ok(sent.includes(one), `${one} not in ${sent}`);
  }
  assert.ok(!sent.some(one => one.startsWith("L:DO328_VFLO")));
  run(0.1, { flapLeft: 12, flapRight: 12 });
  assert.equal(sent.at(-1), "L:DO328_REF_FLAPS 12");
  // the next part of the flight is chosen as ever; on the ground the button changes nothing
  press(2);
  assert.ok(sent.includes("L:DO328_VREF 0"));
  const ground = start("ground");
  ground.press(1);
  assert.equal(ground.run(0.2, { around: 1 }).rating, "T/O");
});

test("the knob sets the boxed value, the speeds keep their order, and the box goes with a second press", () => {
  const { run, press } = start("ground");
  press(1);
  const v1 = () => run(0.1).menu.words[1];
  assert.equal(press(2).menu.knob, "SET");
  run(0.1, { knob: 49 });
  assert.deepEqual([v1().value, v1().mark], ["104", "box"]);
  run(0.1, { knob: 90 });
  assert.equal(v1().value, "107");
  assert.equal(press(2).menu.knob, "MSG");
  assert.equal(v1().mark, undefined);
});

test("torque by hand moves the bug, the computed one takes it back", () => {
  const { run, press } = start("ground");
  press(1);
  press(5);
  assert.equal(press(5).menu.torque!.byHand, true);
  const seen = run(0.1, { knob: 45 });
  assert.equal(seen.menu.torque!.manual, "99.5");
  near(seen.engines.sides[0].gauges[0].bug!, 99.5 * 2.7);
  near(press(4).engines.sides[0].gauges[0].bug!, 270);
});

test("after a landing the data are void", () => {
  const { run } = start("cruise");
  assert.equal(run(1).rating, "CRZ");
  assert.equal(run(1, { ground: 1, speed: 90 }).rating, "CRZ");
  assert.equal(run(1, { np1: 60, np2: 60 }).rating, undefined);
});

test("flaps and trims in take-off mode", () => {
  const { run } = start("takeoff");
  const right = run(0.3).flight;
  assert.deepEqual([right.trims.band, right.trims.colour, right.flaps.colours[0]], [true, "green", "cyan"]);
  assert.equal(right.flaps.asked, undefined);
  const wrong = run(0.1, { flapLeft: 5, flapRight: 5, elevatorTrim: 7 }).flight;
  assert.deepEqual([wrong.trims.band, wrong.trims.colour, wrong.flaps.colours[0]], [false, "white", "amber"]);
  assert.equal(wrong.flaps.asked, 12);
  const colour = (it: number) => run(0.1, { flapLeft: it, flapRight: it }).flight.flaps.colours[0];
  assert.deepEqual([11.4, 11.6, 12.4, 12.6].map(colour), ["amber", "cyan", "cyan", "amber"]);
  assert.equal(run(0.1, { ground: 0, altitude: 900 }).flight.flaps.colours[0], "cyan");
});

test("a trim without a signal has no pointer", () => {
  const { aileron, rudder, elevator } = start("cruise", { aileronSignal: 0, elevatorSignal1: 0 }).run(0.3).flight.trims;
  assert.deepEqual([aileron, elevator, rudder === undefined], [undefined, undefined, false]);
});

test("the cabin box", () => {
  const { cabin } = start("trouble").run(0.1).flight;
  assert.deepEqual([cabin.altitude, cabin.rate, cabin.climbs, cabin.heat], ["5400", "450", true, "24"]);
  assert.equal(start("cruise", { cabinRate: -320 }).run(0.1).flight.cabin.climbs, false);
  const ours = start("cruise", { ...WELL, ownRate: 300, cabinHeat: 19.4 }).run(0.1).flight.cabin;
  assert.deepEqual([ours.altitude, ours.rate, ours.heat], ["5300", "300", "19"]);
});

test("the picture stays cheap", () => {
  for (const sample of Object.keys(samples)) {
    const { pen, calls } = fake(), memory = shown.start();
    shown.draw(pen, shown.step(samples[sample], memory, 0.1));
    const strokes = calls.filter(call => call.name === "stroke").length;
    assert.ok(strokes < 400, `${sample}: ${strokes}`);
  }
  assert.ok(shows(shown, "cruise").includes("FF KG/HR"));
});

test("the speeds of the chosen part of the flight go to the flight displays, once", () => {
  const { run, press, sent } = start("ground");
  run(1);
  assert.ok(sent.includes("L:DO328_V1 0"));
  sent.length = 0;
  press(1);
  assert.deepEqual(sent.filter(one => one.includes("DO328_V")), ["L:DO328_V1 105", "L:DO328_VR 107", "L:DO328_V2 113",
    "L:DO328_VFSC 132"]);
  assert.deepEqual(sent.filter(one => one.includes("DO328_REF")),
    ["L:DO328_REF_RATING 1", "L:DO328_REF_FLAPS 12", "L:DO328_REF_TORQUE 100"]);
  sent.length = 0;
  run(1);
  assert.deepEqual(sent.filter(one => one.includes("DO328_V")), []);
});

test("the torque bug follows the table: less on a hot day and at a high field", () => {
  const asked = (changes: Record<string, number>) => {
    const { run, press, sent } = start("ground", changes);
    run(1);
    press(1);
    return sent.filter(one => one.includes("REF_TORQUE")).pop();
  };
  // PDF page 281 of AOM volume 1
  assert.equal(asked({ altitude: 0, outside: 35 }), "L:DO328_REF_TORQUE 90.6");
  assert.equal(asked({ altitude: 6000, outside: 20 }), "L:DO328_REF_TORQUE 82.7");
});

test("the TEST menu of the other screens fills the message window while its key is held", () => {
  const words = shows(eicas(1), "cruise", { test2: 4 });
  assert.equal(words.filter(one => one === "CAS TEST").length, 13);
  assert.ok(words.includes("END") && !shows(eicas(1), "cruise").includes("CAS TEST"));
  assert.ok(shows(eicas(1), "cruise", { groundFail: 1 }).includes("GPWS FAIL"));
});

test("the flight guidance's messages, and the green arrow the way to trim the ailerons", () => {
  const told = (changed: Partial<Seen>) => start("cruise", changed).lines(6);
  for (const [changed, words] of [
    [{ dataFail: 1 }, "FGC DATA FAIL"], [{ headingOff: 1 }, "FGC HDG HLD OFF"], [{ lateralOff: 1 }, "FGC LAT MODE OFF"],
    [{ verticalOff: 1 }, "FGC VERT MODE OFF"], [{ yawOff: 1 }, "YD OFF"], [{ trimFail: 1 }, "EL TRIM FAIL"],
    [{ pitchMistrim: 1 }, "EL MISTRIM NOSE UP"], [{ pitchMistrim: -1 }, "EL MISTRIM NOSE DN"],
    [{ rollMistrim: -1 }, "AIL MISTRIM"], [{ loadHigh: 1 }, "ELEV DISC LOAD HI"],
    [{ allGone: 1 }, "AP/YD OFF-FD FAIL"], [{ invalid: 1 }, "CPL DATA INVALID"],
    [{ oneAttitude: 1 }, "FGC ATT/HDG DATA"], [{ oneAirData: 1 }, "FGC MADC DATA"],
    [{ wrongSource: 1 }, "FGC NAV SOURCE"], [{ selfTest: 1 }, "FGC SYSTEM TEST"],
  ] as const) assert.deepEqual(told(changed), [words, "END"]);
  const arrow = (rollMistrim: number) => start("cruise", { rollMistrim }).run(0.1).flight.trims.arrow;
  assert.deepEqual([0, 1, -1].map(arrow), [undefined, 1, -1]);
});

test("the cabin box takes the colours of the pressure page", () => {
  const colours = (ownAltitude: number, ownRate: number) => {
    const { cabin } = start("cruise", { ...WELL, ownAltitude, ownRate }).run(0.1).flight;
    return [cabin.heights, cabin.rates];
  };
  assert.deepEqual(colours(5300, 300), ["white", "white"]);
  assert.deepEqual(colours(9600, -1500), ["red", "amber"]);
  assert.deepEqual(colours(8000, 3000), ["white", "red"]);
});

// handbook, PDF page 154
test("a blocked fuel filter of either kind is the same caution", () => {
  for (const changed of [{ filter1: 1 }, { lpFilter2: 1 }]) {
    const { run, answer } = start("cruise", changed);
    run(3);
    assert.ok(answer().window.rows.some(row => row.text === "FUEL FILT BYPASS"), JSON.stringify(changed));
  }
});
