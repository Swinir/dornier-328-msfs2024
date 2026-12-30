/** What the keys of the other screens' TEST menu do to the message window while they are held: AOM volume 2, PDF pages
 * 495 and 496. The backup engine display and the horns of the test are not made yet. */
import { ROWS, type Row, type Window } from "./alerts.ts";

/** The number of a key on the TEST menu, in `L:DO328_TEST_MFD1` and `L:DO328_TEST_MFD2`. */
const SCREENS = 4, GROUND = 5;
const END: Row = { text: "END", colour: "white" };

/** The window with its test, and whether the master caution lights come on with it. */
export function tested(window: Window, keys: readonly number[]): { window: Window; caution: boolean } {
  if (keys.includes(SCREENS)) {
    // the test block takes the place of the messages: half amber, half cyan. Its words are an estimate
    const rows = Array.from({ length: ROWS - 1 }, (_, i): Row =>
      ({ text: "CAS TEST", colour: i < (ROWS - 1) / 2 ? "amber" : "cyan" }));
    return { window: { rows: [...rows, END], above: 0, below: 0 }, caution: true };
  }
  if (!keys.includes(GROUND)) return { window, caution: false };
  const rows: Row[] = [{ text: "GPWS FAIL", colour: "amber" }, ...window.rows];
  return { window: { ...window, rows: rows.slice(0, ROWS), below: window.below + Math.max(0, rows.length - ROWS) },
    caution: true };
}
