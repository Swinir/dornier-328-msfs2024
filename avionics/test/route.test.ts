import assert from "node:assert/strict";
import { test } from "node:test";
import { read, Route } from "../src/kit/route.ts";

test("a flight plan becomes a list of places", () => {
  assert.deepEqual(read({ waypoints: [{ ident: "LSZB", lla: { lat: 46.9, long: 7.5 } }, { ident: "BAD" },
    { icao: "V LS   FRI   ", lla: { lat: 46.8, long: 7.2 } }] }),
  [{ ident: "LSZB", lat: 46.9, lon: 7.5 }, { ident: "FRI", lat: 46.8, lon: 7.2 }]);
  for (const odd of [undefined, null, 3, {}, { waypoints: 1 }]) assert.deepEqual(read(odd), []);
});

test("the route is asked for again after five seconds, and a failure empties it", async () => {
  let calls = 0;
  const route = new Route(async () => {
    if (++calls > 1) throw new Error("gone");
    return { waypoints: [{ ident: "A", lla: { lat: 1, long: 2 } }] };
  });
  const wait = () => new Promise(done => setTimeout(done, 1));
  route.update(0.1);
  await wait();
  assert.equal(route.update(1).length, 1);
  assert.equal(calls, 1);
  route.update(5);
  await wait();
  assert.deepEqual([calls, route.update(0)], [2, []]);
});
