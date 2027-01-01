/** The radar's own terrain: unpacking the tiles and reading the ground out of them. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { deflateRawSync } from "node:zlib";
import { Ground } from "../src/kit/terrain/ground.ts";
import { inflate } from "../src/kit/terrain/inflate.ts";
import { come, world } from "./terrain_world.ts";

/** Bytes that a packer treats in every way: runs, repeats far back and noise. */
function mixed(long: number): Uint8Array {
  let seed = 1;
  const noise = () => (seed = (seed * 48271) % 2147483647) & 255;
  return Uint8Array.from({ length: long }, (_, i) => i % 5000 < 2000 ? 7 : i % 5000 < 3500 ? (i % 300) & 255 : noise());
}

test("what any packer wrote comes back: stored, fixed and own codes", () => {
  for (const data of [mixed(70_000), mixed(40), new Uint8Array(0), new Uint8Array(100_000)]) {
    for (const level of [0, 1, 9]) {
      assert.deepEqual(inflate(deflateRawSync(data, { level }), data.length), data, `${data.length} at ${level}`);
    }
  }
});

test("a file that is cut short or longer than said is refused", () => {
  const packed = deflateRawSync(mixed(5000));
  assert.throws(() => inflate(packed.subarray(0, 100), 5000), /deflate/);
  assert.throws(() => inflate(packed, 4999), /deflate/);
});

/** The ground of a made-up world, after its index and what is asked of it have come. */
async function ground(...given: Parameters<typeof world>) {
  const made = world(...given), one = new Ground(made.load);
  const at = async (lat: number, lon: number) => {
    for (let i = 0; i < 6; i++) {
      one.at(lat, lon);
      await come();
    }
    return one.at(lat, lon);
  };
  return { one, at, asked: made.asked };
}

test("a sample's middle gives its height and what it is, and between samples the values run into each other", async () => {
  const { at } = await ground([[45, 6]], (lat, lon) => lon < 7 ? [800, 1] : lat > 47 ? [0, 0] : [1600, 2]);
  assert.deepEqual(await at(46.5, 6.5), { height: 800, water: 0, town: 0 });
  assert.deepEqual(await at(46.5, 7.5), { height: 1600, water: 0, town: 1 });
  assert.deepEqual(await at(47.5, 7.5), { height: 0, water: 1, town: 0 });
  assert.deepEqual(await at(46.5, 7), { height: 1200, water: 0, town: 0.5 });
});

test("where there is no tile there is sea, and across a tile's edge both are read", async () => {
  const { at, asked } = await ground([[0, 0]], () => [400, 1]);
  assert.deepEqual(await at(10, 10), { height: 0, water: 1, town: 0 });
  assert.deepEqual(await at(1.5, 3), { height: 400, water: 0.5, town: 0 });
  assert.deepEqual(asked, ["index.json", "N00E000.bin"]);
});

test("the world goes round at 180 degrees and ends at the poles", async () => {
  const { at } = await ground([[0, -180], [87, 0]], (lat, lon) => lat > 80 ? [80, 1] : lon < -179 ? [160, 1] : [0, 1]);
  assert.equal((await at(1.5, 180.5))?.height, 160);
  assert.equal((await at(1.5, -179.5))?.height, 160);
  assert.equal((await at(89.9, 1.5))?.height, 80);
});

test("until a tile has come nothing is said, and without an index there is no terrain", async () => {
  const { one } = await ground([[0, 0]], () => [400, 1]);
  assert.equal(one.there, undefined);
  assert.equal(one.at(1.5, 1.5), undefined);
  await come();
  assert.equal(one.there, true);
  assert.equal(one.at(1.5, 1.5), undefined);
  await come();
  assert.equal(one.at(1.5, 1.5)?.height, 400);
  const none = new Ground(async () => { throw new Error("no file"); });
  assert.equal(none.at(1, 1), undefined);
  await come();
  assert.equal(none.there, false);
});

test("only so many tiles are kept, and the one longest unused goes first", async () => {
  const made = world([[0, 0], [0, 3], [0, 6]], () => [8, 1]), one = new Ground(made.load, 2);
  const read = async (lon: number) => {
    for (let i = 0; i < 4; i++) {
      one.at(1.5, lon);
      await come();
    }
  };
  for (const lon of [1.5, 4.5, 1.5, 7.5, 1.5, 4.5]) await read(lon);
  assert.deepEqual(made.asked.slice(1), ["N00E000.bin", "N00E003.bin", "N00E006.bin", "N00E003.bin"]);
});

/** A tile of 2 by 2 as tools/terrain/tiles.py packs it: tests/terrain_test.py holds the two together. */
const PACKED = "6360f8cfc890f2db908191891100";

test("a tile that the tool packed is read as it was meant", async () => {
  const tiles = new Array<string>(180 * 360 / 4).fill("0");
  tiles[45 * 180 + 90] = "1";                               // the 2 degree tile with its corner at 0 north, 0 east
  const index = JSON.stringify({ step: 8, side: 2, samples: 2, tiles: tiles.join("") });
  const one = new Ground(async file => file === "index.json" ? new TextEncoder().encode(index)
    : Uint8Array.from(Buffer.from(PACKED, "hex")));
  const at = async (lat: number, lon: number) => {
    one.at(lat, lon);
    await come();
    one.at(lat, lon);
    await come();
    return one.at(lat, lon);
  };
  assert.deepEqual(await at(1.5, 0.5), { height: 0, water: 1, town: 0 });
  assert.deepEqual(await at(1.5, 1.5), { height: 800, water: 0, town: 0 });
  assert.deepEqual(await at(0.5, 0.5), { height: -40, water: 0, town: 1 });
  assert.deepEqual(await at(0.5, 1.5), { height: 2400, water: 0, town: 0 });
});

test("beside water the height is the land's alone", async () => {
  const { at } = await ground([[45, 6]], (_lat, lon) => lon < 7 ? [800, 1] : [-400, 0]);
  assert.deepEqual(await at(46.5, 7), { height: 800, water: 0.5, town: 0 });
});

test("a tile that cannot be read is asked for three times, then there is no terrain", async () => {
  const made = world([[0, 0]], () => [8, 1]), asked: string[] = [];
  const one = new Ground(async file => {
    asked.push(file);
    if (file !== "index.json") throw new Error("refused");
    return made.load(file);
  });
  for (let i = 0; i < 12; i++) {
    one.at(1.5, 1.5);
    await come();
  }
  assert.deepEqual(asked, ["index.json", "N00E000.bin", "N00E000.bin", "N00E000.bin"]);
  assert.equal(one.there, false);
});
