/** How much room words need. The tablet's browser can be asked only after it has drawn them. */

/** How wide the letters of the tablet's font, Roboto, are, in thousandths of its size: about. */
const WIDTHS: Readonly<Record<number, string>> = { 250: "ijlI.,' ", 340: "frt-\u00b0", 510: "ckszvxy",
  560: "abdeghnopquJFELTZ0123456789", 640: "ABCDPRSUVXYK", 710: "GHNOQ%w", 880: "mMW" };
export const long = (text: string, size: number) => [...text].reduce((sum, one) =>
  sum + Number(Object.entries(WIDTHS).find(([, letters]) => letters.includes(one))?.[0] ?? 600), 0) / 1000 * size;
/** The size, at most this one, at which a text fits into the room. */
export const fitting = (text: string, size: number, room: number): number =>
  Math.min(size, Math.floor(size * room / long(text, size)));
