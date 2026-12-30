/** The words of the modes by their number: AOM volume 2, PDF page 516. The same lists as in
 * systems/core/src/guidance/words.rs; a test compares them. */
export const LATERAL = ["", "ROL", "HDG", "VOR", "*VOR", "OS", "*OS", "LOC", "BC", "LNAV", "AZ"] as const;
export const VERTICAL = ["", "PIT", "VS", "FLCH", "ASEL", "ALT", "GS", "GP", "T/O", "GA", "VFLCH", "VASEL", "VALT",
  "VPTH", "VNAV", "AL-GS", "AL-GP", "AL-VN"] as const;

/** The word of a number, "" for one that no list has. */
export const word = (words: readonly string[], number: number): string => words[Math.round(number)] ?? "";
