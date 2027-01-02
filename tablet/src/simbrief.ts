/** The pilot's latest flight plan from SimBrief: what to ask, and what of the answer the load sheet needs. The pilot's
 * number goes to SimBrief and nowhere else. https://developers.navigraph.com/docs/simbrief/fetching-ofp-data */

export interface Plan {
  readonly flight: string; readonly from: string; readonly to: string; readonly type: string;
  /** When it was made, in seconds since 1970; 0 if it does not say. */
  readonly made: number;
  readonly people: number;
  /** Pounds: baggage and freight, the fuel at the blocks, and the aircraft without its fuel (0 if it does not say). */
  readonly cargo: number; readonly fuel: number; readonly dry: number;
}

/** Digits of a pilot's number at most. */
export const LONGEST = 8;
export const address = (pilot: string): string =>
  `https://www.simbrief.com/api/xml.fetcher.php?userid=${pilot.replace(/\D/g, "")}&json=1`;

const POUNDS: Readonly<Record<string, number>> = { lbs: 1, kgs: 2.20462 };
type Part = Readonly<Record<string, unknown>>;
const part = (of: unknown, name: string): Part => {
  const found = typeof of === "object" && of ? (of as Part)[name] : undefined;
  return typeof found === "object" && found ? found as Part : {};
};
/** SimBrief writes numbers as text, and nothing as an empty list. */
const number = (value: unknown): number =>
  typeof value === "number" || typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;
const word = (value: unknown): string =>
  typeof value === "string" || typeof value === "number" ? String(value).trim().slice(0, 12) : "";

/** The plan in an answer, or in words why there is none. */
export function read(answer: unknown): Plan | string {
  const weights = part(answer, "weights"), general = part(answer, "general");
  const status = String(part(answer, "fetch").status ?? "");
  if (/unknown user/i.test(status)) return "SimBrief does not know this Pilot ID.";
  if (status && status !== "Success") return "SimBrief says: " + status.replace(/^error:\s*/i, "").slice(0, 80);
  const pounds = POUNDS[word(part(answer, "params").units).toLowerCase()];
  const people = number(weights.pax_count_actual ?? weights.pax_count), dry = number(weights.est_zfw);
  const cargo = number(weights.cargo) * pounds, fuel = number(part(answer, "fuel").plan_ramp) * pounds;
  // a comparison with NaN is false
  if (![people, cargo, fuel].every(value => value >= 0 && value < 1e6)) {
    return "The answer of SimBrief has no passengers, baggage or fuel that this page can read.";
  }
  const made = number(part(answer, "params").time_generated);
  return { flight: word(general.icao_airline) + word(general.flight_number),
    from: word(part(answer, "origin").icao_code), to: word(part(answer, "destination").icao_code),
    type: word(part(answer, "aircraft").icaocode ?? part(answer, "aircraft").icao_code),
    made: made > 0 && made < 1e11 ? made : 0, people: Math.round(people), cargo, fuel, dry: dry > 0 ? dry * pounds : 0 };
}
