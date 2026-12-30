/** The link to the simulator, with a made-up simulator round it. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { display } from "../src/kit/display.ts";
import { GUIDES, guided } from "../src/kit/supply.ts";
import { fake } from "./fake.ts";

const world: Record<string, unknown> = { "L:DO328_SYSTEMS_STEPS": 9, "L:DO328_DC_ESS_VOLTS": 28, SPEED: 100,
  "L:DO328_FUEL": 70, "TANK:1": 20, "TANK:2": 30 };
const sent: unknown[] = [];
let Made: any;
class BaseInstrument {
  urlConfig = { index: 2 };
  Update() {}
  canvas = Object.assign(fake(), { width: 100, height: 50 });
  style = { opacity: "" };
  querySelector() {
    const { pen, calls } = this.canvas;
    return { width: 100, height: 50, style: this.style, getContext: () => Object.assign((pen as any).on, { calls }) };
  }
}
Object.assign(globalThis, {
  BaseInstrument, registerInstrument: (_tag: string, made: unknown) => { Made = made; },
  SimVar: { GetSimVarValue: (name: string) => world[name], SetSimVarValue: (...all: unknown[]) => { sent.push(all); } },
});
const { clean, register } = await import("../src/kit/sim.ts");

test("values that are not there count as nothing", () => {
  assert.deepEqual([clean(undefined, "feet"), clean(null, "string"), clean(true, "bool"), clean(NaN, "feet")],
    [0, "", 1, 0]);
});

test("a screen reads, remembers, sends and goes dark without supply", () => {
  const seen: unknown[] = [], fuels: unknown[] = [], styles: string[] = [];
  register("test", side => display({
    width: 100, height: 50, rate: 1e6, samples: { one: { speed: 1, fuel: 1 } },
    sources: {
      speed: ["SPEED", "knots"], fuel: ["L:DO328_FUEL", "number", [["TANK:1", "pounds"], ["TANK:2", "pounds"]]],
    },
    power: ["ESS:A11", "supply"],
    start: () => ({ steps: 0 }),
    step: (now, memory) => ({ side, speed: now.speed, fuel: now.fuel, steps: ++memory.steps,
      send: memory.steps === 2 ? [["K:X", "number", 3]] as const : [] }),
    draw: (_pen, picture) => { fuels.push(picture.fuel); seen.push([picture.side, picture.speed, picture.steps]); },
  }));
  const screen = new Made(), wait = () => { const until = Date.now() + 2; while (Date.now() < until); };
  assert.equal(screen.templateID, "DO328_TEST");
  for (const volts of [28, 14.1, 3, 28]) {
    world["L:DO328_DC_ESS_VOLTS"] = volts;
    wait();
    screen.Update();
    styles.push(screen.style.opacity);
  }
  assert.deepEqual(seen, [[2, 100, 1], [2, 100, 2], [2, 100, 1]]);
  assert.deepEqual(sent, [["K:X", "number", 3]]);
  assert.deepEqual(fuels, [70, 70, 70]);
  // without our systems the simulator's own values stand in, added up
  Object.assign(world, { "L:DO328_SYSTEMS_STEPS": 0, "CIRCUIT GENERAL PANEL ON": 1 });
  wait();
  screen.Update();
  assert.equal(fuels.pop(), 50);
  // the guidance has a switch of its own: our systems run without it until it is linked to the simulator
  const bugs: unknown[] = [];
  Object.assign(world, { "L:DO328_SYSTEMS_STEPS": 9, "L:DO328_HDG_BUG_L": 45, "HEADING LOCK": 270 });
  register("bug", () => display({
    width: 100, height: 50, rate: 1e6, samples: { one: { bug: 1 } }, start: () => 0, draw: () => {},
    sources: { bug: guided("HDG_BUG_L", "HEADING LOCK", "degrees") }, step: now => { bugs.push(now.bug); },
  }));
  const other = new Made();
  for (const runs of [undefined, 0, 1]) {
    world[GUIDES] = runs;
    wait();
    other.Update();
  }
  assert.deepEqual(bugs, [270, 270, 45]);
  styles.forEach((style, i) => assert.notEqual(style, styles[i - 1] ?? "", "each picture, a dark one too, has to show"));
});
