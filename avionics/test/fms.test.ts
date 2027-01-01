import assert from "node:assert/strict";
import { test } from "node:test";
import { fms } from "../src/small/fms.ts";
import { Flight } from "../src/small/fms_flight.ts";
import { navEntry } from "../src/small/fms_more.ts";
import { activeOf, clockOf, leg, letterOf, levelOf, placesOf, spanOf } from "../src/small/fms_plan.ts";
import { SAMPLES } from "../src/small/fms_sources.ts";

function start(changed: object = {}) {
  const shown = fms(1), memory = shown.start(), idle: any = { ...shown.samples.plan, ...changed };
  shown.step(idle, memory, 0);
  const step = (more: object = {}, seconds = 0.1): any => shown.step({ ...idle, ...more }, memory, seconds);
  return {
    step,
    press(...keys: string[]) {
      let last: any;
      for (const key of keys) {
        last = step({ [key]: 1 });
        step();
      }
      return last;
    },
    row: (n: number) => step().page.pieces.filter((one: any) => one.row === n).map((one: any) => one.words),
  };
}

test("letters go into the scratch pad and CLR takes them back", () => {
  const unit = start();
  assert.equal(unit.press("K", "P", "T", "1", "SLASH", "POINT").pad, "KPT1/.");
  assert.equal(unit.press("CLR", "CLR").pad, "KPT1");
  assert.equal(unit.press("PLUS_MINUS").pad, "KPT1-");
  assert.equal(unit.press("PLUS_MINUS").pad, "KPT1+");
  unit.step({ CLR: 1 }, 0.1);
  assert.equal(unit.step({ CLR: 1 }, 0.3).pad, "KPT1");
  assert.equal(unit.step({ CLR: 1 }, 0.25).pad, "KPT");
});

test("DEL writes *DELETE*, CLR removes it whole", () => {
  const unit = start();
  assert.equal(unit.press("DEL").pad, "*DELETE*");
  assert.equal(unit.press("CLR").pad, "");
});

test("a line is copied to an empty pad, an entry that is not known yet is refused and kept", () => {
  const unit = start();
  assert.equal(unit.press("LINE_L2").pad, "TRA");
  const refused = unit.press("NAV", "LINE_L2");
  assert.deepEqual([refused.pad, refused.alert], ["NOT AVAILABLE", true]);
  assert.equal(unit.press("DEL").pad, "NOT AVAILABLE");
  assert.equal(unit.press("CLR").pad, "TRA");
});

test("the function keys open their pages, PREV and NEXT go round", () => {
  const unit = start(), title = () => { const { page } = unit.step(); return `${page.title} ${page.sheet}`; };
  assert.equal(title(), "ACTIVE FLT PLAN 1");
  for (const [key, name] of [["PROG", "PROGRESS"], ["NAV", "NAV INDEX"], ["PERF", "PERF INDEX"],
    ["DIR", "ACTIVE FLIGHT PLAN"], ["FPL", "ACTIVE FLT PLAN"]]) {
    unit.press(key);
    assert.equal(title(), `${name} 1`);
  }
  unit.press("PROG", "PREV");
  assert.equal(title(), "PROGRESS 3");
  unit.press("NEXT");
  assert.equal(title(), "PROGRESS 1");
  unit.press("NAV", "LINE_R4");
  assert.equal(title(), "TUNE 1");
  assert.equal(unit.press("NAV", "LINE_L2").pad, "NOT AVAILABLE");
});

test("the tune page takes a NAV frequency and refuses a wrong one", () => {
  const unit = start();
  unit.press("NAV", "LINE_R4");
  const good = unit.press("1", "1", "0", "POINT", "3", "LINE_L1");
  assert.deepEqual([good.send, good.pad], [[["K:NAV1_RADIO_SET_HZ", "Hz", 110300000]], ""]);
  assert.deepEqual(unit.press("1", "1", "3", "LINE_R2").send, [["K:NAV2_STBY_SET_HZ", "Hz", 113000000]]);
  assert.equal(unit.press("1", "2", "0", "LINE_L1").pad, "INVALID ENTRY");
  assert.deepEqual(["117.95", "118", "110.33", "107.9", "11O.3"].map(navEntry),
    [117.95, undefined, undefined, undefined, undefined]);
});

test("every page can be drawn from every index prompt", () => {
  for (const key of ["PERF", "NAV"]) {
    for (const line of ["LINE_L1", "LINE_L2", "LINE_L3", "LINE_L4", "LINE_R1", "LINE_R2", "LINE_R3", "LINE_R4"]) {
      for (const turned of [[], ["NEXT"]]) {
        const unit = start();
        unit.press(key, ...turned, line);
        for (const { at, words } of unit.step().page.pieces) {
          assert.ok(at >= 0 && at + words.length <= 24, `${key} ${line}: ${words}`);
          assert.doesNotMatch(words, /NaN|undefined|Infinity/);
        }
      }
    }
  }
});

test("the plan counts from the place behind us", () => {
  const places = placesOf(SAMPLES.plan);
  assert.deepEqual(places.map(one => one.ident), ["KPT", "TRA", "WIL", "FRI", "SPR", "LSGG"]);
  assert.equal(places[1].far, 39);
  assert.ok(places[5].far! > 160 && places[5].far! < 180);
  assert.deepEqual(placesOf(SAMPLES.empty), []);
  // The simulator's own names win when its list does not fit them.
  assert.deepEqual(placesOf({ ...SAMPLES.plan, next: "ABC", previous: "DEF" }).map(one => one.ident), ["DEF", "ABC"]);
  assert.equal(placesOf({ ...SAMPLES.plan, speed: 0 })[1].wait, undefined);
});

test("a plan that is on the flight bag only: the leg nearest to us counts", () => {
  const { bag, plan } = SAMPLES, places = placesOf(bag), flown = placesOf(plan);
  assert.deepEqual(places.map(one => one.ident), flown.map(one => one.ident));
  assert.ok(Math.abs(places[1].far! - 39) < 1 && Math.abs(places[1].course! - 266) < 2, JSON.stringify(places[1]));
  assert.deepEqual(placesOf({ ...bag, route: [] }), []);
  // a mile and more to the north of a leg that goes west is to its right
  const aside = (more: object) => activeOf({ ...bag, ...more } as typeof bag)!.aside;
  assert.ok(Math.abs(aside({ lat: 47.77 }) - aside({}) - 2.9) < 0.1 && aside({ lat: 47.6 }) < 0);
});

test("each place has the height that the plan gives it, with a letter for above and below", () => {
  const unit = start();
  assert.ok(unit.row(7).includes("---/12000A"));
  unit.press("NEXT");
  assert.ok(unit.row(5).includes("---/7000"));
  assert.equal(letterOf("below"), "B");
  // a limit of the plan goes before the simulator's height of the active place
  const { route } = SAMPLES.plan, one = { ...route[2], feet: 9000, limit: "below" as const };
  assert.deepEqual([route, [route[0], route[1], one, ...route.slice(3)]].map(route =>
    placesOf({ ...SAMPLES.plan, route })[1].height), [14000, 9000]);
});

test("progress: a letter behind the frequency says who has tuned, and the third page has the cross track", () => {
  const unit = start();
  unit.press("PROG");
  assert.deepEqual(unit.row(7), ["KPT 109.60R", "TRA 114.30R"]);
  unit.press("NAV", "LINE_R4");
  assert.equal(unit.press("1", "0", "9", "POINT", "6", "LINE_L1").send.length, 1);
  unit.press("PROG");
  assert.deepEqual(unit.row(7), ["KPT 109.60M", "TRA 114.30R"]);
  assert.equal(unit.step({ nav1: 110 }).page.pieces.find((one: any) => one.row === 7).words, "KPT 110.00R");
  unit.press("PREV");
  assert.deepEqual(unit.row(3), ["R0.1NM", "---"]);
  unit.press("2", "LINE_R1");
});

test("the place behind us gets the time when we passed it", () => {
  const unit = start();
  unit.step({ next: "WIL", previous: "TRA", index: 3, time: 53000 });
  const { page } = unit.step({ next: "WIL", previous: "TRA", index: 3, time: 53060 });
  assert.ok(page.pieces.some((one: any) => one.row === 3 && one.words === "1443Z"));
});

test("legs, times and levels", () => {
  const east = leg({ ident: "", lat: 0, lon: 0 }, { ident: "", lat: 0, lon: 1 });
  assert.ok(Math.abs(east.course - 90) < 1e-9 && Math.abs(east.miles - 60) < 1e-9);
  assert.deepEqual([clockOf(51753), clockOf(86400 + 60), clockOf(undefined)], ["1422", "0001", "----"]);
  assert.deepEqual([spanOf(5040), spanOf(undefined)], ["01+24", "--+--"]);
  assert.deepEqual([levelOf(14000), levelOf(29000), levelOf(undefined)], ["14000", "FL290", "-----"]);
});

test("the flight summary runs from take-off to landing", () => {
  const flight = new Flight(), roll = { ...SAMPLES.plan, ground: 1, cas: 90, time: 1000 };
  flight.follow(roll, 1);
  flight.follow({ ...roll, ground: 0 }, 1);
  assert.equal(flight.off, 1000);
  for (let i = 0; i < 3600; i++) flight.follow({ ...roll, ground: 0, time: 1000 + i, flow1: 300, flow2: 300 }, 1);
  assert.ok(Math.abs(flight.burnt - 600) < 1 && Math.abs(flight.air - 291) < 1);
  flight.follow({ ...roll, time: 4600 }, 1);
  assert.equal(flight.on, 4600);
  const burnt = flight.burnt;
  flight.follow({ ...roll, time: 4700 }, 1);
  assert.equal(flight.burnt, burnt);
});

test("the two prompts at the foot of the last PERF INIT page stand apart", () => {
  const unit = start({ ground: 1 });
  unit.press("PERF", "LINE_L1", "LINE_R4", "LINE_R4", "1", "5", "0", "0", "0", "LINE_L2", "LINE_R4");
  const words: string[] = unit.row(8);
  assert.ok(words.some(one => one.includes("CONFIRM INIT")), words.join("|"));
  assert.ok(words.join("").length < 24, words.join("|"));          // a line has 24 cells
});
