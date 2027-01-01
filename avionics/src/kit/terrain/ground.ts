/** The ground under the radar's beam, read out of the tiles that tools/terrain/ makes: 3 by 3 degrees each, loaded
 * when the beam first reaches it. A tile that the index does not name is open sea. */
import { inflate } from "./inflate.ts";

/** Gives a file of the terrain's folder, or rejects. */
export type Load = (file: string) => Promise<Uint8Array>;
/** What is at a place: metres above sea level, and the shares of water and of town, 0 to 1. */
export interface Spot { readonly height: number; readonly water: number; readonly town: number }

interface Index { readonly step: number; readonly side: number; readonly samples: number; readonly tiles: string }
interface Tile { readonly heights: Int16Array; readonly kinds: Uint8Array; used: number }

/** Tiles that are unpacked at a time, so that no picture waits long, and tries for a file before the terrain is given
 * up: the screen then shows the simulator's map rather than a picture with holes. */
const AT_ONCE = 2, TRIES = 3;

function unpack(data: Uint8Array, wide: number): Tile {
  const size = wide * wide, plain = inflate(data, 3 * size), heights = new Int16Array(size);
  for (let at = 0, height = 0; at < size; at++) {
    if (at % wide === 0) height = 0;
    height += plain[at] << 8 | plain[size + at];             // the array keeps the lowest 16 bits, with their sign
    heights[at] = height;
  }
  return { heights, kinds: plain.slice(2 * size), used: 0 };
}

const two = (value: number, digits: number) => String(Math.abs(value)).padStart(digits, "0");

export class Ground {
  private readonly load: Load;
  private readonly most: number;
  private index?: Index | null;                              // null: there is none
  private asked = false;
  private readonly kept = new Map<number, Tile | null>();    // null: asked for, not there yet
  private readonly refused = new Map<number, number>();      // tries that failed, by tile
  private coming = 0;
  private clock = 0;

  constructor(load: Load, most = 48) {
    this.load = load;
    this.most = most;
  }

  /** Whether the terrain is there: unknown until the index has come or not. */
  get there(): boolean | undefined {
    return this.index === undefined ? undefined : this.index !== null;
  }

  /** What is at a place; undefined while that is not yet loaded. */
  at(lat: number, lon: number): Spot | undefined {
    const index = this.index;
    if (!index) {
      this.ask();
      return undefined;
    }
    const per = index.samples / index.side, round = 360 * per, last = 180 * per - 1;
    const x = (((lon + 180) % 360 + 360) % 360) * per - 0.5, y = (90 - lat) * per - 0.5;
    const left = Math.floor(x), top = Math.floor(y), right = x - left, down = y - top;
    let height = 0, land = 0, water = 0, town = 0, missing = false;
    for (let corner = 0; corner < 4; corner++) {
      const share = (corner & 1 ? right : 1 - right) * (corner & 2 ? down : 1 - down);
      if (share <= 0) continue;
      const column = (left + (corner & 1) + round) % round, row = Math.min(last, Math.max(0, top + (corner >> 1)));
      const across = Math.floor(column / index.samples), from = 180 / index.side - 1 - Math.floor(row / index.samples);
      const key = from * (360 / index.side) + across;
      if (index.tiles[key] !== "1") {
        water += share;
        continue;
      }
      const tile = this.tile(key, from, across, index);
      if (!tile) {
        missing = true;                                      // the other corners are still asked for
        continue;
      }
      const at = (row % index.samples) * index.samples + column % index.samples, kind = tile.kinds[at];
      if (kind === 0) {
        water += share;                                      // a lake's bed and the sea's are not the ground
        continue;
      }
      height += share * tile.heights[at] * index.step;
      land += share;
      if (kind === 2) town += share;
    }
    return missing ? undefined : { height: land ? height / land : 0, water, town };
  }

  private tile(key: number, row: number, column: number, { side, samples }: Index): Tile | undefined {
    const kept = this.kept.get(key);
    if (kept) {
      kept.used = ++this.clock;
      return kept;
    }
    if (kept === null || this.coming >= AT_ONCE) return undefined;
    const lat = row * side - 90, lon = column * side - 180;
    const file = `${lat < 0 ? "S" : "N"}${two(lat, 2)}${lon < 0 ? "W" : "E"}${two(lon, 3)}.bin`;
    this.kept.set(key, null);
    this.coming++;
    this.load(file).then(data => {
      const tile = unpack(data, samples);
      tile.used = ++this.clock;
      this.keep(key, tile);
    }).catch(wrong => {
      console.warn(`DO328 radar: ${file}: ${wrong}`);
      const tries = (this.refused.get(key) ?? 0) + 1;
      this.refused.set(key, tries);
      if (tries < TRIES) this.kept.delete(key);
      else this.index = null;
    }).then(() => { this.coming--; });
    return undefined;
  }

  private keep(key: number, tile: Tile): void {
    const held = [...this.kept].filter((one): one is [number, Tile] => one[1] !== null);
    if (held.length >= this.most) {
      this.kept.delete(held.reduce((old, one) => one[1].used < old[1].used ? one : old)[0]);
    }
    this.kept.set(key, tile);
  }

  private ask(): void {
    if (this.asked || this.index === null) return;
    this.asked = true;
    this.load("index.json").then(data => {
      let text = "";
      for (let i = 0; i < data.length; i++) text += String.fromCharCode(data[i]);
      this.index = JSON.parse(text) as Index;
    }).catch(wrong => {
      this.index = null;
      console.warn("DO328 radar: no terrain, so the simulator's map: " + wrong);
    });
  }
}
