/** Unpacks raw deflate, RFC 1951, for the terrain tiles: the simulator's screens have nothing that does it. */

const LENGTH = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163,
  195, 227, 258];
const LENGTH_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DISTANCE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049,
  3073, 4097, 6145, 8193, 12289, 16385, 24577];
const DISTANCE_EXTRA = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13,
  13];
/** The order in which a block names the lengths of the code that names its code lengths. */
const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

/** A Huffman code as a table: the next `bits` bits of the stream give the symbol and the length of its code. */
interface Code { readonly bits: number; readonly map: Int32Array }

function code(lengths: ArrayLike<number>): Code {
  const count = new Array<number>(16).fill(0), next = new Array<number>(16).fill(0);
  let bits = 0;
  for (let i = 0; i < lengths.length; i++) {
    count[lengths[i]]++;
    bits = Math.max(bits, lengths[i]);
  }
  count[0] = 0;
  for (let long = 1; long <= bits; long++) next[long] = (next[long - 1] + count[long - 1]) << 1;
  const map = new Int32Array(1 << bits);
  for (let symbol = 0; symbol < lengths.length; symbol++) {
    const long = lengths[symbol];
    if (!long) continue;
    let forward = next[long]++, back = 0;                  // the stream holds a code's first bit lowest
    for (let i = 0; i < long; i++, forward >>= 1) back = back << 1 | forward & 1;
    for (let at = back; at < map.length; at += 1 << long) map[at] = symbol << 4 | long;
  }
  return { bits, map };
}

const FIXED = code(Array.from({ length: 288 }, (_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8));
const FIXED_DISTANCE = code(new Array(30).fill(5));

/** The bytes that `data` holds, which must be exactly `size`. */
export function inflate(data: Uint8Array, size: number): Uint8Array {
  const out = new Uint8Array(size);
  let at = 0, held = 0, bits = 0, made = 0;
  const wrong = () => new Error("deflate: the file is damaged");
  const fill = (wanted: number) => {
    for (; bits < wanted && at < data.length; bits += 8) held |= data[at++] << bits;
  };
  const take = (wanted: number): number => {
    fill(wanted);
    if (bits < wanted) throw wrong();
    const value = held & (1 << wanted) - 1;
    held >>>= wanted;
    bits -= wanted;
    return value;
  };
  const decode = ({ bits: most, map }: Code): number => {
    fill(most);
    const entry = map[held & (1 << most) - 1], long = entry & 15;
    if (!long || long > bits) throw wrong();
    held >>>= long;
    bits -= long;
    return entry >> 4;
  };
  const put = (value: number) => {
    if (made >= size) throw wrong();
    out[made++] = value;
  };
  /** The codes that a block carries with it. */
  const own = (): [Code, Code] => {
    const symbols = take(5) + 257, distances = take(5) + 1, named = take(4) + 4, of = new Array<number>(19).fill(0);
    for (let i = 0; i < named; i++) of[ORDER[i]] = take(3);
    const namer = code(of), lengths: number[] = [];
    while (lengths.length < symbols + distances) {
      const one = decode(namer);
      if (one < 16) lengths.push(one);
      else {
        const value = one === 16 ? lengths[lengths.length - 1] : 0;
        const times = one === 16 ? 3 + take(2) : one === 17 ? 3 + take(3) : 11 + take(7);
        for (let i = 0; i < times; i++) lengths.push(value);
      }
    }
    return [code(lengths.slice(0, symbols)), code(lengths.slice(symbols))];
  };
  for (let last = 0; !last;) {
    last = take(1);
    const kind = take(2);
    if (kind === 0) {
      at -= bits >> 3;                                      // the rest of the byte is left out
      held = bits = 0;
      const long = data[at] | data[at + 1] << 8;
      if (at + 4 + long > data.length || made + long > size) throw wrong();
      out.set(data.subarray(at + 4, at + 4 + long), made);
      at += 4 + long;
      made += long;
      continue;
    }
    if (kind === 3) throw wrong();
    const [symbols, distances] = kind === 1 ? [FIXED, FIXED_DISTANCE] : own();
    for (;;) {
      const symbol = decode(symbols);
      if (symbol < 256) put(symbol);
      else if (symbol === 256) break;
      else {
        const long = LENGTH[symbol - 257] + take(LENGTH_EXTRA[symbol - 257]), far = decode(distances);
        const back = made - DISTANCE[far] - take(DISTANCE_EXTRA[far]);
        if (back < 0 || made + long > size) throw wrong();
        for (let i = 0; i < long; i++) out[made + i] = out[back + i];      // one by one: they may overlap
        made += long;
      }
    }
  }
  if (made !== size) throw wrong();
  return out;
}
