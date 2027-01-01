/** Words that outlive a flight: the flight management unit's stored plans, the radio units' stored frequencies. */

/** Where the words are kept. */
export interface Shelf { read(): string | null; write(words: string): void }

declare function GetStoredData(key: string): string | null;
declare function SetStoredData(key: string, words: string): unknown;

/** The simulator's store. Its calls come with /JS/dataStorage.js, which the page loads (tools/build.mjs), as the
 * framework's own cockpits do. Outside the simulator nothing is kept. */
export const simShelf = (key: string): Shelf => ({
  read: () => typeof GetStoredData === "function" ? GetStoredData(key) || null : null,
  write: words => { if (typeof SetStoredData === "function") SetStoredData(key, words); },
});

/** Forgets them with the page, for tests and pictures. */
export const paperShelf = (words: string | null = null): Shelf => ({ read: () => words, write: more => { words = more; } });
