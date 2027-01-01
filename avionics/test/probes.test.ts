import assert from "node:assert/strict";
import { test } from "node:test";
import { OPEN, probed } from "../src/kit/probes.ts";
import { sensed as multifunction } from "../src/mfd/sensed.ts";
import { mfd } from "../src/mfd/mfd.ts";
import { pfd } from "../src/pfd/pfd.ts";
import { sensed } from "../src/pfd/sensed.ts";
import { altimeter } from "../src/small/altimeter.ts";

/** The left air data computer with both its probe and its port blocked. */
const LEFT = { probeBlocked1: 3, probeIas1: 150, probeMach1: 0.3, probeOff1: -2000 };

test("an open probe changes nothing", () => {
  assert.equal(probed(OPEN, 1), undefined);
  assert.deepEqual(probed({ ...OPEN, ...LEFT }, 1), { ias: 150, mach: 0.3, off: -2000, still: true });
  assert.equal(probed({ ...OPEN, ...LEFT, probeBlocked1: 1 }, 1)!.still, false, "the probe alone leaves the port");
});

test("each pilot's screen shows what their own air data computer has", () => {
  const read = { ...pfd(1).samples.cruise, ias: 210, altitude1: 15000, altitude2: 15000, vertical: 900, ...LEFT };
  const mine = sensed(read, 1).now, theirs = sensed(read, 2).now;
  assert.deepEqual([mine.ias, mine.mach, mine.altitude1, mine.vertical], [150, 0.3, 13000, 0]);
  assert.deepEqual([theirs.ias, theirs.altitude2, theirs.vertical], [210, 15000, 900]);
});

test("the multifunction display goes by the same", () => {
  const read = { ...mfd(1).samples.cruise, ias: 200, tas: 260, altitude: 15000, vertical: 900, ...LEFT };
  const { now } = multifunction(read, 1);
  assert.deepEqual([now.ias, now.altitude, now.vertical, Math.round(now.tas)], [150, 13000, 0, 195]);
});

test("the standby instrument has its own probe", () => {
  const shown = altimeter(1), read = { ...shown.samples.cruise, probeBlocked3: 2, probeIas3: 120, probeOff3: 520 };
  const picture = shown.step(read, shown.start(), 0.1);
  assert.equal(picture.speed, 120);
  assert.deepEqual(picture.drums, shown.step({ ...shown.samples.cruise, altitude: 18040 }, shown.start(), 0.1).drums);
});
