/** The rudder limiter's line: five states and what is remembered between the two speeds. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { Limiter, LIMITING, type Limits } from "../src/kit/limiter.ts";

/** The line after some steps, each with its speed and what differs. */
const line = (...steps: [ias: number, more?: Partial<Limits>][]) => {
  const limiter = new Limiter();
  for (const [ias, more] of steps) limiter.step({ ...LIMITING, ...more }, ias);
  return `${limiter.told.colour} ${limiter.told.text}`;
};
const LOST = { rudderFed: 0 }, STUCK = { rudderStuck: 1 };

test("a healthy limiter goes in above 160 knots and out below 155", () => {
  assert.deepEqual([line([161]), line([154])], ["cyan RUDDER LIMITED", "cyan RUDDER NOT LIMITED"]);
  assert.deepEqual([line([154], [159]), line([161], [156])], ["cyan RUDDER NOT LIMITED", "cyan RUDDER LIMITED"]);
});

test("without power, or stuck, it stays where it is and turns amber at the other speed", () => {
  for (const fault of [LOST, STUCK]) {
    assert.equal(line([170], [170, fault], [156, fault]), "cyan RUDDER LIMITED");
    assert.equal(line([170], [170, fault], [154, fault]), "amber RUDDER LIMITED");
    assert.equal(line([140], [159, fault]), "cyan RUDDER NOT LIMITED");
    assert.equal(line([140], [161, fault]), "amber RUDDER NOT LIMITED");
    // no flicker between the two speeds
    assert.equal(line([170], [150, fault], [158, fault]), "amber RUDDER LIMITED");
    assert.equal(line([170], [150, fault], [161, fault]), "cyan RUDDER LIMITED");
  }
});

test("a failure that is only planned changes nothing yet", () => {
  for (const plan of [3, 6]) {
    assert.equal(line([170], [150, { rudderBroken: plan, rudderStuck: plan }]), "cyan RUDDER NOT LIMITED");
  }
});

test("the button TEST TAB LOCK puts the bolt in at any speed, and it says so", () => {
  assert.equal(line([0], [0, { rudderTest: 1 }]), "cyan RUDDER LIMITED");
  assert.equal(line([0], [0, { rudderTest: 1 }], [0]), "cyan RUDDER NOT LIMITED");
});

test("the button frees it, whatever has failed, and a limiter that stopped halfway has its own word", () => {
  assert.equal(line([170], [170, { rudderBroken: 1 }]), "amber RUDDER LIMIT FAIL");
  for (const fault of [{}, LOST, STUCK, { rudderBroken: 1 }]) {
    assert.equal(line([170], [150, { ...fault, rudderFree: 1 }]), "cyan RUDDER MAN UNLIMIT");
  }
  // pushed in again without power it stays out
  assert.equal(line([170], [170, { ...LOST, rudderFree: 1 }], [150, LOST]), "cyan RUDDER NOT LIMITED");
});
