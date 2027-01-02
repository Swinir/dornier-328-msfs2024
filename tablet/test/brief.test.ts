/** The load from SimBrief: reading the answer, the pilot's number, and what gets loaded. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { Brief, type Desk } from "../src/pages/brief.ts";
import { carry, dryWith, unfit } from "../src/pages/load.ts";
import { desk as real } from "../src/sim.ts";
import { address, type Plan, read } from "../src/simbrief.ts";
import { ANSWER, desk, UNKNOWN } from "./answers.ts";
import { STANDS } from "./stands.ts";

const at = (changes: Record<string, number> = {}) => (name: string): number =>
  ({ ...STANDS.loaded, ...changes } as Record<string, number>)[name] ?? 0;
const near = (is: number, wanted: number, by = 0.5) => assert.ok(Math.abs(is - wanted) <= by, `${is}, not ${wanted}`);
const PLAN = read(ANSWER) as Plan;
const seen = (brief: Brief, now = at()) => JSON.stringify(brief.view(now));
/** Taps one after the other, and lets the answers come. */
async function tap(brief: Brief, ...names: string[]) {
  let orders = brief.press("brief-close", at());
  for (const name of names) {
    orders = brief.press("brief-" + name, at());
    await new Promise(done => { setImmediate(done); });
  }
  return orders;
}

test("a plan is read in pounds, from kilograms or pounds", () => {
  assert.deepEqual([PLAN.flight, PLAN.from, PLAN.to, PLAN.type, PLAN.people], ["DOR328", "EDMO", "EDNY", "D328", 24]);
  near(PLAN.cargo, 881.8);
  near(PLAN.fuel, 3306.9);
  near(PLAN.dry, 25456.7);
  near((read({ ...ANSWER, params: { units: "lbs" } }) as Plan).fuel, 1500);
});

test("anything that is not a whole plan gives a word and no plan", () => {
  assert.match(read(UNKNOWN) as string, /does not know/);
  assert.match(read({ fetch: { status: "Error: No flight plan on file" } }) as string, /says: No flight plan on file/);
  for (const answer of [undefined, null, "", 7, [], {}, { ...ANSWER, params: {} },
    { ...ANSWER, params: { units: "stone" } }, { ...ANSWER, weights: { cargo: [], pax_count: [] } }, { ...ANSWER, fuel: { plan_ramp: "-5" } },
    { ...ANSWER, fuel: { plan_ramp: "much" } }, { ...ANSWER, weights: { ...ANSWER.weights, pax_count_actual: "" } }]) {
    assert.match(read(answer) as string, /can read/, JSON.stringify(answer));
  }
});

test("only digits go into the address", () => {
  assert.equal(address("12&x=3"), "https://www.simbrief.com/api/xml.fetcher.php?userid=123&json=1");
});

test("the plan's load goes into seats, baggage parts and tanks", () => {
  const orders = carry({ ...PLAN, cargo: 1000 }, at());
  const of = (name: string) => orders.filter(({ variable }) => variable.includes(name)).map(({ value }) => value);
  const weights = of("PAYLOAD"), gallons = of("TANK");
  near(weights.slice(0, 5).reduce((sum, value) => sum + value, 0), 24 * 189);
  assert.deepEqual(weights.slice(5).map(Math.round), [882, 118]);
  near(gallons.reduce((sum, value) => sum + value, 0) * 6.7, PLAN.fuel);
  near(dryWith(PLAN, at()), 19665 + 2 * 187 + 24 * 189 + PLAN.cargo);
});

test("what does not fit is told and not loaded", async () => {
  assert.equal(unfit(PLAN, at()), "");
  assert.match(unfit({ ...PLAN, people: 33 }, at()), /too many/);
  assert.match(unfit({ ...PLAN, cargo: 1700 }, at()), /46 lb more/);
  assert.match(unfit({ ...PLAN, fuel: 9000 }, at()), /more than the tanks/);
  const heavy = { ...ANSWER, weights: { ...ANSWER.weights, pax_count_actual: "50" } };
  const brief = new Brief({ ...desk, pilot: () => "123456", ask: () => Promise.resolve(heavy) });
  assert.deepEqual(await tap(brief, "open", "load"), []);
  assert.match(seen(brief), /50 passengers are too many/);
});

test("the number is typed once, kept when SimBrief knows it, and the plan loads after a second tap", async () => {
  let kept = "";
  const brief = new Brief({ ...desk, pilot: () => kept, keep: pilot => { kept = pilot; } });
  await tap(brief, "open", "9", "get");
  assert.match(seen(brief), /does not know this Pilot ID/);
  assert.equal(kept, "");
  assert.deepEqual(await tap(brief, "open", "1", "2", "3", "4", "5", "7", "back", "6", "get"), []);
  assert.equal(kept, "123456");
  assert.match(seen(brief), /EDMO to EDNY/);
  assert.equal((await tap(brief, "open", "load")).length, 13);
  assert.equal(brief.step, "shut");
});

test("nothing is loaded in flight", async () => {
  const brief = new Brief({ ...desk, pilot: () => "123456" });
  await tap(brief, "open");
  assert.deepEqual(brief.press("brief-load", at({ GROUND_STANDS: 0 })), []);
  assert.ok(!seen(brief, at({ GROUND_STANDS: 0 })).includes("brief-load"));
});

test("no answer is told, and an answer that nobody waits for any more is left alone", async () => {
  const dead: Desk = { ...desk, pilot: () => "1", ask: () => Promise.reject(new Error("no net")) };
  const brief = new Brief(dead);
  await tap(brief, "open");
  assert.match(seen(brief), /No answer from SimBrief/);
  let answer: (value: unknown) => void = () => undefined;
  const slow = new Brief({ ...dead, ask: () => new Promise(done => { answer = done; }) });
  await tap(slow, "open", "close");
  answer(ANSWER);
  await new Promise(done => { setImmediate(done); });
  assert.equal(slow.step, "shut");
});

test("a plan that reckons with another empty weight gets a word", async () => {
  const far = { ...ANSWER, weights: { ...ANSWER.weights, est_zfw: "13000" } };
  const brief = new Brief({ ...desk, pilot: () => "1", ask: () => Promise.resolve(far) });
  await tap(brief, "open");
  assert.match(seen(brief), /lighter than in the plan/);
  assert.match(seen(brief), /brief-load/);
});

test("a time of making that no date can hold is left out, and the page still shows", async () => {
  const odd = { ...ANSWER, params: { units: "kgs", time_generated: "1e20" } };
  assert.equal((read(odd) as Plan).made, 0);
  const brief = new Brief({ ...desk, pilot: () => "1", ask: () => Promise.resolve(odd) });
  await tap(brief, "open");
  assert.match(seen(brief), /EDMO to EDNY/);
});

test("an answer that is not in SimBrief's form is not taken for a computer without network", async () => {
  const { fetch } = globalThis;
  try {
    globalThis.fetch = () => Promise.resolve(new Response("<html>Down for maintenance</html>", { status: 503 }));
    assert.match(read(await real.ask("1")) as string, /can read/);
    globalThis.fetch = () => Promise.reject(new TypeError("no network"));
    await assert.rejects(real.ask("1"));
  } finally {
    globalThis.fetch = fetch;
  }
});
