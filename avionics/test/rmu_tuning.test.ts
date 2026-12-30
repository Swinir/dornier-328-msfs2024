import assert from "node:assert/strict";
import { test } from "node:test";
import { COM, COM_NARROW, NAV, codeAfter, packed, tuned, tunedAdf } from "../src/small/rmu_tuning.ts";

const after = (...how: Parameters<typeof tuned>) => tuned(...how).toFixed(3);

test("COM: whole MHz and 25 kHz, both going round", () => {
  assert.equal(after(COM, 121.7, 1, 0), "122.700");
  assert.equal(after(COM, 136.975, 1, 0), "118.975");
  assert.equal(after(COM, 118, -1, 0), "136.000");
  assert.equal(after(COM, 121.7, 0, 1), "121.725");
  assert.equal(after(COM, 121.975, 0, 1), "121.000");
  assert.equal(after(COM, 121, 0, -1), "121.975");
});

test("COM with 8.33 kHz: only the names of channels", () => {
  assert.equal(after(COM_NARROW, 132.005, 0, 1), "132.010");
  assert.equal(after(COM_NARROW, 132.015, 0, 1), "132.025");
  assert.equal(after(COM_NARROW, 132.09, 0, 1), "132.100");
  assert.equal(after(COM_NARROW, 132.99, 0, 1), "132.000");
  assert.equal(COM_NARROW.parts.length, 160);
});

test("NAV: 108.00 to 117.95 in 50 kHz", () => {
  assert.equal(after(NAV, 117.95, 1, 1), "108.000");
  assert.equal(after(NAV, 108, -1, -1), "117.950");
});

test("a strange frequency comes back into the band", () => {
  assert.equal(after(COM, 0, 0, 0), "118.000");
  assert.equal(after(COM, 1e9, 1, 0), "118.000");
  assert.equal(after(COM, 121.703, 0, 1), "121.725");
});

test("ADF: half kHz inside, tens outside, 100 to 1749.5", () => {
  assert.equal(tunedAdf(278, 0, 1), 278.5);
  assert.equal(tunedAdf(278, 1, 0), 288);
  assert.equal(tunedAdf(1749.5, 0, 1), 100);
});

test("codes: two pairs of figures from 0 to 7", () => {
  assert.equal(codeAfter(1200, 0, 1), 1201);
  assert.equal(codeAfter(1207, 0, 1), 1210);
  assert.equal(codeAfter(1277, 0, 1), 1200);
  assert.equal(codeAfter(1200, -1, 0), 1100 + 0 + 0);
  assert.equal(codeAfter(77, -1, 0), 7777);
  assert.equal(codeAfter(1700, 1, 0), 2000);
});

test("the packed numbers of the events", () => {
  assert.equal(packed(1200), 0x1200);
  assert.equal(packed(2780000), 0x02780000);
});
