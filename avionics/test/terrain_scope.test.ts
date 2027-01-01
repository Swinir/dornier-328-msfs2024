/** The antenna's sweep, the painting of its lines, and both together on a screen's second canvas. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { Ground } from "../src/kit/terrain/ground.ts";
import { paintLine } from "../src/kit/terrain/paint.ts";
import { type Seen, TerrainScope } from "../src/kit/terrain/scope.ts";
import { Sweep } from "../src/kit/terrain/sweep.ts";
import { fake } from "./fake.ts";
import { come, world } from "./terrain_world.ts";

test("the antenna goes to and fro, 120 degrees in five seconds", () => {
  const sweep = new Sweep(), angles = (seconds: number) => sweep.next(seconds, 60).map(one => one.angle);
  const first = angles(1);
  assert.deepEqual([first.length, first[0], first[23]], [24, -59.5, -36.5]);
  const rest = angles(4);
  assert.equal(rest[rest.length - 1], 59.5);
  assert.deepEqual(angles(0.1), [59.5, 58.5]);
  assert.deepEqual(new Sweep().next(0.01, 30), []);
  const narrow = new Sweep();
  assert.equal(narrow.next(2.5, 30).length, 60);
});

/** A canvas that notes the colour of each thing filled. */
function canvas() {
  const { calls } = fake(), filled: string[] = [];
  let colour = "", how = "source-over";
  const arcs: number[][] = [];
  const context = {
    beginPath: () => {}, closePath: () => {}, clearRect: () => calls.push({ name: "clearRect", args: [] }),
    arc: (...args: number[]) => { arcs.push(args); }, fill: () => { filled.push(how === "source-over" ? colour : how); },
    set fillStyle(value: string) { colour = value; },
    set globalCompositeOperation(value: string) { how = value; },
  };
  return { context, filled, arcs, calls };
}

test("a line is painted as its runs of colour, over black or over what lies under", () => {
  const ground = canvas();
  paintLine(ground.context, 100, 100, 0, Uint8Array.from([0, 1, 1, 3]), ["c", "y", "m"], "black");
  assert.deepEqual(ground.filled, ["black", "c", "m"]);
  assert.deepEqual(ground.arcs.filter((_, i) => i % 2 === 0).map(arc => arc[2]), [100, 75, 100]);
  const weather = canvas();
  paintLine(weather.context, 100, 100, 0, Uint8Array.from([0, 2]), ["g", "y", "r"]);
  assert.deepEqual(weather.filled, ["destination-out", "y"]);
});

const BEAM: Seen = { ground: true, x: 200, y: 400, radius: 200, miles: 20, open: 60, gain: undefined, lat: 1.5, lon: 1.5,
  heading: 0, tilt: -5, altitude: 10000 };

function screen() {
  const made = world([[0, 0], [0, -3], [-3, 0], [-3, -3]], () => [0, 1]), drawn = canvas();
  const element = { width: 0, height: 0, style: {} as Record<string, string>, getContext: () => drawn.context };
  const scope = new TerrainScope(new Ground(made.load));
  const run = async (beam: Seen | undefined, seconds: number, dots?: number) => {
    let covers = false;
    for (let gone = 0; gone < seconds; gone += 0.1) {
      covers = scope.show(beam, () => element as never, 800, 800, 0.1, dots);
      await come();
    }
    return covers;
  };
  return { run, element, drawn };
}

test("with terrain the screen gets our ground map, and the simulator's is not needed", async () => {
  const { run, element, drawn } = screen();
  assert.equal(await run(BEAM, 6), true);
  assert.deepEqual([element.width, element.style.display, element.style.left, element.style.width],
    [400, "", "0%", "50%"]);
  assert.ok(drawn.filled.includes("#25d9f0"));
});

// the simulator draws a canvas at its own size and does not stretch it to its place
test("the canvas has as many dots as its place on the screen, and is painted to its edge", async () => {
  const { run, element, drawn } = screen();
  await run(BEAM, 6, 1.4);
  assert.deepEqual([element.width, element.height, element.style.width], [560, 560, "50%"]);
  assert.deepEqual(drawn.arcs[0].slice(0, 3), [280, 280, 280]);
});

test("in weather mode the ground is laid over the simulator's picture, which stays", async () => {
  const { run, drawn } = screen();
  assert.equal(await run({ ...BEAM, ground: false }, 6), false);
  assert.ok(drawn.filled.includes("destination-out"));
  assert.ok(!drawn.filled.includes("#000000"));
});

test("the picture is cleared when the range changes, and hidden with the radar", async () => {
  const { run, element, drawn } = screen();
  await run(BEAM, 1);
  const cleared = drawn.calls.filter(one => one.name === "clearRect").length;
  await run({ ...BEAM, miles: 50 }, 0.1);
  assert.equal(drawn.calls.filter(one => one.name === "clearRect").length, cleared + 1);
  await run(undefined, 0.1);
  assert.equal(element.style.display, "none");
});

test("without terrain nothing of ours is shown", async () => {
  const scope = new TerrainScope(new Ground(async () => { throw new Error("none"); }));
  let made = 0;
  const show = () => scope.show(BEAM, () => { made++; return {} as never; }, 800, 800, 0.1);
  assert.equal(show(), true, "while the answer is on its way the simulator's map is not asked for");
  await come();
  assert.equal(show(), false);
  assert.equal(made, 0);
});
