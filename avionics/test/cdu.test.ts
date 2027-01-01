import assert from "node:assert/strict";
import { test } from "node:test";
import { Mirror, type Socket, WAIT } from "../src/kit/mirror.ts";
import { fms } from "../src/small/fms.ts";
import { screen } from "../src/small/fms_cdu.ts";
import { indexPage } from "../src/small/fms_more.ts";
import { Page } from "../src/small/fms_page.ts";

type Cell = [] | [string, string, number, number];
const rows = (words: string): string[] => {
  const { Target, Data } = JSON.parse(words) as { Target: string; Data: Cell[] };
  assert.deepEqual([Target, Data.length], ["Display", 14 * 24]);
  const letters = Data.map(cell => cell[0] ?? " ").join("");
  return Array.from({ length: 14 }, (_, row) => letters.slice(row * 24, row * 24 + 24));
};
const cell = (words: string, row: number, column: number): Cell =>
  (JSON.parse(words) as { Data: Cell[] }).Data[(row - 1) * 24 + column];

test("the nine rows lie beside the CDU's line keys, the scratch pad at the bottom", () => {
  const page = new Page("TEST").put(3, 0, "ONE").put(5, 0, "TWO").put(7, 0, "THREE").put(8, 0, "FOUR");
  const shown = rows(screen(page, "LSZB", false));
  assert.match(shown[0], /^ +TEST +1\/1$/);
  // line keys 1 to 4 of the CDU are beside its rows 3, 5, 7 and 9
  assert.deepEqual([2, 4, 6, 8].map(at => shown[at].trim()), ["ONE", "TWO", "THREE", "FOUR"]);
  assert.equal(shown[13], "[LSZB                  ]");
  assert.deepEqual(shown.slice(9, 13).map(row => row.trim()), ["", "", "", ""]);
});

test("an index, whose line keys are by rows 2, 4, 6 and 8, moves a row down", () => {
  const shown = rows(screen(indexPage("index", 1, { prompt: () => ({}) } as never), "", false));
  assert.ok([2, 4, 6, 8].every(at => shown[at].startsWith("\u2190")), shown.join("\n"));
});

test("colour, size and inverse go along, and arrows are the ones a CDU has", () => {
  const page = new Page("X").put(3, 0, "\u25c0A\u25a1", { colour: "orange" }).put(4, 2, "b", { small: true, inverse: true })
    .put(5, 23, "\u25b6", { colour: "green" });
  const words = screen(page, "NOT IN DATA BASE", true);
  assert.deepEqual(cell(words, 3, 0), ["\u2190", "a", 0, 0]);
  assert.deepEqual(cell(words, 3, 2), ["\u2610", "a", 0, 0]);
  assert.deepEqual(cell(words, 4, 2), ["b", "w", 1, 1]);
  assert.deepEqual(cell(words, 5, 23), ["\u2192", "g", 0, 0]);
  assert.deepEqual(cell(words, 14, 1), ["N", "a", 0, 0], "a message in the scratch pad is amber");
  assert.deepEqual(cell(words, 2, 0), []);
});

test("the unit's picture comes with its screen for the outside", () => {
  const unit = fms(1), memory = unit.start();
  const { mirror } = unit.step(unit.samples.cruise, memory, 0.1);
  assert.equal(mirror.url, "ws://localhost:8320/winwing/cdu-captain");
  assert.equal(rows(mirror.words).length, 14);
  assert.ok(rows(mirror.dark).every(row => row.trim() === ""));
});

test("it is sent only on a change, and a lost or missing listener is tried again", () => {
  const made: (Socket & { got: string[]; readyState: number })[] = [];
  const mirror = new Mirror("ws://there", () => {
    const got: string[] = [], one = { got, readyState: 0, send: (words: string) => { got.push(words); } };
    made.push(one);
    return one;
  });
  mirror.show("a", 100);
  assert.deepEqual(made[0].got, [], "not open yet");
  made[0].readyState = 1;
  for (const words of ["a", "a", "b"]) mirror.show(words, 101);
  assert.deepEqual(made[0].got, ["a", "b"]);
  made[0].readyState = 3;
  mirror.show("b", 102);
  assert.equal(made.length, 1, `not before ${WAIT} seconds are over`);
  mirror.show("b", 100 + WAIT);
  made[1].readyState = 1;
  mirror.show("b", 101 + WAIT);
  assert.deepEqual(made[1].got, ["b"], "the new one gets the whole screen");
  assert.doesNotThrow(() => new Mirror("x", () => { throw new Error("no sockets here"); }).show("a", 0));
});
