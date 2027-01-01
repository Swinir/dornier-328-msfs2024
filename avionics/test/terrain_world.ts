/** A made-up world for the radar's tests: one sample a degree, or more, as files in memory. */
import { deflateRawSync } from "node:zlib";
import type { Load } from "../src/kit/terrain/ground.ts";

/** What is at a sample: metres in steps of 8, and 0 water, 1 land, 2 town. */
export type Sample = (lat: number, lon: number) => readonly [height: number, kind: number];

export const name = (lat: number, lon: number): string => (lat < 0 ? "S" : "N") + String(Math.abs(lat)).padStart(2, "0")
  + (lon < 0 ? "W" : "E") + String(Math.abs(lon)).padStart(3, "0");

/** One tile's file, as tools/terrain/tiles.py packs it. */
export function tile(south: number, west: number, side: number, per: number, what: Sample): Uint8Array {
  const n = side * per, plain = new Uint8Array(3 * n * n);
  for (let row = 0; row < n; row++) {
    for (let column = 0, before = 0; column < n; column++) {
      const [height, kind] = what(south + side - (row + 0.5) / per, west + (column + 0.5) / per);
      const steps = Math.round(height / 8), step = (steps - before) & 0xffff, at = row * n + column;
      before = steps;
      plain[at] = step >> 8;
      plain[n * n + at] = step & 255;
      plain[2 * n * n + at] = kind;
    }
  }
  return new Uint8Array(deflateRawSync(plain));
}

/** Files of a world that has the named tiles, everything else sea; `asked` notes what was loaded. */
export function world(tiles: readonly (readonly [south: number, west: number])[], what: Sample,
  { side = 3, per = 1 } = {}) {
  const asked: string[] = [], columns = 360 / side, flags = new Array<string>(columns * 180 / side).fill("0");
  for (const [south, west] of tiles) flags[(south + 90) / side * columns + (west + 180) / side] = "1";
  const index = JSON.stringify({ step: 8, side, samples: side * per, tiles: flags.join("") });
  const load: Load = async file => {
    asked.push(file);
    if (file === "index.json") return new TextEncoder().encode(index);
    const found = tiles.find(([south, west]) => name(south, west) + ".bin" === file);
    if (!found) throw new Error("no such file");
    return tile(found[0], found[1], side, per, what);
  };
  return { load, asked };
}

/** Lets what was asked for come. */
export const come = () => new Promise(done => setImmediate(done));
