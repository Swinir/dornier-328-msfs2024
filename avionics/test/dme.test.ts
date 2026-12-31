/** A distance measuring equipment that is held on a channel of its own: DME HOLD. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { channel, FREE, held, holding, HOLD, measured } from "../src/kit/dme.ts";
import { mfd } from "../src/mfd/mfd.ts";
import { pfd } from "../src/pfd/pfd.ts";
import { rmu } from "../src/small/rmu.ts";
import { shows } from "./fake.ts";

const HELD = { hold1: 113.7, heldThere1: 1, heldDme1: 21.4 };

test("each frequency has its TACAN channel", () => {
  assert.deepEqual([108, 110.4, 112.25, 112.3, 113.7, 117.95].map(channel),
    ["017X", "041X", "059Y", "070X", "084X", "126Y"]);
});

test("a held one measures by its own receiver, whatever the NAV receiver does", () => {
  const now = { ...FREE, hasDme1: 1, hasDme2: 1, dme1: 5.2, dme2: 7.1 };
  assert.deepEqual([measured(now, 1, true), measured(now, 1, false), measured(now, 2, true)], [5.2, undefined, 7.1]);
  assert.deepEqual([held({ ...now, ...HELD }, 1), held({ ...now, ...HELD }, 2)], [true, false]);
  assert.deepEqual([measured({ ...now, ...HELD }, 1, false), measured({ ...now, ...HELD }, 2, true)], [21.4, 7.1]);
  assert.equal(measured({ ...now, ...HELD, heldThere1: 0 }, 1, true), undefined, "out of reach");
  assert.equal(measured({ ...now, ...HELD, dmeFail1: 1 } as typeof now, 1, true), undefined);
  assert.deepEqual([HOLD.heldThere2[0], HOLD.heldDme1[0]], ["NAV HAS DME:4", "NAV DME:3"]);
});

test("the orders: the frequency for all screens, and the receiver that measures", () => {
  assert.deepEqual(holding(2, 113.7), [["L:DO328_DME_HOLD_2", "number", 113.7], ["K:NAV4_RADIO_SET_HZ", "Hz", 113700000]]);
  assert.deepEqual(holding(1, 0), [["L:DO328_DME_HOLD_1", "number", 0]]);
});

test("the big screens show the distance of a held one with an amber H", () => {
  for (const [display, sample] of [[pfd(1), "approach"], [mfd(1), "approach"]] as const) {
    const free = shows(display, sample), words = shows(display, sample, HELD);
    assert.ok(!free.includes("H") && !free.includes("21.4NM"));
    assert.ok(words.includes("H") && words.includes("21.4NM"));
    assert.ok(shows(display, sample, { ...HELD, navFail1: 1 }).includes("21.4NM"), "its receiver is another one");
    assert.ok(!shows(display, sample, { ...HELD, dmeFed1: 0 }).includes("21.4NM"));
  }
});

test("the key DME: held as a frequency, as a channel, and free again; the knobs tune it alone", () => {
  const shown = rmu(1), memory = shown.start();
  let now: any = shown.samples.flight;
  shown.step(now, memory, 0);
  const push = (key: string) => {
    const { send } = shown.step({ ...now, [key]: 1 }, memory, 0.1);
    shown.step(now, memory, 0.1);
    return send;
  };
  const line = () => (shown.step(now, memory, 0.1) as any).nav.name;
  assert.deepEqual(push("DME"), holding(1, 110.4));
  now = { ...now, hold1: 110.4 };
  assert.equal(line(), "DME H 110.40");
  push("R2"), push("R2");
  assert.deepEqual(shown.step({ ...now, TUNE_OUTER: 1 }, memory, 0.1).send, holding(1, 111.4));
  now = { ...now, hold1: 111.4, TUNE_OUTER: 1 };
  assert.deepEqual(push("DME"), []);
  assert.equal(line(), "DME H 051X");
  assert.deepEqual(push("DME"), holding(1, 0));
  now = { ...now, hold1: 0 };
  assert.match(line(), /^TEMP/);
  now = { ...now, dmeFail1: 1 };
  assert.deepEqual(push("DME"), [], "a dead one is not held");
});
