/** Letters made of strokes, as the real tubes write them: no font file is needed and none can be missing.
 *
 * A letter stands in a box 4 wide and 6 high, 0 0 at its lower left. Strokes are split by spaces, their points are two
 * figures each: x, then y. */
const STROKES: Readonly<Record<string, string>> = {
  A: "0004264440 0242", B: "00063645443303 3342413000", C: "4536160501103041", D: "00062644422000",
  E: "46060040 0333", F: "460600 0333", G: "45361605011030414323", H: "0006 4640 0343", I: "1030 1636 2026",
  J: "4641301001", K: "0006 4602 1340", L: "060040", M: "0006234640", N: "00064046", O: "010516364541301001",
  P: "00063645443303", Q: "010516364541301001 2240", R: "00063645443303 2340", S: "453616050413334241301001",
  T: "0646 2620", U: "060110304146", V: "062046", W: "0610243046", X: "0046 0640", Y: "062346 2320", Z: "06460040",
  0: "010516364541301001", 1: "152620 1030", 2: "05163645440040", 3: "05163645443313 334241301001", 4: "30360242",
  5: "460603334241301001", 6: "4536160501103041423303", 7: "064610", 8: "133342413010010213 1304051636454433",
  9: "0110304145361605041343", ".": "2021", ",": "2110", ":": "2122 2425", "-": "0343", "+": "0343 2125",
  "/": "0046", "=": "0242 0444", "(": "36252130", ")": "16252110", "%": "0046 0616150506 3031414030", "'": "2625",
  "<": "450341", ">": "054301", "?": "05163645442322 2120", "*": "0145 0541 2125", "_": "0040",
  "&": "400516262501103042", "#": "1016 3036 0242 0444", "\u00b0": "1626251516", "\u2191": "2026 042644",
  "\u2193": "2620 022042", "\u2190": "4303 250321", "\u2192": "0343 254321", "\u25a1": "0006464000", " ": "",
};
type Point = readonly [number, number];

function read(text: string): Point[][] {
  return text.split(" ").filter(part => part.length >= 4).map(part => {
    const points: Point[] = [];
    for (let i = 0; i + 1 < part.length; i += 2) points.push([Number(part[i]), Number(part[i + 1])]);
    return points;
  });
}

const LETTERS = new Map(Object.keys(STROKES).map(letter => [letter, read(STROKES[letter])]));

export const known = (letter: string): boolean => LETTERS.has(letter);
/** The strokes of a letter; an unknown one shows as a box, so that nobody misses it. */
export const strokes = (letter: string): Point[][] => LETTERS.get(letter) ?? LETTERS.get("\u25a1")!;
/** From one letter's start to the next one's, and the height, in the box's units. */
export const ADVANCE = 5.6, HIGH = 6;
