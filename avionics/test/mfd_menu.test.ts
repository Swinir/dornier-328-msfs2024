/** The multifunction display: keys, knob and menus. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { RANGES } from "../src/mfd/choices.ts";
import { PLAN } from "../src/mfd/layout.ts";
import { MENUS } from "../src/mfd/menu.ts";
import { near, screen } from "./mfd_screen.ts";

test("the knob steps the range and stops at its ends", () => {
  const { turn, memory } = screen(), range = () => RANGES[memory.controls.chosen.range];
  assert.equal(range(), 50);
  turn(1);
  assert.equal(range(), 100);
  turn(9);
  assert.equal(range(), 300);
  turn(-20);
  assert.equal(range(), 5);
});

test("the keys walk through the menus and < goes back up", () => {
  const { press, title } = screen();
  assert.equal(title(), "MAIN 1/2");
  const walk = [[1, "DISPLAY"], [0, "MAIN 1/2"], [2, "RADAR"], [5, "RADAR SUB"], [0, "RADAR"], [0, "MAIN 1/2"],
    [4, "FMS"],
    [5, "CURSOR"], [0, "FMS"], [0, "MAIN 1/2"], [0, "MAIN 2/2"], [1, "TEST"], [0, "MAIN 2/2"], [0, "MAIN 1/2"],
    [3, "SYSTEM 1/3"], [5, "SYSTEM 2/3"], [5, "SYSTEM 3/3"], [5, "SYSTEM 1/3"], [0, "MAIN 1/2"]] as const;
  for (const [key, menu] of walk) {
    press(key);
    assert.equal(title(), menu);
  }
});

test("MFD FORMAT goes from the arc to the rose and the plan, and the rose has no FMS menu", () => {
  const { press, step, title } = screen(), format = () => step().nav?.format;
  assert.equal(format(), "arc");
  press(5);
  assert.equal(format(), "rose");
  press(4);
  assert.equal(title(), "MAIN 1/2");
  press(5);
  assert.equal(format(), "plan");
  press(5);
  assert.equal(format(), "arc");
});

test("the radar's modes follow the manual's order", () => {
  const { press, memory: { controls: { chosen } }, turn, step } = screen();
  press(2);
  const after = (key: number) => { press(key); return chosen.mode; };
  assert.deepEqual([chosen.mode, after(1), after(1), after(2), after(2), after(2), after(1)],
    ["STBY", "TEST", "STBY", "WX", "GMAP", "WX", "STBY"]);
  press(4);
  turn(8);
  assert.equal(chosen.tilt, 4);
  assert.equal(step().menu.knob, "TILT");
  press(3);
  turn(7);
  assert.equal(chosen.gain, 85);
  assert.deepEqual(step().nav?.radar.map(one => one.text), ["STBY", "T 4.0\u2191", "G 85%"]);
  press(2);
  assert.deepEqual(step().nav?.radar[0], { text: "WX", colour: "amber" });  // no radar answers
});

test("the DISPLAY menu asks the simulator only at a press", () => {
  const { press, step, marked } = screen();
  press(1);
  assert.deepEqual(marked(), ["FD", "SC", "RADAR", "TCAS"]);
  assert.deepEqual(step({ key2: 1 }).send, [["L:DO328_FD_CROSS", "number", 1]]);
  assert.deepEqual(step({ key2: 1 }).send, []);
  press(4);
  assert.equal(step().nav?.traffic, undefined);
});

test("the cursor scrolls along the plan and turns with the knob", () => {
  const { press, turn, memory: { controls: { chosen } }, step } = screen();
  press(4, 5);
  assert.equal(step().menu.knob, "RNG");
  press(3);
  assert.equal(chosen.cursor?.to, 1);
  const there = step().nav?.map;
  assert.deepEqual([...there!.cursor!].map(Math.round), [there!.points[2].x, there!.points[2].y].map(Math.round));
  press(5);
  assert.equal(step().menu.knob, "BRG");
  const before = chosen.cursor!.bearing;
  turn(3);
  near((chosen.cursor!.bearing - before + 360) % 360, 3, 0.01);
  press(2);
  assert.equal(chosen.cursor, undefined);
  assert.equal(step().nav?.map?.cursorText, "");
});

test("the plan scrolls its waypoints through the middle", () => {
  const { press, step } = screen();
  press(5, 5, 4, 3, 3);
  near(step().nav!.map!.points.find(one => one.ident === "TANUS")!.x, PLAN.x);
});

test("< in a system menu brings the last navigation format back", () => {
  const { press, step } = screen();
  press(5, 3, 2);
  assert.ok(step().parts);
  assert.equal(step().nav, undefined);
  press(0);
  assert.equal(step().nav?.format, "rose");
});

test("keys that are for the ground or for the second screen only", () => {
  const words = (side: number, sample: "map" | "ground") => {
    const { press, step } = screen(side, sample);
    press(0);
    return step().menu.labels.map(one => one.words.replace("\n", " "));
  };
  assert.deepEqual(words(1, "map"), ["TEST", "INHIBIT CANCEL"]);
  assert.deepEqual(words(2, "ground"), ["TEST", "EXCEED", "GND MAINT", "FWC2 MSG", "INHIBIT CANCEL"]);
});

test("the TCAS ALERT key brings the closest arc", () => {
  const { press, step, memory } = screen();
  press(5, 3, 4);
  step({ alert: 1 });
  assert.deepEqual([step().nav?.format, memory.controls.chosen.range, step().menu.title], ["arc", 0, "MAIN 1/2"]);
});

test("a held EFIS test shows figures, then failures", () => {
  const { press, step } = screen(1, "ground");
  press(0, 1);
  assert.equal(step({ key4: 1 }).nav?.goal[0].text, "100.0NM");
  assert.equal(step({ key4: 1 }).nav?.goal[3].text, "1+00");
  for (let i = 0; i < 50; i++) step({ key4: 1 });
  assert.equal(step({ key4: 1 }).nav?.heading.text, "---");
  assert.equal(step().nav?.heading.text, "312");
});

test("each menu fits over its keys", () => {
  for (const [name, { keys, back }] of Object.entries(MENUS)) {
    assert.equal(keys.length, 5, name);
    assert.ok(back in MENUS, name);
  }
});
