/** The circuit breakers, as breakers.json lists them: bus, place, name, amperes and variable. */
import LIST from "../pages/electrics/breakers.json" with { type: "json" };
import { type Now, on, type Row } from "./scheme.ts";

const find = (place: string) => {
  const one = LIST.breakers.find(one => one[1] === place);
  if (!one) throw new Error("no circuit breaker " + place);
  return one;
};
export const amperes = (place: string): string => find(place)[3];
export const isOut = (place: string) => (now: Now): boolean => on(now(find(place)[4]));
/** One of these breakers is in and its bus live. What has no electricity is off, and not broken. */
export const powered = (...places: readonly string[]) => (now: Now): boolean =>
  places.some(place => !isOut(place)(now) && on(now(`DC_${find(place)[0]}_LIVE`)));
/** A line of the details for each of these: in or pulled. */
export const plugs = (...places: readonly string[]): readonly Row[] => places.map(place =>
  ["Breaker " + place, now => isOut(place)(now) ? "Pulled" : "In"]);
/** The breakers of a bus. */
export const ofBus = (bus: string) => LIST.breakers.filter(one => one[0] === bus);
