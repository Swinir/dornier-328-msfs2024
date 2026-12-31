import assert from "node:assert/strict";
import { test } from "node:test";
import { clock, MODES } from "../src/small/clock.ts";

/** A clock with fingers: `press` pushes a button and lets it go. */
function made() {
  const shown = clock(1), memory = shown.start();
  let now = { ...shown.samples.day };
  /** What the alarm's variable was set to. */
  const sent: unknown[] = [];
  const wait = (seconds: number, change = {}) => {
    now = { ...now, ...change };
    const picture = shown.step(now, memory, seconds);
    sent.push(...picture.send.map(one => one[2]));
    return picture;
  };
  const press = (name: "mode" | "start" | "reset", seconds = 0) => {
    wait(0, { [name]: 1 });
    wait(seconds);
    return wait(0, { [name]: 0 });
  };
  const to = (mode: typeof MODES[number]) => {
    while (MODES[wait(0).mode] !== mode) press("mode");
    return wait(0);
  };
  return { wait, press, to, sent };
}

test("it shows the world's and the local time, whose hours the crew can change", () => {
  const { wait, press, to } = made();
  assert.deepEqual(wait(0), { mode: 1, parts: ["14", "22", "33"], dots: true,
    send: [["L:DO328_CLOCK_ALARM_L", "number", 0]] });
  assert.deepEqual(to("LT").parts, ["16", "22", "33"]);
  assert.deepEqual(press("reset").parts, ["16", "", ""]);
  assert.equal(press("mode").mode, 0);                       // no other mode while it is set
  press("start");
  assert.deepEqual(press("reset").parts, ["17", "22", "33"]);
  assert.deepEqual(to("DATE"), { mode: 5, parts: ["06", "14", "26"], dots: false, send: [] });
});

test("the flight's time runs in the air alone and is not cleared there", () => {
  const { wait, press, to } = made();
  to("FLIGHT");
  wait(50);
  wait(100, { ground: 0 });
  assert.deepEqual(press("reset").parts, ["00", "01", "40"]);
  assert.deepEqual(wait(50, { ground: 1 }).parts, ["00", "01", "40"]);
  assert.deepEqual(press("reset").parts, ["00", "00", "00"]);
});

test("the watch runs on in other modes, stops and goes back to zero", () => {
  const { wait, press, to } = made();
  to("SW");
  press("start", 65);                                        // held down is one press
  to("DATE");
  wait(3600);
  assert.deepEqual(to("SW").parts, ["01", "01", "05"]);
  press("start");
  assert.deepEqual(wait(10).parts, ["01", "01", "05"]);
  assert.deepEqual(press("reset").parts, ["00", "00", "00"]);
});

test("the down counter is set part by part, gives the alarm at zero and counts on", () => {
  const { wait, press, to, sent } = made();
  to("DC");
  wait(0, { reset: 1 });
  assert.deepEqual(wait(2).parts, ["00", "", ""]);
  wait(0, { reset: 0 });
  assert.equal(press("mode").mode, 4);
  press("reset");
  assert.deepEqual([press("start"), press("start")][1].parts, ["", "02", ""]);
  press("reset");
  press("reset");
  assert.deepEqual(wait(0).parts, ["00", "02", "00"]);
  press("start");
  assert.deepEqual(wait(30).parts, ["00", "01", "30"]);
  to("UTC");
  wait(100);
  assert.deepEqual(to("DC").parts.join(""), "000010");
  assert.equal(wait(0.1).parts.join(""), "");                // it flashes
  assert.deepEqual(sent, [0, 1]);
  press("start");                                            // ends the alarm, not the count
  assert.deepEqual(wait(5).parts, ["00", "00", "15"]);
  assert.deepEqual(sent, [0, 1, 0]);
});

test("RESET with START STOP sets the down counter at once, and a short RESET clears it", () => {
  const { wait, press, to } = made();
  to("DC");
  press("start");
  assert.deepEqual(wait(7).parts, ["00", "00", "07"]);       // from zero it counts up
  assert.deepEqual(press("reset").parts, ["00", "00", "00"]);
  wait(0, { reset: 1 });
  assert.deepEqual(wait(0, { start: 1 }).parts, ["00", "", ""]);
});
